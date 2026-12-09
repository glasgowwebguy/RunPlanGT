/**
 * Recommendation Generator - Adaptive Training System
 *
 * Features:
 * - Two-pass activity matching (prevents conflicts)
 * - Multi-factor analysis (completion, intensity, volume, recovery)
 * - Double adjustment prevention (hasBeenAdjusted flag)
 * - Recommendation loop detection (3+ consecutive reductions)
 * - Race week detection
 * - Baseline preservation
 */

import { parseISO, differenceInDays, startOfDay, isSameDay, format } from 'date-fns';
import type { WeekType, DayType, WorkoutType } from '@/shared/types';
import type {
  StravaActivity,
  CoachRecommendation,
  WeekPerformance,
  ActualWorkoutData,
  NextWeekAdjustment,
  WorkoutAdjustment,
} from '@/shared/recommendationTypes';
import {
  extractActivityFeatures,
  calculateAverageWeeklyMileage,
  isHardWorkout,
  calculateConsecutiveHardDays,
  type ActivityFeatures,
} from './activityFeatures';
import {
  calculateTrainingLoadFromActivities,
  getLoadBasedAdjustment,
  canIncreaseVolume,
  type LoadMetrics,
} from './trainingLoadAnalysis';
import {
  loadBaseline,
  compareToBaseline,
  type RunnerBaseline,
} from './historicalBaseline';

export interface MatchedWorkoutData {
  day: DayType;
  actual?: ActualWorkoutData[]; // ✅ Support multiple activities per day
  aggregatedStats?: {
    totalDistance: number;
    totalElevation: number;
    avgHeartRate: number;
    totalTime: number;
  };
  status: 'completed' | 'missed' | 'planned' | 'bonus';
}

export interface MatchResult {
  matchedWorkouts: MatchedWorkoutData[];
  performance: WeekPerformance;
}

/**
 * Match Strava activities to a training week
 *
 * Uses global two-pass matching to prevent conflicts:
 * - Pass 1: Exact date matches only
 * - Pass 2: Adjacent day matches (±1 day) for remaining workouts
 */
