import { differenceInDays, parseISO, startOfDay } from "date-fns";

// Type definitions
export interface PlannedWorkout {
  id: string;
  date: string; // YYYY-MM-DD
  type: string;
  distance: number; // miles
  heartRateZone?: string;
}

export interface StravaActivity {
  id: number;
  name: string;
  start_date: string; // ISO datetime
  distance: number; // meters
  type: string;
  moving_time: number; // seconds
  elapsed_time: number;
  average_heartrate?: number;
  max_heartrate?: number;
  average_speed?: number;
}

export interface WorkoutMatch {
  plannedWorkout: PlannedWorkout;
  stravaActivity: StravaActivity | null;
  matchQuality: "perfect" | "good" | "partial" | "none";
  matchDetails: {
    dateMatch: boolean;
    distanceMatch: boolean;
    typeMatch: boolean;
    distanceVariance?: number; // percentage
  };
}

export interface CompletionStats {
  total: number;
  completed: number;
  partial: number;
  missed: number;
  completionRate: number;
  totalPlannedMiles: number;
  totalCompletedMiles: number;
}

/**
 * Match Strava activities with planned workouts
 * Uses scoring algorithm based on date, distance, and type
 */
export function matchWorkoutsWithActivities(
  plannedWorkouts: PlannedWorkout[],
  stravaActivities: StravaActivity[]
): WorkoutMatch[] {
  const matches: WorkoutMatch[] = [];

  for (const workout of plannedWorkouts) {
    const match = findBestMatch(workout, stravaActivities);
    matches.push(match);
  }

  return matches;
}

/**
 * Find the best matching Strava activity for a planned workout
 */
function findBestMatch(
  workout: PlannedWorkout,
  activities: StravaActivity[]
): WorkoutMatch {
  let bestMatch: StravaActivity | null = null;
  let bestScore = 0;
  let matchDetails = {
    dateMatch: false,
    distanceMatch: false,
    typeMatch: false,
  };

  // Extract date-only (YYYY-MM-DD) to avoid timezone issues
  const workoutDateStr = workout.date.split('T')[0];

  for (const activity of activities) {
    // ⭐ FIX: Use start_date_local (athlete's timezone) to match activities to correct day
    const activityStart = (activity as any).start_date_local || activity.start_date;
    const activityDateStr = activityStart.split('T')[0];

    // Compare dates as strings (YYYY-MM-DD format allows direct comparison)
    const daysDiff = activityDateStr === workoutDateStr ? 0 :
                     Math.abs(differenceInDays(parseISO(activityDateStr), parseISO(workoutDateStr)));

    // Only consider activities within 1 day of planned workout
    if (daysDiff > 1) continue;

    let score = 0;
    const details = {
      dateMatch: daysDiff === 0,
      distanceMatch: false,
      typeMatch: false,
      distanceVariance: 0,
    };

    // Date match (most important) - 50 points
    if (daysDiff === 0) {
      score += 50;
      details.dateMatch = true;
    } else {
      score += 25; // Partial credit for next/previous day
    }

    // Type match - 20 points
    if (activity.type === "Run") {
      score += 20;
      details.typeMatch = true;
    }

    // Distance match - up to 30 points
    const activityMiles = activity.distance * 0.000621371;
    const distanceVariance = Math.abs(
      ((activityMiles - workout.distance) / workout.distance) * 100
    );

    details.distanceVariance = distanceVariance;

    if (distanceVariance < 10) {
      score += 30; // Within 10% = perfect
      details.distanceMatch = true;
    } else if (distanceVariance < 20) {
      score += 20; // Within 20% = good
      details.distanceMatch = true;
    } else if (distanceVariance < 30) {
      score += 10; // Within 30% = acceptable
      details.distanceMatch = true;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = activity;
      matchDetails = details;
    }
  }

  // Determine match quality based on score
  let matchQuality: "perfect" | "good" | "partial" | "none" = "none";
  if (bestScore >= 90) matchQuality = "perfect"; // 100 possible
  else if (bestScore >= 70) matchQuality = "good";
  else if (bestScore >= 50) matchQuality = "partial";

  return {
    plannedWorkout: workout,
    stravaActivity: bestMatch,
    matchQuality,
    matchDetails,
  };
}

/**
 * Calculate completion statistics from workout matches
 */
export function calculateCompletionStats(
  matches: WorkoutMatch[]
): CompletionStats {
  const total = matches.length;
  const completed = matches.filter(
    (m) => m.matchQuality === "perfect" || m.matchQuality === "good"
  ).length;
  const partial = matches.filter((m) => m.matchQuality === "partial").length;
  const missed = total - completed - partial;

  const totalPlannedMiles = matches.reduce(
    (sum, m) => sum + m.plannedWorkout.distance,
    0
  );

  const totalCompletedMiles = matches
    .filter((m) => m.stravaActivity)
    .reduce((sum, m) => {
      if (m.stravaActivity) {
        return sum + m.stravaActivity.distance * 0.000621371;
      }
      return sum;
    }, 0);

  return {
    total,
    completed,
    partial,
    missed,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    totalPlannedMiles: Math.round(totalPlannedMiles * 10) / 10,
    totalCompletedMiles: Math.round(totalCompletedMiles * 10) / 10,
  };
}

/**
 * Format duration in seconds to readable string
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

/**
 * Format pace (min/mile)
 */
export function formatPace(
  distanceMeters: number,
  timeSeconds: number
): string {
  const miles = distanceMeters * 0.000621371;
  const paceMinPerMile = timeSeconds / 60 / miles;
  const minutes = Math.floor(paceMinPerMile);
  const seconds = Math.round((paceMinPerMile - minutes) * 60);

  return `${minutes}:${seconds.toString().padStart(2, "0")}/mi`;
}
