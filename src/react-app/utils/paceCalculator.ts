import { PaceTargets } from "@/shared/adaptiveTypes";

/**
 * Calculate VDOT from a recent race performance
 * Uses Jack Daniels' VDOT formula (simplified version)
 *
 * @param distance - Race distance in meters
 * @param time - Race time in seconds
 * @returns VDOT score
 */
export function calculateVDOT(distance: number, time: number): number {
  // Convert to velocity (meters per minute)
  const velocity = distance / (time / 60);

  // Jack Daniels' formula for VO2
  const percentVO2 =
    0.8 +
    0.1894393 * Math.exp(-0.012778 * (time / 60)) +
    0.2989558 * Math.exp(-0.1932605 * (time / 60));

  // Calculate VDOT
  const vo2 = -4.6 + 0.182258 * velocity + 0.000104 * velocity * velocity;
  const vdot = vo2 / percentVO2;

  return Math.round(vdot);
}

/**
 * Calculate VDOT from pace and distance
 * Useful when you have pace per mile/km instead of total time
 *
 * @param paceSeconds - Pace in seconds per mile
 * @param distanceMiles - Distance in miles
 * @returns VDOT score
 */
export function calculateVDOTFromPace(
  paceSeconds: number,
  distanceMiles: number
): number {
  const totalSeconds = paceSeconds * distanceMiles;
  const distanceMeters = distanceMiles * 1609.34;
  return calculateVDOT(distanceMeters, totalSeconds);
}

/**
 * Convert VDOT to threshold pace (seconds per mile)
 * This is the base pace used for other calculations
 */
function vdotToThresholdPace(vdot: number): number {
  // Jack Daniels' threshold pace formula (simplified)
  // Returns seconds per mile
  const velocity = (vdot * 29.54) / (0.8 + 0.1894393 + 0.2989558);
  const secondsPerMile = (1609.34 / velocity) * 60;
  return Math.round(secondsPerMile);
}

/**
 * Calculate all training paces from VDOT
 * Returns paces in seconds per mile with min/max ranges
 */
export function calculatePaces(vdot: number): PaceTargets {
  const thresholdPace = vdotToThresholdPace(vdot);

  return {
    easy: {
      min: thresholdPace + 30,
      max: thresholdPace + 90, // Easy pace is slower
    },
    marathon: {
      min: thresholdPace + 10,
      max: thresholdPace + 30,
    },
    tempo: {
      min: thresholdPace - 5,
      max: thresholdPace + 5, // At threshold
    },
    interval: {
      min: thresholdPace - 30,
      max: thresholdPace - 15, // Faster than threshold
    },
    repetition: {
      min: thresholdPace - 50,
      max: thresholdPace - 35, // Much faster
    },
  };
}

/**
 * Get pace range for a specific workout type
 */
export function getPaceForWorkoutType(
  workoutType: string,
  paces: PaceTargets
): { min: number; max: number } {
  const zeroPace: { min: number; max: number } = { min: 0, max: 0 };

  const paceMap: Record<string, { min: number; max: number }> = {
    EasyRun: { min: paces.easy.min, max: paces.easy.max },
    LongRun: { min: paces.easy.min, max: paces.easy.max },
    TempoRun: { min: paces.tempo.min, max: paces.tempo.max },
    Intervals: { min: paces.interval.min, max: paces.interval.max },
    HillRepeats: { min: paces.interval.min, max: paces.interval.max },
    Rest: zeroPace,
    CrossTraining: { min: paces.easy.min, max: paces.easy.max },
    Yoga: zeroPace,
    StrengthAndConditioning: zeroPace,
    Pilates: zeroPace,
    Custom: { min: paces.easy.min, max: paces.easy.max },
  };

  return paceMap[workoutType] || { min: paces.easy.min, max: paces.easy.max };
}

/**
 * Adjust pace based on volume change
 * When volume increases, pace should slow slightly (inverse relationship)
 */
export function adjustPaceForVolume(
  basePace: { min: number; max: number },
  volumeAdjustment: number
): { min: number; max: number } {
  // Inverse square root relationship: more volume = slightly slower pace
  const paceAdjustment = 1 / Math.sqrt(1 + volumeAdjustment);

  return {
    min: Math.round(basePace.min * paceAdjustment),
    max: Math.round(basePace.max * paceAdjustment),
  };
}

/**
 * Format pace for display (converts seconds to MM:SS format)
 */
export function formatPace(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Format pace range for display
 */
export function formatPaceRange(pace: { min: number; max: number }): string {
  return `${formatPace(pace.min)} - ${formatPace(pace.max)}`;
}

/**
 * Convert pace string (MM:SS) to seconds
 */
export function parsePace(paceString: string): number {
  const [minutes, seconds] = paceString.split(":").map(Number);
  return minutes * 60 + seconds;
}

/**
 * Calculate pace from distance and time
 * @param distanceMeters - Distance in meters
 * @param timeSeconds - Time in seconds
 * @returns Pace in seconds per mile
 */
export function calculatePace(
  distanceMeters: number,
  timeSeconds: number
): number {
  const distanceMiles = distanceMeters / 1609.34;
  return Math.round(timeSeconds / distanceMiles);
}

/**
 * Estimate VDOT from recent Strava activities
 * Uses best efforts for common race distances
 */
export function estimateVDOTFromActivities(
  activities: Array<{ distance: number; time: number }>
): number {
  // Look for activities close to standard race distances
  const raceDistances = [
    { meters: 5000, name: "5K" },
    { meters: 10000, name: "10K" },
    { meters: 21097, name: "Half Marathon" },
    { meters: 42195, name: "Marathon" },
  ];

  let bestVDOT = 30; // Default minimum

  for (const race of raceDistances) {
    const matches = activities.filter(
      (a) => Math.abs(a.distance - race.meters) < 500
    );

    if (matches.length > 0) {
      // Find fastest time for this distance
      const fastest = matches.reduce((a, b) => (a.time < b.time ? a : b));
      const vdot = calculateVDOT(fastest.distance, fastest.time);
      bestVDOT = Math.max(bestVDOT, vdot);
    }
  }

  return bestVDOT;
}

/**
 * Check if pace is within target range
 */
export function isPaceInRange(
  actualPace: number,
  targetPace: { min: number; max: number }
): boolean {
  return actualPace >= targetPace.min && actualPace <= targetPace.max;
}

/**
 * Calculate pace deviation from target
 */
export function calculatePaceDeviation(
  actualPace: number,
  targetPace: { min: number; max: number }
): number {
  const targetMid = (targetPace.min + targetPace.max) / 2;
  return (actualPace - targetMid) / targetMid;
}

/**
 * Get status color based on pace performance
 */
export function getPaceStatus(
  actualPace: number | undefined,
  targetPace: { min: number; max: number }
): "success" | "warning" | "danger" | null {
  if (!actualPace) return null;

  const inRange = isPaceInRange(actualPace, targetPace);
  if (inRange) return "success";

  const deviation = Math.abs(calculatePaceDeviation(actualPace, targetPace));
  return deviation < 0.1 ? "warning" : "danger";
}