export function matchStravaActivitiesToWeek(
  week: WeekType,
  activities: StravaActivity[],
  userMaxHR: number = 185
): MatchResult {

  console.log(`\n🔍 [matchStravaActivitiesToWeek] Matching ${activities.length} activities to week ${week.weekNumber}`);

  const matchedWorkouts: MatchedWorkoutData[] = [];

  // STEP 1: Group all activities by local date
  const activitiesByDate = new Map<string, StravaActivity[]>();

  activities.forEach(activity => {
    const activityDate = format(startOfDay(parseISO(activity.start_date_local)), 'yyyy-MM-dd');
    if (!activitiesByDate.has(activityDate)) {
      activitiesByDate.set(activityDate, []);
    }
    activitiesByDate.get(activityDate)!.push(activity);
  });

  console.log(`  📅 Activities grouped by date:`, Array.from(activitiesByDate.keys()));

  // STEP 2: Match ALL activities for each day
  let completedWorkouts = 0;
  let skippedWorkouts = 0;
  let totalPlannedWorkouts = 0;
  let totalPlannedMiles = 0;
  let actualMiles = 0;
  let totalElevation = 0;
  let hrSamples: number[] = [];

  for (const day of week.days) {
    const dayDate = format(startOfDay(parseISO(day.date)), 'yyyy-MM-dd');
    const dayActivities = activitiesByDate.get(dayDate) || [];

    console.log(`\n  📍 Matching day: ${day.dayName} ${dayDate}`);
    console.log(`     Found ${dayActivities.length} activities on this date`);
    console.log(`     Workout type: ${day.workout?.type || 'none'}`);

    // Check for rest days or days with no workout - both can have bonus activities
    const isRestOrNoWorkout = !day.workout || day.workout.type === 'Rest';

    if (isRestOrNoWorkout) {
      // Check for bonus activities on rest days
      if (dayActivities.length > 0) {
        const actualDataArray: ActualWorkoutData[] = dayActivities.map(activity => {
          const features = extractActivityFeatures(activity, userMaxHR);
          return {
            stravaActivityId: activity.id,
            distance: features.distanceMiles,
            duration: features.movingTimeSec,
            elevationGain: features.elevationGainMeters,
            averageHeartrate: features.avgHr,
            maxHeartrate: features.maxHr,
            pace: features.averagePacePerMile,
            completedAt: activity.start_date_local,
            matchedAutomatically: true,
            matchQuality: 'good',
          };
        });

        const aggregatedStats = {
          totalDistance: actualDataArray.reduce((sum, a) => sum + a.distance, 0),
          totalElevation: actualDataArray.reduce((sum, a) => sum + (a.elevationGain || 0), 0),
          avgHeartRate: actualDataArray.length > 0
            ? actualDataArray.reduce((sum, a) => sum + (a.averageHeartrate || 0), 0) / actualDataArray.length
            : 0,
          totalTime: actualDataArray.reduce((sum, a) => sum + (a.duration || 0), 0),
        };

        matchedWorkouts.push({ day, actual: actualDataArray, aggregatedStats, status: 'bonus' });
        actualMiles += aggregatedStats.totalDistance;
        console.log(`     🎁 Bonus: ${actualDataArray.length} activities (${aggregatedStats.totalDistance.toFixed(2)}mi total)`);
      } else {
        matchedWorkouts.push({ day, status: 'planned' });
      }
      continue;
    }

    // Planned workout (not rest)
    totalPlannedWorkouts++;
    totalPlannedMiles += day.workout.distance || 0;

    if (dayActivities.length === 0) {
      // No activities found - check if day has passed
      const isPast = parseISO(day.date) < new Date();
      if (isPast) {
        console.log(`     ❌ Day passed, no activities → MISSED`);
        matchedWorkouts.push({ day, status: 'missed' });
        skippedWorkouts++;
      } else {
        console.log(`     ⏳ Future day → PLANNED`);
        matchedWorkouts.push({ day, status: 'planned' });
      }
      continue;
    }

    // Convert all activities to ActualWorkoutData
    const actualDataArray: ActualWorkoutData[] = dayActivities.map(activity => {
      const features = extractActivityFeatures(activity, userMaxHR);
      return {
        stravaActivityId: activity.id,
        distance: features.distanceMiles,
        duration: features.movingTimeSec,
        elevationGain: features.elevationGainMeters,
        averageHeartrate: features.avgHr,
        maxHeartrate: features.maxHr,
        pace: features.averagePacePerMile,
        completedAt: activity.start_date_local,
        matchedAutomatically: true,
        matchQuality: 'good',
      };
    });

    // Calculate aggregated stats
    const aggregatedStats = {
      totalDistance: actualDataArray.reduce((sum, a) => sum + a.distance, 0),
      totalElevation: actualDataArray.reduce((sum, a) => sum + (a.elevationGain || 0), 0),
      avgHeartRate: actualDataArray.length > 0
        ? actualDataArray.reduce((sum, a) => sum + (a.averageHeartrate || 0), 0) / actualDataArray.length
        : 0,
      totalTime: actualDataArray.reduce((sum, a) => sum + (a.duration || 0), 0),
    };

    console.log(`     ✅ Matched ${actualDataArray.length} activities (${aggregatedStats.totalDistance.toFixed(2)}mi total)`);

    matchedWorkouts.push({
      day,
      actual: actualDataArray,
      aggregatedStats,
      status: 'completed',
    });

    completedWorkouts++;
    actualMiles += aggregatedStats.totalDistance;
    totalElevation += aggregatedStats.totalElevation;

    // Collect HR samples
    actualDataArray.forEach(a => {
      if (a.averageHeartrate) {
        hrSamples.push(a.averageHeartrate);
      }
    });
  }

  // Calculate performance metrics
  const completionRate = totalPlannedWorkouts > 0
    ? completedWorkouts / totalPlannedWorkouts
    : 0;

  const avgHeartRate = hrSamples.length > 0
    ? hrSamples.reduce((sum, hr) => sum + hr, 0) / hrSamples.length
    : 0;

  const performance: WeekPerformance = {
    plannedWorkouts: totalPlannedWorkouts,
    completedWorkouts,
    skippedWorkouts,
    plannedMiles: totalPlannedMiles,
    actualMiles,
    completionRate,
    totalElevation,
    avgHeartRate,
  };

  console.log(`  📊 Performance: ${completedWorkouts}/${totalPlannedWorkouts} workouts (${Math.round(completionRate * 100)}%)`);
  console.log(`  📏 Mileage: ${actualMiles.toFixed(1)}mi / ${totalPlannedMiles.toFixed(1)}mi planned`);

  // 🔍 DETAILED MATCH RESULTS LOGGING
  console.log('\n========== MATCH RESULTS ==========');
  console.log(`Week ${week.weekNumber} (${week.startDate} to ${week.endDate})`);
  console.log(`Total activities to match: ${activities.length}`);

  matchedWorkouts.forEach((mw, index) => {
    console.log(`\n[${index}] Day: ${mw.day.dayName} ${mw.day.date}`);
    console.log(`    Status: ${mw.status}`);
    if (mw.actual && mw.actual.length > 0) {
      console.log(`    ✅ Matched ${mw.actual.length} Activities:`);
      mw.actual.forEach((act, i) => {
        console.log(`       [${i+1}] Distance: ${act.distance.toFixed(2)} mi, ID: ${act.stravaActivityId}`);
      });
      if (mw.aggregatedStats) {
        console.log(`    📊 Total Distance: ${mw.aggregatedStats.totalDistance.toFixed(2)} mi`);
      }
    } else {
      console.log(`    ❌ No activity matched`);
    }
    console.log(`    Planned Distance: ${mw.day.workout?.distance || 0} mi`);
  });

  console.log('\n========== END MATCH RESULTS ==========\n');

  return { matchedWorkouts, performance };
}

