/**
 * Historical Baseline Tracking
 *
 * Analyzes historical training data to establish personal baselines:
 * - Average weekly mileage
 * - Typical pace ranges
 * - Preferred training days
 * - Consistency patterns
 * - Training capacity
 *
 * Used for personalized adaptive recommendations
 */

import { StravaActivity } from '@/shared/recommendationTypes';
import { extractActivityFeatures } from './activityFeatures';
import { startOfWeek, endOfWeek, differenceInWeeks, parseISO, startOfDay } from 'date-fns';

export interface RunnerBaseline {
  userId: string;
  calculatedAt: string;
  periodStart: string;
  periodEnd: string;
  weeksAnalyzed: number;

  // Volume metrics
  avgWeeklyMiles: number;
  avgWeeklyRuns: number;
  avgLongRunDistance: number;
  maxWeeklyMiles: number;
  stdDevWeeklyMiles: number; // Variability

  // Pace metrics
  avgPacePerMile: number; // Overall average
  avgEasyPace: number; // 70th percentile (slower)
  avgTempoPace: number; // 30th percentile (faster)
  fastest5KPace?: number;

  // Physiological
  avgMaxHR?: number;
  estimatedRestingHR?: number;
  avgCadence?: number;

  // Training patterns
  preferredRunDays: number[]; // 0=Sunday, 6=Saturday
  consistencyScore: number; // 0-100
  typicalRunsPerWeek: number;

  // Performance indicators
  vdot?: number; // Running fitness level
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced' | 'elite';
}

export interface WeeklyPattern {
  weekStart: string;
  totalMiles: number;
  runCount: number;
  longRunDistance: number;
  avgPace: number;
}

/**
 * Calculate runner baseline from historical activities
 */
export async function calculateBaseline(
  activities: StravaActivity[],
  userId: string,
  weeksBack: number = 12
): Promise<RunnerBaseline> {
  if (activities.length === 0) {
    throw new Error('No activities to analyze');
  }

  // Filter to running activities only
  const runs = activities.filter(a => a.type === 'Run');

  if (runs.length < 5) {
    throw new Error('Need at least 5 running activities to establish baseline');
  }

  // Sort by date (oldest first)
  runs.sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());

  const oldestDate = new Date(runs[0].start_date);
  const newestDate = new Date(runs[runs.length - 1].start_date);
  const actualWeeks = differenceInWeeks(newestDate, oldestDate) || 1;

  // Group activities by week
  const weeklyData = groupByWeek(runs, weeksBack);

  // Calculate volume metrics
  const volumeMetrics = calculateVolumeMetrics(weeklyData);

  // Calculate pace metrics
  const paceMetrics = calculatePaceMetrics(runs);

  // Calculate physiological metrics
  const physioMetrics = calculatePhysiologicalMetrics(runs);

  // Analyze training patterns
  const patterns = analyzeTrainingPatterns(runs);

  // Determine fitness level
  const fitnessLevel = determineFitnessLevel(volumeMetrics, paceMetrics);

  return {
    userId,
    calculatedAt: new Date().toISOString(),
    periodStart: oldestDate.toISOString(),
    periodEnd: newestDate.toISOString(),
    weeksAnalyzed: actualWeeks,
    ...volumeMetrics,
    ...paceMetrics,
    ...physioMetrics,
    preferredRunDays: patterns.preferredDays,
    consistencyScore: patterns.consistencyScore,
    typicalRunsPerWeek: patterns.avgRunsPerWeek,
    fitnessLevel,
  };
}

/**
 * Group activities by week
 */
function groupByWeek(activities: StravaActivity[], maxWeeks: number): WeeklyPattern[] {
  const weekMap = new Map<string, WeeklyPattern>();

  activities.forEach(activity => {
    const activityDate = parseISO(activity.start_date);
    const weekStart = startOfWeek(activityDate, { weekStartsOn: 0 }); // Sunday
    const weekKey = weekStart.toISOString().split('T')[0];

    if (!weekMap.has(weekKey)) {
      weekMap.set(weekKey, {
        weekStart: weekKey,
        totalMiles: 0,
        runCount: 0,
        longRunDistance: 0,
        avgPace: 0,
      });
    }

    const week = weekMap.get(weekKey)!;
    const features = extractActivityFeatures(activity);

    week.totalMiles += features.distanceMiles;
    week.runCount++;
    week.longRunDistance = Math.max(week.longRunDistance, features.distanceMiles);

    // Update average pace
    const totalPace = week.avgPace * (week.runCount - 1) + features.averagePacePerMile;
    week.avgPace = totalPace / week.runCount;
  });

  // Convert to array and sort (newest first)
  const weeks = Array.from(weekMap.values()).sort((a, b) =>
    b.weekStart.localeCompare(a.weekStart)
  );

  // Return only recent weeks
  return weeks.slice(0, maxWeeks);
}

/**
 * Calculate volume metrics
 */
