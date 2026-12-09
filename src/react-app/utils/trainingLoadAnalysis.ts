/**
 * Training Load Analysis - ATL/CTL/TSB Calculations
 *
 * Implements cumulative training load tracking:
 * - ATL (Acute Training Load): 7-day exponentially weighted moving average
 * - CTL (Chronic Training Load): 42-day exponentially weighted moving average
 * - TSB (Training Stress Balance): CTL - ATL (freshness indicator)
 * - ACWR (Acute:Chronic Workload Ratio): ATL / CTL (injury risk indicator)
 *
 * Scientific basis: Banister et al. (1975), Coggan (2003)
 */

import { StravaActivity } from '@/shared/recommendationTypes';
import type { TrainingLoad } from '@/shared/dailyRecommendationTypes';
import { extractActivityFeatures, calculateTRIMP } from './activityFeatures';
import { startOfDay, differenceInDays, parseISO } from 'date-fns';

export interface DailyTRIMP {
  date: string; // YYYY-MM-DD
  trimp: number;
  distanceMiles: number;
}

export interface LoadMetrics extends TrainingLoad {
  acwr: number; // Acute:Chronic Workload Ratio
  injuryRisk: 'low' | 'moderate' | 'high' | 'very-high';
  recommendations: string[];
}

/**
 * Calculate exponentially weighted moving average
 *
 * @param history - Array of daily TRIMP values (oldest to newest)
 * @param timeConstant - Number of days for the moving average (7 for ATL, 42 for CTL)
 * @returns EWMA value
 */
function calculateEWMA(history: number[], timeConstant: number): number {
  if (history.length === 0) return 0;

  // Exponential smoothing factor
  const alpha = 2 / (timeConstant + 1);

  let ewma = history[0]; // Start with first value

  for (let i = 1; i < history.length; i++) {
    ewma = alpha * history[i] + (1 - alpha) * ewma;
  }

  return ewma;
}

/**
 * Group activities by date and calculate daily TRIMP
 */