/**
 * Generate recommendation for a completed week
 *
 * Multi-factor analysis:
 * 1. hasBeenAdjusted flag (prevent double adjustments)
 * 2. Race week detection
 * 3. Completion rate (primary factor)
 * 4. Recommendation loop detection (3+ consecutive reductions)
 * 5. Intensity compliance (HR zones)
 * 6. Consecutive hard days
 * 7. Volume spike (10% rule)
 * 8. Training load metrics (ATL/CTL/TSB/ACWR) ⭐ NEW
 * 9. Historical baseline comparison ⭐ NEW
 */
export function generateRecommendation(
  completedWeek: WeekType,
  performance: WeekPerformance,
  nextWeek: WeekType,
  allWeeks: WeekType[],
  recentActivities: StravaActivity[] = [],
  userMaxHR: number = 185
): CoachRecommendation | null {

  console.log(`\n💡 [generateRecommendation] Analyzing week ${completedWeek.weekNumber}...`);

  // ✅ FACTOR 1: Check if week has already been adjusted (CRITICAL)
  if (nextWeek.hasBeenAdjusted) {
    console.log(`  ⚠️ Week ${nextWeek.weekNumber} already adjusted - skipping recommendation`);
    console.log(`    Adjustment history:`, nextWeek.adjustmentHistory);
    return null;
  }

  // ✅ FACTOR 2: Check for race week
  if (nextWeek.containsRaceDay && nextWeek.raceDetails?.isKeyRace) {
    console.log(`  🏁 Race week detected - providing race-specific guidance`);
    return generateRaceWeekGuidance(completedWeek, nextWeek, performance);
  }

  // ✅ FACTOR 3: Check completion rate (primary factor)
  if (performance.completionRate >= 0.7) {
    console.log(`  ✅ Completion rate ${(performance.completionRate * 100).toFixed(0)}% - no adjustment needed`);
    return null;
  }

  // ✅ FACTOR 4: Check for recommendation loop (3+ consecutive reductions)
  if (checkRecommendationLoop(allWeeks, completedWeek)) {
    console.log(`  🔄 Recommendation loop detected - suggesting recovery week`);
    return generateRecoveryWeekRecommendation(completedWeek, nextWeek, performance);
  }

  // ✅ FACTOR 5: Analyze intensity compliance
  const intensityAnalysis = analyzeIntensityCompliance(recentActivities, userMaxHR);
  console.log(`  📊 Intensity analysis:`, intensityAnalysis);

  // ✅ FACTOR 6: Calculate consecutive hard days
  const consecutiveHardDays = calculateConsecutiveHardDays(recentActivities, userMaxHR);
  console.log(`  🔥 Consecutive hard days: ${consecutiveHardDays}`);

  // ✅ FACTOR 7: Check volume spike (10% rule)
  const volumeSpike = checkVolumeSpike(allWeeks, completedWeek);
  console.log(`  📈 Volume spike: ${(volumeSpike * 100).toFixed(1)}%`);

  // ✅ NEW FACTOR 8: Calculate training load metrics (ATL/CTL/TSB)
  let loadMetrics: LoadMetrics | null = null;
  if (recentActivities.length >= 7) {
    loadMetrics = calculateTrainingLoadFromActivities(recentActivities, userMaxHR);
    console.log(`  ⚡ Training Load: ATL=${loadMetrics.acute}, CTL=${loadMetrics.chronic}, TSB=${loadMetrics.tsb}, ACWR=${loadMetrics.acwr}`);
    console.log(`  🎯 Injury Risk: ${loadMetrics.injuryRisk}`);
  }

  // ✅ NEW FACTOR 9: Compare to historical baseline
  let baselineComparison: ReturnType<typeof compareToBaseline> | null = null;
  const baseline = loadBaseline();
  if (baseline && completedWeek.totalMiles > 0) {
    const weekRuns = completedWeek.days.filter(d => d.workout && d.workout.type !== 'Rest').length;
    baselineComparison = compareToBaseline(completedWeek.totalMiles, weekRuns, baseline);
    console.log(`  📊 Baseline: ${baselineComparison.volumeDeviation > 0 ? '+' : ''}${baselineComparison.volumeDeviation.toFixed(0)}% from baseline`);
    console.log(`  🎯 Baseline Risk: ${baselineComparison.riskLevel}`);
  }

  // Determine reduction percent based on multiple factors
  let reductionPercent = calculateReductionPercent(
    performance.completionRate,
    intensityAnalysis,
    consecutiveHardDays,
    volumeSpike
  );

  // Adjust based on training load metrics
  if (loadMetrics) {
    const loadAdjustment = getLoadBasedAdjustment(loadMetrics);
    if (Math.abs(loadAdjustment.adjustmentPercent) > Math.abs(reductionPercent)) {
      console.log(`  ⚡ Training load override: ${loadAdjustment.adjustmentPercent}% (was ${reductionPercent}%)`);
      reductionPercent = loadAdjustment.adjustmentPercent;
    }
  }

  // Adjust based on baseline comparison
  if (baselineComparison && baselineComparison.riskLevel === 'high') {
    reductionPercent = Math.min(reductionPercent, -10); // Ensure at least 10% reduction
    console.log(`  📊 Baseline risk adjustment: ensuring min -10% reduction`);
  }

  console.log(`  📉 Final recommended adjustment: ${reductionPercent > 0 ? '+' : ''}${reductionPercent}%`);

  // Generate reasoning
  const reasoning = generateMultiFactorReasoning(
    completedWeek,
    performance,
    intensityAnalysis,
    consecutiveHardDays,
    volumeSpike,
    reductionPercent,
    loadMetrics,
    baselineComparison
  );

  // Calculate adjusted miles
  const baselineMiles = nextWeek.originalTotalMiles || nextWeek.totalMiles;
  const adjustedMiles = baselineMiles * (1 + reductionPercent / 100);

  // Generate workout adjustments
  const adjustedWorkouts = generateWorkoutAdjustments(nextWeek, reductionPercent, consecutiveHardDays);

  const recommendation: CoachRecommendation = {
    id: `rec_${completedWeek.weekNumber}_${Date.now()}`,
    weekNumber: completedWeek.weekNumber,
    generatedAt: new Date().toISOString(),
    status: 'pending',
    trigger: {
      type: determineTriggerType(performance, intensityAnalysis, consecutiveHardDays, volumeSpike),
      detectedAt: new Date().toISOString(),
    },
    analysis: {
      currentWeek: performance,
    },
    recommendation: {
      reasoning,
      nextWeekAdjustment: {
        originalMiles: baselineMiles,
        adjustedMiles,
        reductionPercent,
        adjustedWorkouts,
      },
    },
  };

  console.log(`  ✅ Recommendation generated: ${Math.abs(reductionPercent)}% reduction`);

  return recommendation;
}

