import {
  AdaptiveConfig,
  AdaptiveWeek,
  WeekAnalysis,
  StravaActivity,
  AdaptiveWorkout,
} from "@/shared/adaptiveTypes";
import { getZoneForWorkoutType } from "./hrZones";
import { getPaceForWorkoutType, adjustPaceForVolume } from "./paceCalculator";

/**
 * Analyze a completed week's training based on Strava activities
 */
export function analyzeWeek(
  activities: StravaActivity[],
  currentWeekPlan: AdaptiveWeek,
  config: AdaptiveConfig
): WeekAnalysis {
  // 1. Calculate actual metrics
  const totalDistance =
    activities.reduce((sum, a) => sum + a.distance, 0) / 1000; // km

  const activitiesWithHR = activities.filter((a) => a.average_heartrate);
  const avgHR =
    activitiesWithHR.length > 0
      ? activitiesWithHR.reduce((sum, a) => sum + a.average_heartrate!, 0) /
        activitiesWithHR.length
      : 0;

  const plannedDistance = currentWeekPlan.totalMiles * 1.60934; // miles to km

  // Target HR is Zone 3 midpoint (tempo zone)
  const targetHR =
    config.zones[2].min + (config.zones[2].max - config.zones[2].min) / 2;

  // 2. Calculate ratios
  const loadRatio = plannedDistance > 0 ? totalDistance / plannedDistance : 0;
  const hrDeviation = avgHR > 0 ? (avgHR - targetHR) / targetHR : 0;

  // 3. Count completed workouts
  const completedWorkouts = currentWeekPlan.days.filter((d) => {
    const workout = d.workout as AdaptiveWorkout | null;
    return workout?.completedAt;
  }).length;
  const totalWorkouts = currentWeekPlan.days.filter((d) => d.workout).length;
  const compliancePercent =
    totalWorkouts > 0 ? completedWorkouts / totalWorkouts : 0;

  // 4. Determine adjustment based on rules
  let adjustment = 0;
  let reason = "";

  // Rule 1: High volume + controlled HR → Increase
  if (loadRatio > 1.1 && Math.abs(hrDeviation) < 0.05) {
    adjustment = 0.05;
    reason = "Strong week - HR controlled despite volume increase";
  }
  // Rule 2: Missed significant volume → Decrease
  else if (loadRatio < 0.9) {
    adjustment = -0.1;
    reason = "Incomplete week - reduce load to avoid overreaching";
  }
  // Rule 3: Elevated HR (fatigue indicator) → Decrease
  else if (hrDeviation > 0.1 && avgHR > 0) {
    adjustment = -0.1;
    reason = "Elevated HR suggests fatigue - reducing intensity";
  }
  // Rule 4: Improving fitness → Small increase
  else if (hrDeviation < -0.15 && loadRatio > 0.95 && avgHR > 0) {
    adjustment = 0.03;
    reason = "Fitness improving - gradual load increase";
  }
  // Rule 5: Poor compliance → Maintain or decrease
  else if (compliancePercent < 0.7) {
    adjustment = -0.05;
    reason = "Low workout compliance - maintaining conservative load";
  }
  // Rule 6: Within range → Maintain
  else {
    adjustment = 0;
    reason = "Training progressing as planned";
  }

  // 5. Apply aggressiveness modifier
  if (config.aggressiveness === "conservative") {
    adjustment *= 0.5;
  } else if (config.aggressiveness === "aggressive") {
    adjustment *= 1.5;
  }

  return {
    weekNumber: currentWeekPlan.weekNumber,
    startDate: currentWeekPlan.startDate,
    endDate: currentWeekPlan.endDate,
    plannedDistance,
    actualDistance: totalDistance,
    loadRatio,
    avgHeartRate: avgHR,
    targetHeartRate: targetHR,
    hrDeviation,
    adjustment,
    reason,
    nextWeekMileage: (plannedDistance * (1 + adjustment)) / 1.60934, // back to miles
    completedWorkouts,
    totalWorkouts,
    compliancePercent,
  };
}

/**
 * Adjust next week's plan based on analysis
 */
export function adjustNextWeek(
  nextWeekPlan: AdaptiveWeek,
  analysis: WeekAnalysis,
  config: AdaptiveConfig
): AdaptiveWeek {
  const adjustmentFactor = 1 + analysis.adjustment;

  // Apply constraints: max +10% or -30% per week
  const cappedFactor = Math.max(Math.min(adjustmentFactor, 1.1), 0.7);

  // Never adjust during taper
  if (nextWeekPlan.phase.includes("Taper")) {
    return {
      ...nextWeekPlan,
      adjustedFrom: {
        originalMileage: nextWeekPlan.totalMiles,
        adjustmentPercent: 0,
        reason: "Taper week - no adjustments applied",
      },
    };
  }

  // Every 4th week: recovery week (resist upward adjustments)
  if (nextWeekPlan.weekNumber % 4 === 0 && adjustmentFactor > 1) {
    return {
      ...nextWeekPlan,
      adjustedFrom: {
        originalMileage: nextWeekPlan.totalMiles,
        adjustmentPercent: 0,
        reason: "Recovery week - maintaining conservative load",
      },
    };
  }

  // Adjust each workout proportionally
  const adjustedDays = nextWeekPlan.days.map((day) => {
    if (!day.workout) return day;

    const workout = day.workout as AdaptiveWorkout;
    const originalDistance = workout.distance;

    return {
      ...day,
      workout: {
        ...workout,
        originalDistance,
        distance: workout.distance * cappedFactor,
        targetHR: getZoneForWorkoutType(workout.type, config.zones),
        targetPace: adjustPaceForVolume(
          getPaceForWorkoutType(workout.type, config.paces),
          cappedFactor - 1
        ),
        wasAdjusted: analysis.adjustment !== 0,
        adjustmentReason: analysis.reason,
      } as AdaptiveWorkout,
    };
  });

  return {
    ...nextWeekPlan,
    days: adjustedDays,
    totalMiles: nextWeekPlan.totalMiles * cappedFactor,
    adjustedFrom: {
      originalMileage: nextWeekPlan.totalMiles,
      adjustmentPercent: (cappedFactor - 1) * 100,
      reason: analysis.reason,
    },
  };
}

