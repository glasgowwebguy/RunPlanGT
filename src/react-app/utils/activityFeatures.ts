/**
 * Activity Features Extraction
 *
 * Extracts features from Strava activities for adaptive training analysis:
 * - Basic metrics (distance, duration, pace)
 * - Heart rate zones and intensity
 * - TRIMP (Training Impulse) calculation
 * - Elevation and terrain analysis
 */

import type { StravaActivity } from '@/shared/recommendationTypes';

export interface ActivityFeatures {
  // Basic metrics
  localDate: string; // YYYY-MM-DD
  distanceMiles: number;
  distanceMeters: number;
  movingTimeSec: number;
  elapsedTimeSec: number;

  // Pace
  averagePacePerMile: number; // minutes per mile
  averagePacePerKm: number; // minutes per km

  // Heart rate
  avgHr?: number;
  maxHr?: number;

  // Intensity
  intensityFactor: number; // 0-1 scale
  trimp: number; // Training impulse score
  trimpMethod: 'stream' | 'average' | 'estimated' | 'none'; // How TRIMP was calculated

  // HR Zone distribution (estimated)
  hrZones?: HRZoneDistribution;

  // Elevation
  elevationGainMeters: number;
  elevationGainFeet: number;

  // Metadata
  activityType: string;
  activityName: string;
  activityId: number;
}

export interface HRZoneDistribution {
  zone1: number; // % of time in Zone 1 (50-60% max HR)
  zone2: number; // % of time in Zone 2 (60-70% max HR)
  zone3: number; // % of time in Zone 3 (70-80% max HR)
  zone4: number; // % of time in Zone 4 (80-90% max HR)
  zone5: number; // % of time in Zone 5 (90-100% max HR)
}

/**
 * Extract all features from a Strava activity
 *
 * @param activity - Strava activity object
 * @param userMaxHR - User's maximum heart rate (default: 185)
 * @param hrStream - Optional heart rate stream data for precise TRIMP calculation
 * @param userRestingHR - User's resting heart rate for Karvonen formula (default: 60)
 * @returns Activity features including zone-based TRIMP
 */
export function extractActivityFeatures(
  activity: StravaActivity,
  userMaxHR: number = 185,
  hrStream?: number[],
  userRestingHR: number = 60
): ActivityFeatures {

  // Convert distance from meters to miles
  const distanceMiles = activity.distance * 0.000621371;

  // Calculate pace (minutes per mile)
  const averagePacePerMile = distanceMiles > 0
    ? (activity.moving_time / 60) / distanceMiles
    : 0;

  // Calculate pace (minutes per km)
  const distanceKm = activity.distance / 1000;
  const averagePacePerKm = distanceKm > 0
    ? (activity.moving_time / 60) / distanceKm
    : 0;

  // Calculate intensity factor using Karvonen formula (% of HR reserve)
  const intensityFactor = activity.average_heartrate
    ? calculateIntensityFactor(activity.average_heartrate, userMaxHR, userRestingHR)
    : estimateIntensityFromPace(averagePacePerMile);

  // ✨ NEW: Calculate zone-based TRIMP
  let trimp = 0;
  let trimpMethod: 'stream' | 'average' | 'estimated' | 'none' = 'none';

  if (hrStream && hrStream.length > 0) {
    // Best: Use HR stream for most accurate TRIMP
    trimp = calculateZoneTRIMPFromStream(hrStream, userMaxHR);
    trimpMethod = 'stream';
  } else if (activity.average_heartrate) {
    // Good: Use average HR for zone-based TRIMP
    trimp = calculateZoneTRIMPFromAverage(
      activity.average_heartrate,
      userMaxHR,
      activity.moving_time
    );
    trimpMethod = 'average';
  } else {
    // Fallback: Estimate from pace when no HR data
    trimp = calculateTRIMPFromIntensity(activity.moving_time, intensityFactor);
    trimpMethod = 'estimated';
  }

  // Estimate HR zone distribution
  const hrZones = activity.average_heartrate
    ? estimateHRZoneDistribution(activity.average_heartrate, userMaxHR)
    : undefined;

  // Extract local date (YYYY-MM-DD)
  const localDate = activity.start_date.split('T')[0];

  // Elevation conversions
  const elevationGainMeters = activity.total_elevation_gain || 0;
  const elevationGainFeet = elevationGainMeters * 3.28084;

  return {
    localDate,
    distanceMiles,
    distanceMeters: activity.distance,
    movingTimeSec: activity.moving_time,
    elapsedTimeSec: activity.elapsed_time,
    averagePacePerMile,
    averagePacePerKm,
    avgHr: activity.average_heartrate,
    maxHr: activity.max_heartrate,
    intensityFactor,
    trimp,
    trimpMethod,
    hrZones,
    elevationGainMeters,
    elevationGainFeet,
    activityType: activity.type,
    activityName: activity.name,
    activityId: activity.id,
  };
}