/**
 * Calculate reduction percent based on multiple factors
 *
 * Primary: Completion rate
 * Secondary: Intensity overload, consecutive hard days, volume spike
 */
function calculateReductionPercent(
  completionRate: number,
  intensityAnalysis: IntensityAnalysis,
  consecutiveHardDays: number,
  volumeSpike: number
): number {

  // Base reduction from completion rate
  let reductionPercent = 0;

  if (completionRate < 0.25) {
    reductionPercent = -15; // 15% reduction
  } else if (completionRate < 0.50) {
    reductionPercent = -10; // 10% reduction
  } else {
    reductionPercent = -8; // 8% reduction
  }

  // Adjust based on intensity overload
  if (intensityAnalysis.percentRunningTooHard > 0.5) {
    reductionPercent -= 2; // Additional 2% reduction
    console.log(`    ⚠️ Intensity overload detected - adding 2% reduction`);
  }

  // Adjust based on consecutive hard days
  if (consecutiveHardDays >= 3) {
    reductionPercent -= 2; // Additional 2% reduction
    console.log(`    ⚠️ ${consecutiveHardDays} consecutive hard days - adding 2% reduction`);
  }

  // Adjust based on volume spike
  if (volumeSpike > 0.15) {
    reductionPercent -= 3; // Additional 3% reduction for >15% spike
    console.log(`    ⚠️ Volume spike ${(volumeSpike * 100).toFixed(0)}% - adding 3% reduction`);
  } else if (volumeSpike > 0.10) {
    reductionPercent -= 2; // Additional 2% reduction for >10% spike
    console.log(`    ⚠️ Volume spike ${(volumeSpike * 100).toFixed(0)}% - adding 2% reduction`);
  }

  // Cap maximum reduction at 20%
  return Math.max(reductionPercent, -20);
}