function calculateVolumeMetrics(weeks: WeeklyPattern[]) {
  if (weeks.length === 0) {
    return {
      avgWeeklyMiles: 0,
      avgWeeklyRuns: 0,
      avgLongRunDistance: 0,
      maxWeeklyMiles: 0,
      stdDevWeeklyMiles: 0,
    };
  }

  const weeklyMiles = weeks.map(w => w.totalMiles);
  const avgWeeklyMiles = weeklyMiles.reduce((sum, m) => sum + m, 0) / weeks.length;
  const avgWeeklyRuns = weeks.reduce((sum, w) => sum + w.runCount, 0) / weeks.length;
  const avgLongRunDistance = weeks.reduce((sum, w) => sum + w.longRunDistance, 0) / weeks.length;
  const maxWeeklyMiles = Math.max(...weeklyMiles);

  // Calculate standard deviation
  const variance = weeklyMiles.reduce((sum, m) => sum + Math.pow(m - avgWeeklyMiles, 2), 0) / weeks.length;
  const stdDevWeeklyMiles = Math.sqrt(variance);

  return {
    avgWeeklyMiles: Math.round(avgWeeklyMiles * 10) / 10,
    avgWeeklyRuns: Math.round(avgWeeklyRuns * 10) / 10,
    avgLongRunDistance: Math.round(avgLongRunDistance * 10) / 10,
    maxWeeklyMiles: Math.round(maxWeeklyMiles * 10) / 10,
    stdDevWeeklyMiles: Math.round(stdDevWeeklyMiles * 10) / 10,
  };
}

/**
 * Calculate pace metrics
 */
function calculatePaceMetrics(activities: StravaActivity[]) {
  const paces = activities
    .map(a => extractActivityFeatures(a))
    .map(f => f.averagePacePerMile)
    .filter(p => p > 0 && p < 20) // Filter unrealistic paces
    .sort((a, b) => a - b); // Sort fastest to slowest

  if (paces.length === 0) {
    return {
      avgPacePerMile: 9.0,
      avgEasyPace: 10.0,
      avgTempoPace: 8.0,
    };
  }

  const avgPacePerMile = paces.reduce((sum, p) => sum + p, 0) / paces.length;

  // Easy pace: 70th percentile (slower end)
  const easyPaceIdx = Math.floor(paces.length * 0.7);
  const avgEasyPace = paces[easyPaceIdx] || paces[paces.length - 1];

  // Tempo pace: 30th percentile (faster end)
  const tempoPaceIdx = Math.floor(paces.length * 0.3);
  const avgTempoPace = paces[tempoPaceIdx] || paces[0];

  // Fastest 5K pace (assume 3-4 mile runs at fast pace)
  const shortFastRuns = activities
    .filter(a => {
      const miles = a.distance * 0.000621371;
      return miles >= 2.5 && miles <= 4.0;
    })
    .map(a => extractActivityFeatures(a).averagePacePerMile)
    .sort((a, b) => a - b);

  const fastest5KPace = shortFastRuns.length > 0 ? shortFastRuns[0] : undefined;

  return {
    avgPacePerMile: Math.round(avgPacePerMile * 10) / 10,
    avgEasyPace: Math.round(avgEasyPace * 10) / 10,
    avgTempoPace: Math.round(avgTempoPace * 10) / 10,
    fastest5KPace: fastest5KPace ? Math.round(fastest5KPace * 10) / 10 : undefined,
  };
}

/**
 * Calculate physiological metrics
 */
function calculatePhysiologicalMetrics(activities: StravaActivity[]) {
  const hrActivities = activities.filter(a => a.max_heartrate);
  const cadenceActivities = activities.filter(a => a.average_cadence);

  const avgMaxHR = hrActivities.length > 0
    ? hrActivities.reduce((sum, a) => sum + a.max_heartrate!, 0) / hrActivities.length
    : undefined;

  // Estimate resting HR from easy runs (low intensity)
  const easyRuns = activities.filter(a => {
    if (!a.average_heartrate) return false;
    const pace = (a.moving_time / 60) / (a.distance * 0.000621371);
    return pace > 9; // Slower than 9 min/mile is likely easy
  });

  const estimatedRestingHR = easyRuns.length > 0
    ? Math.min(...easyRuns.map(a => a.average_heartrate!)) - 20
    : undefined;

  const avgCadence = cadenceActivities.length > 0
    ? cadenceActivities.reduce((sum, a) => sum + a.average_cadence!, 0) / cadenceActivities.length
    : undefined;

  return {
    avgMaxHR: avgMaxHR ? Math.round(avgMaxHR) : undefined,
    estimatedRestingHR: estimatedRestingHR ? Math.round(estimatedRestingHR) : undefined,
    avgCadence: avgCadence ? Math.round(avgCadence) : undefined,
  };
}

/**
 * Analyze training patterns
 */