export function groupActivitiesByDay(
  activities: StravaActivity[],
  userMaxHR: number = 185,
  daysBack: number = 42,
  userRestingHR: number = 60
): DailyTRIMP[] {
  const today = startOfDay(new Date());
  const dailyMap = new Map<string, DailyTRIMP>();

  // Initialize all days with 0 TRIMP
  for (let i = daysBack - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    dailyMap.set(dateStr, {
      date: dateStr,
      trimp: 0,
      distanceMiles: 0,
    });
  }

  // Aggregate activities by date
  activities.forEach(activity => {
    const activityDate = startOfDay(parseISO(activity.start_date));
    const dateStr = activityDate.toISOString().split('T')[0];

    // Only include recent activities
    const daysAgo = differenceInDays(today, activityDate);
    if (daysAgo >= daysBack || daysAgo < 0) return;

    const features = extractActivityFeatures(activity, userMaxHR, undefined, userRestingHR);
    const existing = dailyMap.get(dateStr) || { date: dateStr, trimp: 0, distanceMiles: 0 };

    dailyMap.set(dateStr, {
      date: dateStr,
      trimp: existing.trimp + features.trimp,
      distanceMiles: existing.distanceMiles + features.distanceMiles,
    });
  });

  // Convert to array and sort by date (oldest first)
  return Array.from(dailyMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}

/**
 * Calculate ATL/CTL/TSB from daily TRIMP history
 *
 * ATL (Acute Training Load): 7-day EWMA - represents recent training stress
 * CTL (Chronic Training Load): 42-day EWMA - represents long-term fitness
 * TSB (Training Stress Balance): CTL - ATL - represents freshness/fatigue
 *   - TSB > 0: Fresh, ready for hard training
 *   - TSB near 0: Balanced, ideal for steady training
 *   - TSB < -10: Fatigued, need recovery
 */
export function calculateTrainingLoad(
  dailyHistory: DailyTRIMP[]
): LoadMetrics {
  if (dailyHistory.length < 7) {
    return {
      acute: 0,
      chronic: 0,
      tsb: 0,
      ratio: 1,
      acwr: 1,
      trend: 'stable',
      lastUpdated: new Date().toISOString(),
      injuryRisk: 'low',
      recommendations: ['Not enough data'],
    };
  }

  const trimpValues = dailyHistory.map(d => d.trimp);

  // Calculate ATL (7-day EWMA)
  const atl = calculateEWMA(trimpValues, 7);

  // Calculate CTL (42-day EWMA)
  const ctl = calculateEWMA(trimpValues, 42);

  // Calculate TSB (Training Stress Balance)
  const tsb = ctl - atl;

  // Calculate ACWR (Acute:Chronic Workload Ratio)
  const acwr = ctl > 0 ? atl / ctl : 1;

  // Determine trend (compare last 7 days to previous 7 days)
  let trend: 'increasing' | 'stable' | 'decreasing' = 'stable';
  if (trimpValues.length >= 14) {
    const recentSum = trimpValues.slice(-7).reduce((sum, v) => sum + v, 0);
    const previousSum = trimpValues.slice(-14, -7).reduce((sum, v) => sum + v, 0);

    if (recentSum > previousSum * 1.1) {
      trend = 'increasing';
    } else if (recentSum < previousSum * 0.9) {
      trend = 'decreasing';
    }
  }

  // Assess injury risk based on ACWR and TSB
  // Priority: TSB fatigue state should override ACWR "continue" recommendations
  let injuryRisk: 'low' | 'moderate' | 'high' | 'very-high' = 'low';
  const recommendations: string[] = [];

  // Check for severe fatigue FIRST - this takes priority
  const isSeverelyFatigued = tsb < -20;
  const isFatigued = tsb < -10;

  if (acwr < 0.8) {
    injuryRisk = 'moderate';
    recommendations.push('Training load below baseline - safe to gradually increase volume');
  } else if (acwr <= 1.3) {
    injuryRisk = 'low';
    // Only recommend continuing if NOT severely fatigued
    if (!isSeverelyFatigued && !isFatigued) {
      recommendations.push('Optimal training load ratio - continue current training');
    }
  } else if (acwr <= 1.5) {
    injuryRisk = 'high';
    recommendations.push('⚠️ High training load ratio - consider reducing volume');
  } else {
    injuryRisk = 'very-high';
    recommendations.push('🚨 Very high training load - risk of overtraining injury');
  }

  // Add TSB-based recommendations
  if (isSeverelyFatigued) {
    // Upgrade injury risk when severely fatigued
    injuryRisk = injuryRisk === 'very-high' ? 'very-high' : 'high';
    recommendations.unshift('🚨 Severely fatigued (TSB: ' + tsb.toFixed(0) + ') - recovery week required');
  } else if (isFatigued) {
    recommendations.push('⚠️ Fatigued - reduce training volume this week');
  } else if (tsb > 20) {
    recommendations.push('Very fresh - good time for high-intensity training');
  } else if (tsb > 5) {
    recommendations.push('Well-rested - ready for harder workouts');
  }

  // Add trend-based recommendations
  if (trend === 'increasing' && acwr > 1.2) {
    recommendations.push('Volume increasing too quickly - reduce ramp rate');
  }

  return {
    acute: Math.round(atl * 10) / 10,
    chronic: Math.round(ctl * 10) / 10,
    tsb: Math.round(tsb * 10) / 10,
    ratio: Math.round(acwr * 100) / 100,
    acwr: Math.round(acwr * 100) / 100,
    trend,
    lastUpdated: new Date().toISOString(),
    injuryRisk,
    recommendations,
  };
}

/**
 * Calculate training load from Strava activities directly
 */
export function calculateTrainingLoadFromActivities(
  activities: StravaActivity[],
  userMaxHR: number = 185,
  userRestingHR: number = 60
): LoadMetrics {
  const dailyHistory = groupActivitiesByDay(activities, userMaxHR, 42, userRestingHR);
  return calculateTrainingLoad(dailyHistory);
}

/**
 * Get weekly TRIMP totals for charting
 */
export function getWeeklyTRIMPHistory(
  dailyHistory: DailyTRIMP[],
  weeks: number = 8
): { week: string; trimp: number; miles: number }[] {
  const weeklyData: { week: string; trimp: number; miles: number }[] = [];

  // Group by week (7-day periods)
  for (let i = 0; i < weeks; i++) {
    const startIdx = dailyHistory.length - ((weeks - i) * 7);
    const endIdx = startIdx + 7;

    if (startIdx < 0) continue;

    const weekDays = dailyHistory.slice(startIdx, endIdx);
    const weekTrimp = weekDays.reduce((sum, d) => sum + d.trimp, 0);
    const weekMiles = weekDays.reduce((sum, d) => sum + d.distanceMiles, 0);

    weeklyData.push({
      week: `Week -${weeks - i}`,
      trimp: Math.round(weekTrimp),
      miles: Math.round(weekMiles * 10) / 10,
    });
  }

  return weeklyData;
}

/**
 * Predict optimal training window based on current load
 *
 * Returns number of days until optimal training window (TSB near 0)
 */
export function predictOptimalTrainingWindow(
  loadMetrics: LoadMetrics
): { daysUntilOptimal: number; recommendation: string } {
  const { tsb, acute, chronic, trend } = loadMetrics;

  // If already optimal
  if (tsb >= -5 && tsb <= 5) {
    return {
      daysUntilOptimal: 0,
      recommendation: 'Currently in optimal training window',
    };
  }

  // If too fatigued
  if (tsb < -5) {
    // Estimate days needed based on current ATL decline rate
    const fatigueLevel = Math.abs(tsb);
    const recoveryDays = Math.ceil(fatigueLevel / 3); // Rough estimate

    return {
      daysUntilOptimal: recoveryDays,
      recommendation: `Need ${recoveryDays} days of easy training or rest to reach optimal state`,
    };
  }

  // If too fresh (might be detrained)
  if (tsb > 5) {
    return {
      daysUntilOptimal: 0,
      recommendation: 'Very fresh - can handle high-intensity training now',
    };
  }

  return {
    daysUntilOptimal: 0,
    recommendation: 'Training load balanced',
  };
}

/**
 * Check if current load supports increasing volume
 */
export function canIncreaseVolume(loadMetrics: LoadMetrics): boolean {
  return (
    loadMetrics.acwr < 1.2 && // Safe load ratio
    loadMetrics.tsb > -10 && // Not too fatigued
    loadMetrics.injuryRisk !== 'high' &&
    loadMetrics.injuryRisk !== 'very-high'
  );
}

/**
 * Calculate recommended adjustment percent based on load metrics
 */
export function getLoadBasedAdjustment(loadMetrics: LoadMetrics): {
  adjustmentPercent: number;
  reasoning: string;
} {
  const { acwr, tsb, injuryRisk } = loadMetrics;

  // Priority 1: Extremely high ACWR (>= 1.6) - most immediate danger (spike in load)
  if (acwr >= 1.6 || injuryRisk === 'very-high') {
    return {
      adjustmentPercent: -15,
      reasoning: `Very high training load (ACWR: ${acwr.toFixed(2)}) - need significant recovery`,
    };
  }

  // Priority 2: Severe fatigue (TSB < -20) - accumulated fatigue
  if (tsb < -20) {
    return {
      adjustmentPercent: -15,
      reasoning: `Severely fatigued (TSB: ${tsb.toFixed(1)}) - need recovery week`,
    };
  }

  // Priority 3: High ACWR (> 1.3) - moderate spike in load
  if (injuryRisk === 'high' || acwr > 1.3) {
    return {
      adjustmentPercent: -10,
      reasoning: `High training load (ACWR: ${acwr.toFixed(2)}) - need moderate recovery`,
    };
  }

  // Priority 4: Moderate fatigue (TSB < -10)
  if (tsb < -10) {
    return {
      adjustmentPercent: -10,
      reasoning: `Fatigued (TSB: ${tsb.toFixed(1)}) - reduce training load`,
    };
  }

  // Very fresh - can increase volume
  if (acwr < 0.8 && tsb > 10) {
    return {
      adjustmentPercent: 5,
      reasoning: `Fresh and undertrained (ACWR: ${acwr.toFixed(2)}, TSB: ${tsb.toFixed(1)}) - can safely increase volume`,
    };
  }

  // Optimal - no adjustment needed
  return {
    adjustmentPercent: 0,
    reasoning: `Optimal training load (ACWR: ${acwr.toFixed(2)}, TSB: ${tsb.toFixed(1)})`,
  };
}