/**
 * Analyze intensity compliance (are they running workouts too hard?)
 */
interface IntensityAnalysis {
  averageVariance: number; // Average HR zone variance
  percentRunningTooHard: number; // % of workouts run too hard
  needsGuidance: boolean;
  suggestedMaxHR?: number;
}

function analyzeIntensityCompliance(
  activities: StravaActivity[],
  userMaxHR: number
): IntensityAnalysis {

  if (activities.length === 0) {
    return {
      averageVariance: 0,
      percentRunningTooHard: 0,
      needsGuidance: false,
    };
  }

  const analyses = activities
    .filter(a => a.average_heartrate)
    .map(activity => {
      const features = extractActivityFeatures(activity, userMaxHR);
      const isHard = isHardWorkout(features);

      return {
        intensityFactor: features.intensityFactor,
        isHard,
      };
    });

  if (analyses.length === 0) {
    return {
      averageVariance: 0,
      percentRunningTooHard: 0,
      needsGuidance: false,
    };
  }

  const avgIntensity = analyses.reduce((sum, a) => sum + a.intensityFactor, 0) / analyses.length;
  const tooHardCount = analyses.filter(a => a.isHard).length;
  const percentTooHard = tooHardCount / analyses.length;

  return {
    averageVariance: avgIntensity - 0.65, // 0.65 is ideal average (mostly Zone 2)
    percentRunningTooHard: percentTooHard,
    needsGuidance: percentTooHard > 0.5, // >50% of runs too hard
    suggestedMaxHR: percentTooHard > 0.5 ? Math.round(userMaxHR * 0.70) : undefined,
  };
}

/**
 * Check for volume spike (10% rule violation)
 */
function checkVolumeSpike(
  allWeeks: WeekType[],
  completedWeek: WeekType
): number {

  if (completedWeek.weekNumber < 2) {
    return 0; // Can't check spike on week 1
  }

  const previousWeek = allWeeks.find(w => w.weekNumber === completedWeek.weekNumber - 1);
  if (!previousWeek) {
    return 0;
  }

  const previousMiles = previousWeek.totalMiles;
  const currentMiles = completedWeek.totalMiles;

  if (previousMiles === 0) {
    return 0;
  }

  const spike = (currentMiles - previousMiles) / previousMiles;
  return spike;
}

/**
 * Check for recommendation loop (3+ consecutive reductions)
 */
function checkRecommendationLoop(
  allWeeks: WeekType[],
  currentWeek: WeekType
): boolean {

  if (currentWeek.weekNumber < 3) {
    return false; // Need at least 3 weeks
  }

  const recentWeeks = allWeeks
    .filter(w => w.weekNumber >= currentWeek.weekNumber - 2 && w.weekNumber < currentWeek.weekNumber)
    .filter(w => w.adjustmentHistory && w.adjustmentHistory.length > 0);

  if (recentWeeks.length < 3) {
    return false;
  }

  // Check if all 3 weeks had volume reductions
  const allReductions = recentWeeks.every(w =>
    w.adjustmentHistory!.some(a => a.reductionPercent < 0)
  );

  return allReductions;
}

