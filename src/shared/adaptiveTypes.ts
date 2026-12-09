import z from "zod";
import { TrainingPlanSchema, WeekSchema, WorkoutSchema } from "./types";

// Heart Rate Zone
export const HRZoneSchema = z.object({
  zone: z.number().min(1).max(5),
  min: z.number(),
  max: z.number(),
  name: z.string(),
  description: z.string(),
});

export type HRZone = z.infer<typeof HRZoneSchema>;

// Pace Targets
export const PaceTargetsSchema = z.object({
  easy: z.object({ min: z.number(), max: z.number() }),
  marathon: z.object({ min: z.number(), max: z.number() }),
  tempo: z.object({ min: z.number(), max: z.number() }),
  interval: z.object({ min: z.number(), max: z.number() }),
  repetition: z.object({ min: z.number(), max: z.number() }),
});

export type PaceTargets = z.infer<typeof PaceTargetsSchema>;

// Adaptive Configuration
export const AdaptiveConfigSchema = z.object({
  maxHR: z.number(),
  zones: z.array(HRZoneSchema),
  paces: PaceTargetsSchema,
  baseWeeklyMileage: z.number(),
  vdot: z.number().optional(),
  aggressiveness: z.enum(["conservative", "moderate", "aggressive"]),
});

export type AdaptiveConfig = z.infer<typeof AdaptiveConfigSchema>;

// Adaptive Workout
export const AdaptiveWorkoutSchema = WorkoutSchema.extend({
  // Target metrics
  targetHR: HRZoneSchema,
  targetPace: z.object({ min: z.number(), max: z.number() }),
  expectedElevation: z.number().optional(),

  // Actual metrics (from Strava)
  stravaActivityId: z.number().optional(),
  actualDistance: z.number().optional(),
  actualHR: z.number().optional(),
  actualPace: z.number().optional(),
  actualElevation: z.number().optional(),
  completedAt: z.string().optional(),
  deviations: z
    .object({
      distancePercent: z.number(),
      hrPercent: z.number(),
      pacePercent: z.number(),
    })
    .optional(),

  // Adaptive tracking
  wasAdjusted: z.boolean(),
  originalDistance: z.number().optional(),
  adjustmentReason: z.string().optional(),
});

export type AdaptiveWorkout = z.infer<typeof AdaptiveWorkoutSchema>;

// Week Analysis
export const WeekAnalysisSchema = z.object({
  weekNumber: z.number(),
  startDate: z.string(),
  endDate: z.string(),

  // Metrics
  plannedDistance: z.number(),
  actualDistance: z.number(),
  loadRatio: z.number(),
  avgHeartRate: z.number(),
  targetHeartRate: z.number(),
  hrDeviation: z.number(),

  // Adjustment
  adjustment: z.number(),
  reason: z.string(),
  nextWeekMileage: z.number(),

  // Activities
  completedWorkouts: z.number(),
  totalWorkouts: z.number(),
  compliancePercent: z.number(),
});

export type WeekAnalysis = z.infer<typeof WeekAnalysisSchema>;

// Adaptive Week
export const AdaptiveWeekSchema = WeekSchema.extend({
  workouts: z.array(AdaptiveWorkoutSchema),
  analysis: WeekAnalysisSchema.optional(),
  adjustedFrom: z
    .object({
      originalMileage: z.number(),
      adjustmentPercent: z.number(),
      reason: z.string(),
    })
    .optional(),
});

export type AdaptiveWeek = z.infer<typeof AdaptiveWeekSchema>;

// Adaptive Plan
export const AdaptivePlanSchema = TrainingPlanSchema.extend({
  adaptiveEnabled: z.boolean(),
  stravaUserId: z.string().optional(),
  adaptiveConfig: AdaptiveConfigSchema.optional(),
  lastAdaptiveUpdate: z.string().optional(),
  weeks: z.array(AdaptiveWeekSchema),
});

export type AdaptivePlan = z.infer<typeof AdaptivePlanSchema>;

// Strava Activity
export interface StravaActivity {
  id: number;
  distance: number; // meters
  moving_time: number; // seconds
  elapsed_time?: number; // seconds
  average_heartrate?: number;
  max_heartrate?: number;
  average_speed?: number; // meters/second
  average_cadence?: number; // steps per minute
  total_elevation_gain?: number;
  start_date: string;
  type: string; // "Run", "Ride", etc.
  name: string;
}

// Strava Connection
export interface StravaConnection {
  userId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  athleteId: number;
  connectedAt: string;
  lastSyncAt: string;
  syncEnabled: boolean;
}
