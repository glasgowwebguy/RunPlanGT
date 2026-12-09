import { useMemo } from "react";
import { WeekType, TrainingPlanType } from "@/shared/types";
import { StravaActivity } from "@/shared/recommendationTypes";
import { matchStravaActivitiesToWeek } from "@/react-app/utils/recommendationGenerator";

/**
 * Continuously syncs Strava activities to ALL weeks in the training plan
 * Updates workouts with actual data as activities are completed
 */
export function useLiveStravaSync(
  trainingPlan: TrainingPlanType | null,
  stravaActivities: StravaActivity[]
): TrainingPlanType | null {
  const syncedPlan = useMemo(() => {
    if (!trainingPlan || !stravaActivities.length) {
      return trainingPlan;
    }

    console.log(`🔄 Live syncing ${stravaActivities.length} Strava activities to all weeks...`);

    // Sync each week with matching Strava activities
    const syncedWeeks = trainingPlan.weeks.map((week) => syncWeekWithStrava(week, stravaActivities));

    return {
      ...trainingPlan,
      weeks: syncedWeeks,
    };
  }, [trainingPlan, stravaActivities]);

  return syncedPlan;
}

/**
 * Sync a single week with Strava activities
 */
function syncWeekWithStrava(week: WeekType, stravaActivities: StravaActivity[]): WeekType {
  // Match Strava activities to this week's workouts
  const { matchedWorkouts } = matchStravaActivitiesToWeek(week, stravaActivities);

  // ✨ FIX: Only update weeks that have COMPLETED activities
  // Don't set distance to 0 for missed workouts unless there's at least one completed activity in the week
  const hasCompletedActivities = matchedWorkouts.some(mw => mw.status === "completed");

  if (!hasCompletedActivities) {
    // No completed activities for this week - leave it unchanged
    return week;
  }

  // Update days with actual data from Strava
  const updatedDays = week.days.map((day) => {
    const matchedWorkout = matchedWorkouts.find(
      (mw) => mw.day.date === day.date
    );

    if (!matchedWorkout || !day.workout) {
      return day;
    }

    // For rest days, leave as-is
    if (day.workout.type === "Rest") {
      return day;
    }

    // If completed, update with actual Strava distance
    if (matchedWorkout.status === "completed" && matchedWorkout.actual && matchedWorkout.actual.length > 0) {
      const originalDistance = day.workout.originalDistance ?? day.workout.distance;
      const totalDistance = matchedWorkout.aggregatedStats?.totalDistance || matchedWorkout.actual[0].distance;
      console.log(`  ✅ ${day.dayName}: ${day.workout.distance}mi → ${totalDistance}mi (Strava)`);

      // Get base name without existing status suffix
      const baseName = day.workout.customName || day.workout.type;
      const nameWithoutSuffix = baseName
        .replace(/\s*\(Completed\)\s*$/, '')
        .replace(/\s*\(Missed\)\s*$/, '')
        .trim();

      return {
        ...day,
        workout: {
          ...day.workout,
          distance: totalDistance,
          originalDistance: originalDistance, // Preserve original for future reference
          customName: `${nameWithoutSuffix} (Completed)`,
        },
      };
    }

    // If missed, set distance to 0
    if (matchedWorkout.status === "missed") {
      const originalDistance = day.workout.originalDistance ?? day.workout.distance;
      console.log(`  ❌ ${day.dayName}: ${day.workout.distance}mi → 0mi (Missed)`);

      // Get base name without existing status suffix
      const baseName = day.workout.customName || day.workout.type;
      const nameWithoutSuffix = baseName
        .replace(/\s*\(Completed\)\s*$/, '')
        .replace(/\s*\(Missed\)\s*$/, '')
        .trim();

      return {
        ...day,
        workout: {
          ...day.workout,
          distance: 0,
          originalDistance: originalDistance,
          customName: `${nameWithoutSuffix} (Missed)`,
        },
      };
    }

    // Future workouts - leave unchanged
    return day;
  });

  // Recalculate total miles based on actual data
  // ✨ FIX: Include bonus activities on rest days
  const totalMiles = updatedDays.reduce((sum, day) => {
    if (day.workout && day.workout.type !== "Rest") {
      return sum + (day.workout.distance || 0);
    }
    return sum;
  }, 0);

  // Add bonus activity miles from rest days
  const bonusMiles = matchedWorkouts
    .filter(mw => {
      // Find rest days with bonus activities (status is 'bonus', not 'completed')
      const isRestDay = !mw.day.workout || mw.day.workout.type === "Rest";
      const hasActivity = mw.status === "bonus" && mw.actual && mw.actual.length > 0;
      return isRestDay && hasActivity;
    })
    .reduce((sum, mw) => sum + (mw.aggregatedStats?.totalDistance || 0), 0);

  const totalWithBonus = totalMiles + bonusMiles;

  const syncedWeek: WeekType = {
    ...week,
    days: updatedDays,
    totalMiles: Math.round(totalWithBonus * 100) / 100,
  };

  console.log(`  📊 Week ${week.weekNumber} total: ${week.totalMiles}mi → ${syncedWeek.totalMiles}mi (planned: ${totalMiles.toFixed(2)}mi + bonus: ${bonusMiles.toFixed(2)}mi)`);

  return syncedWeek;
}