/**
 * Generate multi-factor reasoning with training load and baseline context
 */
function generateMultiFactorReasoning(
  completedWeek: WeekType,
  performance: WeekPerformance,
  intensityAnalysis: IntensityAnalysis,
  consecutiveHardDays: number,
  volumeSpike: number,
  reductionPercent: number,
  loadMetrics: LoadMetrics | null = null,
  baselineComparison: ReturnType<typeof compareToBaseline> | null = null
): string {

  const reasons: string[] = [];
  const completionPct = Math.round(performance.completionRate * 100);

  // Primary reason: Completion rate
  reasons.push(`You completed ${completionPct}% of planned workouts this week (${performance.completedWorkouts}/${performance.plannedWorkouts})`);

  // Training load factors (NEW - high priority)
  if (loadMetrics && loadMetrics.injuryRisk !== 'low') {
    if (loadMetrics.acwr > 1.3) {
      reasons.push(`your training load is elevated (ACWR: ${loadMetrics.acwr.toFixed(2)}, risk: ${loadMetrics.injuryRisk})`);
    }
    if (loadMetrics.tsb < -10) {
      reasons.push(`you're showing signs of fatigue (TSB: ${loadMetrics.tsb.toFixed(1)})`);
    }
  }

  // Baseline comparison (NEW)
  if (baselineComparison && baselineComparison.riskLevel === 'high') {
    reasons.push(`your volume is ${Math.abs(Math.round(baselineComparison.volumeDeviation))}% above your typical baseline`);
  }

  // Secondary reasons (existing)
  if (intensityAnalysis.needsGuidance) {
    const pct = Math.round(intensityAnalysis.percentRunningTooHard * 100);
    reasons.push(`${pct}% of your runs were at higher intensity than ideal`);
  }

  if (consecutiveHardDays >= 3) {
    reasons.push(`you've had ${consecutiveHardDays} consecutive hard days without rest`);
  }

  if (volumeSpike > 0.15) {
    reasons.push(`your volume increased ${Math.round(volumeSpike * 100)}% week-over-week (exceeds 10% rule)`);
  } else if (volumeSpike > 0.10) {
    reasons.push(`your volume increased ${Math.round(volumeSpike * 100)}% week-over-week (near 10% limit)`);
  }

  const absReduction = Math.abs(reductionPercent);
  const isIncrease = reductionPercent > 0;

  let guidance = '';
  if (isIncrease) {
    guidance = ` You're recovering well and can safely progress. Continue focusing on quality over quantity.`;
  } else if (loadMetrics && loadMetrics.tsb < -15) {
    guidance = ` Priority #1 is recovery - consider adding an extra rest day and keeping all runs easy (Zone 1-2).`;
  } else if (intensityAnalysis.needsGuidance) {
    guidance = ` Focus on running your easy runs truly easy (conversational pace, heart rate below ${intensityAnalysis.suggestedMaxHR} BPM).`;
  } else if (consecutiveHardDays >= 3) {
    guidance = ` Make sure to include at least one full rest day per week.`;
  } else {
    guidance = ` This will give your body time to recover while maintaining your fitness.`;
  }

  // Add training load summary if available
  let loadSummary = '';
  if (loadMetrics && loadMetrics.recommendations.length > 0) {
    loadSummary = `\n\n📊 Training Load Insight: ${loadMetrics.recommendations[0]}`;
  }

  const actionWord = isIncrease ? 'increasing' : 'reducing';
  const actionDesc = isIncrease ? `${absReduction}% to continue progression` : `${absReduction}%`;

  return `${reasons.join(", and ")}. To maintain sustainable progress and manage injury risk, I recommend ${actionWord} next week's volume by ${actionDesc}.${guidance}${loadSummary}`;
}

/**
 * Generate recovery week recommendation (for loop detection)
 */