/**
 * Calculate intensity factor from heart rate
 * Formula: (avgHR - restingHR) / (maxHR - restingHR)
 */
function calculateIntensityFactor(
  avgHR: number,
  maxHR: number,
  restingHR: number = 60
): number {
  const hrReserve = maxHR - restingHR;
  if (hrReserve <= 0) return 0.5; // Default moderate intensity

  const intensity = (avgHR - restingHR) / hrReserve;
  return Math.max(0, Math.min(1, intensity)); // Clamp to 0-1
}

/**
 * Estimate intensity from pace (when HR data not available)
 * Assumes: <8 min/mi = high, 8-10 = moderate, >10 = easy
 */
function estimateIntensityFromPace(pacePerMile: number): number {
  if (pacePerMile === 0) return 0.5; // Default

  if (pacePerMile < 7) return 0.9; // Fast (90% intensity)
  if (pacePerMile < 8) return 0.8; // Moderately fast
  if (pacePerMile < 9) return 0.7; // Moderate
  if (pacePerMile < 10) return 0.6; // Easy-moderate
  return 0.5; // Easy (50% intensity)
}

/**
 * Calculate zone-based TRIMP from heart rate stream data
 *
 * Zone-Based TRIMP Formula (Lucia et al.):
 * - Zone 1 (50-60% max HR): 1 point per minute
 * - Zone 2 (60-70% max HR): 2 points per minute
 * - Zone 3 (70-80% max HR): 3 points per minute
 * - Zone 4 (80-90% max HR): 4 points per minute
 * - Zone 5 (90-100% max HR): 5 points per minute
 *
 * @param hrStream - Array of heart rate values (bpm), typically one per second
 * @param maxHR - User's maximum heart rate
 * @returns TRIMP score
 */
export function calculateZoneTRIMPFromStream(
  hrStream: number[],
  maxHR: number
): number {
  if (!hrStream || hrStream.length === 0) return 0;

  let trimp = 0;

  // Process each HR data point (assumes 1-second intervals)
  for (const hr of hrStream) {
    if (!hr || hr <= 0) continue; // Skip invalid data points

    // Calculate HR as percentage of max
    const hrPercent = hr / maxHR;

    // Determine zone and accumulate weighted time
    // Each second contributes (zone_weight / 60) since zones are in points per minute
    let zoneWeight = 1; // Default to Zone 1

    if (hrPercent >= 0.90) {
      zoneWeight = 5; // Zone 5 (90-100%)
    } else if (hrPercent >= 0.80) {
      zoneWeight = 4; // Zone 4 (80-90%)
    } else if (hrPercent >= 0.70) {
      zoneWeight = 3; // Zone 3 (70-80%)
    } else if (hrPercent >= 0.60) {
      zoneWeight = 2; // Zone 2 (60-70%)
    } else if (hrPercent >= 0.50) {
      zoneWeight = 1; // Zone 1 (50-60%)
    } else {
      zoneWeight = 1; // Below Zone 1, treat as Zone 1
    }

    // Accumulate TRIMP (divide by 60 to convert per-second to per-minute)
    trimp += zoneWeight / 60;
  }

  return Math.round(trimp * 10) / 10; // Round to 1 decimal
}

/**
 * Calculate zone-based TRIMP from average heart rate (fallback method)
 *
 * When stream data is unavailable, use average HR to estimate zone
 * and apply duration × zone weight.
 *
 * @param avgHR - Average heart rate during activity
 * @param maxHR - User's maximum heart rate
 * @param durationSec - Activity duration in seconds
 * @returns TRIMP score
 */
export function calculateZoneTRIMPFromAverage(
  avgHR: number,
  maxHR: number,
  durationSec: number
): number {
  if (!avgHR || avgHR <= 0 || durationSec <= 0) return 0;

  const durationMin = durationSec / 60;
  const hrPercent = avgHR / maxHR;

  // Determine zone weight based on average HR
  let zoneWeight = 1;

  if (hrPercent >= 0.90) {
    zoneWeight = 5; // Zone 5
  } else if (hrPercent >= 0.80) {
    zoneWeight = 4; // Zone 4
  } else if (hrPercent >= 0.70) {
    zoneWeight = 3; // Zone 3
  } else if (hrPercent >= 0.60) {
    zoneWeight = 2; // Zone 2
  } else if (hrPercent >= 0.50) {
    zoneWeight = 1; // Zone 1
  } else {
    zoneWeight = 1; // Below Zone 1
  }

  const trimp = durationMin * zoneWeight;

  return Math.round(trimp * 10) / 10; // Round to 1 decimal
}

/**
 * @deprecated Use calculateZoneTRIMPFromAverage() instead
 *
 * OLD: Calculate TRIMP (Training Impulse) using exponential formula
 * This function is deprecated because it uses a hardcoded resting HR of 60 bpm
 * which doesn't work for all users.
 *
 * Edwards TRIMP formula:
 * TRIMP = duration (min) × HR intensity × e^(1.92 × HR intensity)
 *
 * Scientific basis: Banister et al. (1975), Edwards (1993)
 */