/**
 * Detect injury risk based on recent weeks
 */
export function detectInjuryRisk(weekAnalyses: WeekAnalysis[]): boolean {
  if (weekAnalyses.length < 2) return false;

  const recent3Weeks = weekAnalyses.slice(-3);

  // Risk indicator: Multiple weeks of <50% compliance
  const lowComplianceWeeks = recent3Weeks.filter(
    (w) => w.compliancePercent < 0.5
  ).length;

  if (lowComplianceWeeks >= 2) {
    return true; // Suggest recovery protocol
  }

  // Risk indicator: Consistently elevated HR
  const highHRWeeks = recent3Weeks.filter((w) => w.hrDeviation > 0.1).length;

  if (highHRWeeks >= 2) {
    return true; // Potential overtraining
  }

  return false;
}

/**
 * Apply progressive overload cap (10% rule)
 * Never exceed +10% weekly mileage increase
 */
export function applyProgressiveOverloadCap(
  adjustment: number,
  weeklyHistory: number[]
): number {
  if (weeklyHistory.length < 4) return adjustment;

  const last4Weeks = weeklyHistory.slice(-4);
  const avgMileage =
    last4Weeks.reduce((sum, m) => sum + m, 0) / last4Weeks.length;

  const maxIncrease = avgMileage * 0.1;
  const maxAdjustment = maxIncrease / avgMileage;

  return Math.min(adjustment, maxAdjustment);
}

/**
 * Filter out race activities (outliers)
 */
export function filterRaceActivities(
  activities: StravaActivity[]
): StravaActivity[] {
  return activities.filter((activity) => {
    // Heuristic: If distance matches common race distances, likely a race
    const raceDistances = [5000, 10000, 21097, 42195]; // 5K, 10K, Half, Marathon
    const isRaceDistance = raceDistances.some(
      (d) => Math.abs(activity.distance - d) < 500
    );

    // Also check activity name for race indicators
    const nameIndicatesRace =
      activity.name.toLowerCase().includes("race") ||
      activity.name.toLowerCase().includes("marathon") ||
      activity.name.toLowerCase().includes("5k") ||
      activity.name.toLowerCase().includes("10k");

    return !isRaceDistance && !nameIndicatesRace;
  });
}

/**
 * Match Strava activities to planned workouts
 * Uses fuzzy matching based on date, distance, and workout type
 */
export function matchActivitiesToWorkouts(
  week: AdaptiveWeek,
  activities: StravaActivity[]
): AdaptiveWeek {
  const matchedDays = week.days.map((day) => {
    if (!day.workout) return day;

    const workout = day.workout as AdaptiveWorkout;

    // Find matching activity (same date ±1 day, similar distance)
    const match = activities.find((activity) => {
      const activityDate = new Date(activity.start_date);
      const workoutDate = new Date(day.date);
      const daysDiff = Math.abs(
        (activityDate.getTime() - workoutDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      const distanceKm = activity.distance / 1000;
      const distanceMiles = distanceKm / 1.60934;
      const distanceDiff =
        Math.abs(distanceMiles - workout.distance) / workout.distance;

      return daysDiff <= 1 && distanceDiff < 0.2; // Within 20% distance
    });

    if (match) {
      const actualPace =
        ((match.moving_time / (match.distance / 1000)) * 1.60934) / 60; // sec per mile

      return {
        ...day,
        workout: {
          ...workout,
          stravaActivityId: match.id,
          actualDistance: match.distance / 1000 / 1.60934, // meters to miles
          actualHR: match.average_heartrate,
          actualPace,
          actualElevation: match.total_elevation_gain,
          completedAt: match.start_date,
          deviations: {
            distancePercent:
              (match.distance / 1000 / 1.60934 - workout.distance) /
              workout.distance,
            hrPercent:
              match.average_heartrate && workout.targetHR
                ? (match.average_heartrate - workout.targetHR.min) /
                  workout.targetHR.min
                : 0,
            pacePercent: workout.targetPace
              ? (actualPace - workout.targetPace.min) / workout.targetPace.min
              : 0,
          },
        } as AdaptiveWorkout,
      };
    }

    return day;
  });

  return {
    ...week,
    days: matchedDays,
  };
}

/**
 * Get injury risk message based on analysis
 */
export function getInjuryRiskMessage(
  weekAnalyses: WeekAnalysis[]
): string | null {
  if (!detectInjuryRisk(weekAnalyses)) return null;

  const recent = weekAnalyses.slice(-3);
  const lowCompliance =
    recent.filter((w) => w.compliancePercent < 0.5).length >= 2;
  const highHR = recent.filter((w) => w.hrDeviation > 0.1).length >= 2;

  if (lowCompliance) {
    return "⚠️ Multiple incomplete weeks detected. Consider taking extra rest days to prevent injury.";
  }

  if (highHR) {
    return "⚠️ Elevated heart rate detected across multiple weeks. This may indicate overtraining. Consider reducing intensity.";
  }

  return null;
}