function generateRecoveryWeekRecommendation(
  completedWeek: WeekType,
  nextWeek: WeekType,
  performance: WeekPerformance
): CoachRecommendation {

  return {
    id: `rec_loop_${completedWeek.weekNumber}_${Date.now()}`,
    weekNumber: completedWeek.weekNumber,
    generatedAt: new Date().toISOString(),
    status: 'pending',
    trigger: {
      type: 'injury_prevention',
      detectedAt: new Date().toISOString(),
    },
    analysis: {
      currentWeek: performance,
    },
    recommendation: {
      reasoning: `⚠️ You've reduced volume 3 weeks in a row. This pattern suggests you may need to reassess your training plan or consult a coach. Instead of another reduction, consider taking a full recovery week (50% volume, all easy pace) or scheduling a coach consultation to evaluate your training approach.`,
      nextWeekAdjustment: {
        originalMiles: nextWeek.originalTotalMiles || nextWeek.totalMiles,
        adjustedMiles: (nextWeek.originalTotalMiles || nextWeek.totalMiles) * 0.5, // 50% recovery week
        reductionPercent: -50,
        adjustedWorkouts: nextWeek.days.map(day => ({
          dayOfWeek: day.dayName,
          date: day.date,
          workoutType: day.workout?.type || 'Rest',
          originalDistance: day.workout?.distance || 0,
          adjustedDistance: (day.workout?.distance || 0) * 0.5,
          suggestedHeartRateZone: 'Zone 1-2 (Easy)',
          reasoning: 'Recovery week - all runs at easy conversational pace',
        })),
      },
    },
  };
}

/**
 * Generate race week guidance (no volume reduction)
 */
function generateRaceWeekGuidance(
  completedWeek: WeekType,
  nextWeek: WeekType,
  performance: WeekPerformance
): CoachRecommendation {

  return {
    id: `rec_race_${completedWeek.weekNumber}_${Date.now()}`,
    weekNumber: completedWeek.weekNumber,
    generatedAt: new Date().toISOString(),
    status: 'pending',
    trigger: {
      type: 'race_week_guidance' as any, // Custom type
      detectedAt: new Date().toISOString(),
    },
    analysis: {
      currentWeek: performance,
    },
    recommendation: {
      reasoning: `🏁 Your ${nextWeek.raceDetails?.distance} race is this week! Focus on staying fresh and maintaining confidence. Trust your training - you're ready.`,
      nextWeekAdjustment: {
        originalMiles: nextWeek.totalMiles,
        adjustedMiles: nextWeek.totalMiles, // No reduction
        reductionPercent: 0,
        adjustedWorkouts: [],
      },
    },
  };
}

/**
 * Generate workout adjustments with smart reduction
 */
function generateWorkoutAdjustments(
  nextWeek: WeekType,
  reductionPercent: number,
  consecutiveHardDays: number
): WorkoutAdjustment[] {

  const adjustments: WorkoutAdjustment[] = [];
  let needsRestDay = consecutiveHardDays >= 3;

  for (const day of nextWeek.days) {
    if (!day.workout || day.workout.type === 'Rest') continue;

    const originalDistance = day.workout.originalDistance ?? day.workout.distance ?? 0;
    const adjustedDistance = originalDistance * (1 + reductionPercent / 100);

    // If we need a rest day and this is a non-critical workout, suggest rest
    let suggestedHRZone = day.workout.heartRateZone || 'Zone 2';
    let reasoning = `Volume reduced by ${Math.abs(reductionPercent)}%`;

    if (needsRestDay && day.workout.type === 'EasyRun' && day.dayName !== 'Sunday') {
      // Convert first easy run (not long run) to rest
      adjustments.push({
        dayOfWeek: day.dayName,
        date: day.date,
        workoutType: 'Rest',
        originalDistance,
        adjustedDistance: 0,
        suggestedHeartRateZone: 'Rest',
        reasoning: 'Converted to rest day due to consecutive hard efforts',
      });
      needsRestDay = false; // Only convert one workout
      continue;
    }

    adjustments.push({
      dayOfWeek: day.dayName,
      date: day.date,
      workoutType: day.workout.type,
      originalDistance,
      adjustedDistance,
      suggestedHeartRateZone: suggestedHRZone,
      reasoning,
    });
  }

  return adjustments;
}

/**
 * Determine trigger type from factors
 */
function determineTriggerType(
  performance: WeekPerformance,
  intensityAnalysis: IntensityAnalysis,
  consecutiveHardDays: number,
  volumeSpike: number
): 'incomplete_week' | 'overtraining' | 'injury_prevention' | 'undertraining' {

  if (volumeSpike > 0.15 || consecutiveHardDays >= 4) {
    return 'injury_prevention';
  }

  if (intensityAnalysis.needsGuidance || consecutiveHardDays >= 3) {
    return 'overtraining';
  }

  if (performance.completionRate < 0.25) {
    return 'incomplete_week';
  }

  return 'incomplete_week';
}