export function calculateTRIMP(
  durationSec: number,
  avgHR: number,
  maxHR: number,
  restingHR: number = 60
): number {
  const durationMin = durationSec / 60;
  const intensityFactor = calculateIntensityFactor(avgHR, maxHR, restingHR);

  // Edwards TRIMP with exponential weighting
  const trimp = durationMin * intensityFactor * Math.exp(1.92 * intensityFactor);

  return Math.round(trimp * 10) / 10; // Round to 1 decimal
}

/**
 * Calculate TRIMP from intensity factor (when HR not available)
 * Uses simplified formula without exponential weighting
 */
function calculateTRIMPFromIntensity(
  durationSec: number,
  intensityFactor: number
): number {
  const durationMin = durationSec / 60;

  // Simplified TRIMP = duration × intensity × 10
  // Scaled to match typical HR-based TRIMP values
  const trimp = durationMin * intensityFactor * 10;

  return Math.round(trimp * 10) / 10;
}

/**
 * Estimate HR zone distribution from average HR
 *
 * Note: This is a simplified estimation. Real distribution would require
 * the full HR stream from Strava's activity streams API.
 *
 * Assumption: HR follows a normal distribution around the average
 */
function estimateHRZoneDistribution(
  avgHR: number,
  maxHR: number
): HRZoneDistribution {
  // Calculate which zone the average HR falls into
  const hrPercent = avgHR / maxHR;

  // Zone boundaries (as % of max HR)
  const zones = [
    { name: 'zone1', min: 0.50, max: 0.60 },
    { name: 'zone2', min: 0.60, max: 0.70 },
    { name: 'zone3', min: 0.70, max: 0.80 },
    { name: 'zone4', min: 0.80, max: 0.90 },
    { name: 'zone5', min: 0.90, max: 1.00 },
  ];

  // Find primary zone
  let primaryZone = 2; // Default to Zone 2
  for (let i = 0; i < zones.length; i++) {
    if (hrPercent >= zones[i].min && hrPercent < zones[i].max) {
      primaryZone = i;
      break;
    }
  }

  // Estimate distribution (simplified model)
  // Primary zone gets 60%, adjacent zones get 20% each
  const distribution: HRZoneDistribution = {
    zone1: 0,
    zone2: 0,
    zone3: 0,
    zone4: 0,
    zone5: 0,
  };

  const zoneKeys = ['zone1', 'zone2', 'zone3', 'zone4', 'zone5'];
  distribution[zoneKeys[primaryZone] as keyof HRZoneDistribution] = 60;

  if (primaryZone > 0) {
    distribution[zoneKeys[primaryZone - 1] as keyof HRZoneDistribution] = 20;
  }
  if (primaryZone < 4) {
    distribution[zoneKeys[primaryZone + 1] as keyof HRZoneDistribution] = 20;
  }

  return distribution;
}

/**
 * Calculate average weekly mileage from activities
 */
export function calculateAverageWeeklyMileage(
  activities: StravaActivity[],
  weeks: number = 4
): number {
  if (activities.length === 0) return 0;

  const totalMiles = activities.reduce((sum, activity) => {
    return sum + (activity.distance * 0.000621371);
  }, 0);

  // Divide by number of weeks, or by actual weeks if fewer activities
  const actualWeeks = Math.min(weeks, Math.ceil(activities.length / 5)); // Assume 5 runs/week

  return totalMiles / Math.max(1, actualWeeks);
}

/**
 * Determine if an activity is "hard" based on intensity
 */
export function isHardWorkout(features: ActivityFeatures): boolean {
  // Hard if:
  // - Intensity > 0.75 (75% of max HR)
  // - OR pace < 8:00/mile (fast pace)
  // - OR high-intensity zones (Zone 4+) > 40%

  if (features.intensityFactor > 0.75) {
    return true;
  }

  if (features.averagePacePerMile > 0 && features.averagePacePerMile < 8) {
    return true;
  }

  if (features.hrZones) {
    const highIntensity = features.hrZones.zone4 + features.hrZones.zone5;
    if (highIntensity > 40) {
      return true;
    }
  }

  return false;
}

/**
 * Calculate consecutive hard days
 */
export function calculateConsecutiveHardDays(
  activities: StravaActivity[],
  userMaxHR: number = 185
): number {
  if (activities.length === 0) return 0;

  // Sort by date (most recent first)
  const sorted = [...activities].sort((a, b) =>
    new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
  );

  let consecutive = 0;
  for (const activity of sorted) {
    const features = extractActivityFeatures(activity, userMaxHR);
    if (isHardWorkout(features)) {
      consecutive++;
    } else {
      break; // Stop at first easy/rest day
    }
  }

  return consecutive;
}