function analyzeTrainingPatterns(activities: StravaActivity[]) {
  const dayCount: { [day: number]: number } = {};

  activities.forEach(activity => {
    const date = parseISO(activity.start_date);
    const day = date.getDay(); // 0=Sunday, 6=Saturday

    dayCount[day] = (dayCount[day] || 0) + 1;
  });

  // Find top 4 most frequent days
  const preferredDays = Object.entries(dayCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)
    .map(([day]) => parseInt(day));

  // Calculate consistency score
  const weeks = groupByWeek(activities, 12);
  const avgMiles = weeks.reduce((sum, w) => sum + w.totalMiles, 0) / (weeks.length || 1);
  const variance = weeks.reduce((sum, w) => sum + Math.pow(w.totalMiles - avgMiles, 2), 0) / (weeks.length || 1);
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = avgMiles > 0 ? stdDev / avgMiles : 1;

  // Convert to 0-100 score (lower CV = higher consistency)
  const consistencyScore = Math.max(0, Math.min(100, (1 - coefficientOfVariation) * 100));

  const avgRunsPerWeek = weeks.reduce((sum, w) => sum + w.runCount, 0) / (weeks.length || 1);

  return {
    preferredDays,
    consistencyScore: Math.round(consistencyScore),
    avgRunsPerWeek: Math.round(avgRunsPerWeek * 10) / 10,
  };
}

/**
 * Determine fitness level based on volume and pace
 */
function determineFitnessLevel(
  volume: ReturnType<typeof calculateVolumeMetrics>,
  pace: ReturnType<typeof calculatePaceMetrics>
): 'beginner' | 'intermediate' | 'advanced' | 'elite' {
  const { avgWeeklyMiles } = volume;
  const { avgTempoPace } = pace;

  // Elite: 60+ mpw AND sub-6:30 tempo
  if (avgWeeklyMiles >= 60 && avgTempoPace < 6.5) {
    return 'elite';
  }

  // Advanced: 40+ mpw AND sub-7:30 tempo
  if (avgWeeklyMiles >= 40 && avgTempoPace < 7.5) {
    return 'advanced';
  }

  // Intermediate: 20+ mpw AND sub-9:00 tempo
  if (avgWeeklyMiles >= 20 && avgTempoPace < 9.0) {
    return 'intermediate';
  }

  // Beginner: Everything else
  return 'beginner';
}

/**
 * Compare current week to baseline
 */
export function compareToBaseline(
  currentWeekMiles: number,
  currentWeekRuns: number,
  baseline: RunnerBaseline
): {
  volumeDeviation: number; // % difference
  frequencyDeviation: number; // % difference
  recommendation: string;
  riskLevel: 'low' | 'moderate' | 'high';
} {
  const volumeDeviation = baseline.avgWeeklyMiles > 0
    ? ((currentWeekMiles - baseline.avgWeeklyMiles) / baseline.avgWeeklyMiles) * 100
    : 0;

  const frequencyDeviation = baseline.avgWeeklyRuns > 0
    ? ((currentWeekRuns - baseline.avgWeeklyRuns) / baseline.avgWeeklyRuns) * 100
    : 0;

  let recommendation = '';
  let riskLevel: 'low' | 'moderate' | 'high' = 'low';

  // High volume spike
  if (volumeDeviation > 30) {
    riskLevel = 'high';
    recommendation = `Volume ${Math.round(volumeDeviation)}% above baseline - high injury risk. Consider reducing mileage.`;
  } else if (volumeDeviation > 15) {
    riskLevel = 'moderate';
    recommendation = `Volume ${Math.round(volumeDeviation)}% above baseline - monitor for fatigue.`;
  } else if (volumeDeviation < -30) {
    recommendation = `Volume ${Math.abs(Math.round(volumeDeviation))}% below baseline - consider gradually increasing if feeling good.`;
  } else if (Math.abs(volumeDeviation) <= 15 && Math.abs(frequencyDeviation) <= 20) {
    recommendation = 'Training volume aligns well with your baseline patterns.';
  }

  return {
    volumeDeviation,
    frequencyDeviation,
    recommendation,
    riskLevel,
  };
}

/**
 * Save baseline to localStorage
 */
export function saveBaseline(baseline: RunnerBaseline): void {
  try {
    localStorage.setItem('runnerBaseline', JSON.stringify(baseline));
    localStorage.setItem('baselineTimestamp', new Date().toISOString());
    console.log('[Baseline] Saved to localStorage:', baseline);
  } catch (error) {
    console.error('[Baseline] Failed to save:', error);
  }
}

/**
 * Load baseline from localStorage
 */
export function loadBaseline(): RunnerBaseline | null {
  try {
    const stored = localStorage.getItem('runnerBaseline');
    if (!stored) return null;

    const baseline = JSON.parse(stored);
    console.log('[Baseline] Loaded from localStorage');
    return baseline;
  } catch (error) {
    console.error('[Baseline] Failed to load:', error);
    return null;
  }
}

/**
 * Check if baseline needs update (older than 2 weeks)
 */
export function baselineNeedsUpdate(): boolean {
  try {
    const timestamp = localStorage.getItem('baselineTimestamp');
    if (!timestamp) return true;

    const lastUpdate = new Date(timestamp);
    const now = new Date();
    const daysSince = differenceInWeeks(now, lastUpdate) * 7;

    return daysSince > 14; // Update every 2 weeks
  } catch {
    return true;
  }
}

/**
 * Format pace as MM:SS
 */
export function formatPace(paceMinutes: number): string {
  const minutes = Math.floor(paceMinutes);
  const seconds = Math.round((paceMinutes - minutes) * 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