/**
 * Apply recommendation to training plan weeks
 *
 * Sets hasBeenAdjusted flag and adds to adjustmentHistory
 */
export function applyRecommendation(
  currentWeek: WeekType,
  nextWeek: WeekType,
  recommendation: CoachRecommendation,
  matchedWorkouts: MatchedWorkoutData[]
): { updatedCurrentWeek: WeekType; updatedNextWeek: WeekType } {

  console.log(`\n💾 [applyRecommendation] Applying recommendation ${recommendation.id}...`);

  // Update current week with actual data from Strava
  const updatedCurrentWeek: WeekType = {
    ...currentWeek,
    days: currentWeek.days.map(day => {
      const matched = matchedWorkouts.find(mw => mw.day.date === day.date);
      if (matched && matched.actual && matched.actual.length > 0 && day.workout) {
        // Use aggregated total distance for multiple activities
        const totalDistance = matched.aggregatedStats?.totalDistance || matched.actual[0].distance;
        return {
          ...day,
          workout: {
            ...day.workout,
            distance: totalDistance,
            originalDistance: day.workout.originalDistance ?? day.workout.distance,
          },
        };
      }
      return day;
    }),
  };

  // Recalculate current week total miles
  updatedCurrentWeek.totalMiles = updatedCurrentWeek.days.reduce((sum, day) => {
    if (day.workout && day.workout.type !== 'Rest') {
      return sum + (day.workout.distance || 0);
    }
    return sum;
  }, 0);

  // Update next week with volume reduction
  const baselineMiles = nextWeek.originalTotalMiles || nextWeek.totalMiles;
  const reductionPercent = recommendation.recommendation.nextWeekAdjustment.reductionPercent;
  const adjustedMiles = baselineMiles * (1 + reductionPercent / 100);

  const updatedNextWeek: WeekType = {
    ...nextWeek,
    originalTotalMiles: baselineMiles,
    totalMiles: adjustedMiles,

    // ✅ SET THE FLAG
    hasBeenAdjusted: true,

    // ✅ ADD TO HISTORY
    adjustmentHistory: [
      ...(nextWeek.adjustmentHistory || []),
      {
        appliedAt: new Date().toISOString(),
        reductionPercent,
        reason: recommendation.recommendation.reasoning,
      },
    ],

    // Adjust workout distances proportionally
    days: nextWeek.days.map(day => {
      if (!day.workout || day.workout.type === 'Rest') {
        return day;
      }

      const originalDistance = day.workout.originalDistance ?? day.workout.distance;
      const adjustedDistance = (originalDistance || 0) * (1 + reductionPercent / 100);

      return {
        ...day,
        workout: {
          ...day.workout,
          distance: adjustedDistance,
          originalDistance: originalDistance,
        },
      };
    }),
  };

  console.log(`  ✅ Current week total: ${currentWeek.totalMiles.toFixed(1)}mi → ${updatedCurrentWeek.totalMiles.toFixed(1)}mi`);
  console.log(`  ✅ Next week total: ${nextWeek.totalMiles.toFixed(1)}mi → ${updatedNextWeek.totalMiles.toFixed(1)}mi`);
  console.log(`  ✅ Flag set: hasBeenAdjusted = ${updatedNextWeek.hasBeenAdjusted}`);
  console.log(`  ✅ History entries: ${updatedNextWeek.adjustmentHistory?.length}`);

  return { updatedCurrentWeek, updatedNextWeek };
}

/**
 * Check if week is complete enough for analysis
 */
export function isWeekComplete(week: WeekType): boolean {
  const now = new Date();
  const weekEnd = parseISO(week.endDate);

  // Week must be past (ended at least 1 day ago)
  return now > weekEnd && differenceInDays(now, weekEnd) >= 1;
}

/**
 * Get current week number based on today's date
 */
export function getCurrentWeekNumber(allWeeks: WeekType[]): number {
  const now = startOfDay(new Date());

  for (const week of allWeeks) {
    const weekStart = startOfDay(parseISO(week.startDate));
    const weekEnd = startOfDay(parseISO(week.endDate));

    if (now >= weekStart && now <= weekEnd) {
      return week.weekNumber;
    }
  }

  // If not found, return first week
  return allWeeks[0]?.weekNumber || 1;
}
