import z from "zod";
import { WorkoutSchema, WeekSchema } from "./types";

/**
 * Strava Activity Schema
 * Represents a completed activity from Strava
 */
export const StravaActivitySchema = z.object({
  id: z.number(),
  name: z.string(),
  start_date: z.string(), // ISO datetime (UTC)
  start_date_local: z.string().optional(), // ISO datetime (athlete's timezone) - FIX: Use this for day matching
  distance: z.number(), // meters
  moving_time: z.number(), // seconds
  elapsed_time: z.number(), // seconds
  type: z.string(), // "Run", "Ride", etc.
  average_heartrate: z.number().optional(),
  max_heartrate: z.number().optional(),
  average_speed: z.number().optional(), // m/s
  average_cadence: z.number().optional(), // steps per minute
  total_elevation_gain: z.number().optional(), // meters
});

/**
 * Actual Workout Data (from Strava)
 * Attached to planned workout after activity matching
 */
export const ActualWorkoutDataSchema = z.object({
  stravaActivityId: z.number(),
  distance: z.number(), // miles
  duration: z.number(), // seconds
  elevationGain: z.number(), // meters
  averageHeartrate: z.number().optional(),
  maxHeartrate: z.number().optional(),
  pace: z.number(), // min/mile
  completedAt: z.string(), // ISO timestamp
  matchedAutomatically: z.boolean(), // true if auto-matched, false if manually assigned
  matchQuality: z.enum(["perfect", "good", "partial"]), // How well it matched the plan
});

/**
 * Enhanced Workout Schema (with actual data)
 * Extends the base WorkoutSchema with completion data
 */
export const EnhancedWorkoutSchema = WorkoutSchema.extend({
  status: z.enum(["planned", "completed", "skipped", "missed"]).default("planned"),
  actual: ActualWorkoutDataSchema.optional(),
  acceptedRecommendation: z
    .object({
      recommendationId: z.string(),
      acceptedAt: z.string(),
      wasAdjusted: z.boolean(), // true if this workout was adjusted from original plan
    })
    .optional(),
});

/**
 * Workout Adjustment
 * Details of how a workout should be adjusted
 */
export const WorkoutAdjustmentSchema = z.object({
  dayOfWeek: z.string(), // "Monday", "Tuesday", etc.
  date: z.string(), // ISO date
  workoutType: z.string(),
  originalDistance: z.number(), // miles
  adjustedDistance: z.number(), // miles
  suggestedHeartRateZone: z.string(),
  reasoning: z.string().optional(),
});

/**
 * Week Performance Analysis
 * Statistics about completed week
 */
export const WeekPerformanceSchema = z.object({
  plannedWorkouts: z.number(),
  completedWorkouts: z.number(),
  skippedWorkouts: z.number(),
  plannedMiles: z.number(),
  actualMiles: z.number(),
  completionRate: z.number(), // 0-1
  totalElevation: z.number(), // meters
  avgHeartRate: z.number(), // bpm

  // Phase 2: Multi-factor analysis
  intensityCompliance: z.object({
    percentRunningTooHard: z.number(), // 0-1, percentage of workouts run too hard
    avgIntensity: z.number(), // 0-1, average intensity factor
  }).optional(),
  consecutiveHardDays: z.number().optional(), // Number of consecutive hard workouts
  volumeSpike: z.number().optional(), // Percentage increase from 4-week average
  avgTRIMP: z.number().optional(), // Average TRIMP per workout
});

/**
 * Next Week Adjustment
 * Details of how next week's plan should be adjusted
 */
export const NextWeekAdjustmentSchema = z.object({
  originalMiles: z.number(),
  adjustedMiles: z.number(),
  reductionPercent: z.number(), // Negative for reduction, positive for increase
  adjustedWorkouts: z.array(WorkoutAdjustmentSchema),
});

/**
 * Coach Recommendation
 * Complete recommendation with analysis and suggested changes
 */
export const CoachRecommendationSchema = z.object({
  id: z.string(),
  weekNumber: z.number(),
  generatedAt: z.string(), // ISO timestamp
  acceptedAt: z.string().optional(), // ISO timestamp
  status: z.enum(["pending", "accepted", "dismissed"]),

  trigger: z.object({
    type: z.enum([
      "incomplete_week",
      "overtraining",
      "undertraining",
      "injury_prevention",
      "low_completion", // Phase 2: <70% completion
      "intensity_too_high", // Phase 2: Running too hard
      "consecutive_hard_days", // Phase 2: 3+ consecutive hard workouts
      "volume_spike", // Phase 2: >10% volume increase
      "recommendation_loop", // Phase 2: 3+ consecutive reductions
    ]),
    detectedAt: z.string(),
  }),

  analysis: z.object({
    currentWeek: WeekPerformanceSchema,
  }),

  recommendation: z.object({
    reasoning: z.string(), // Human-readable explanation
    nextWeekAdjustment: NextWeekAdjustmentSchema,
  }),
});

/**
 * Enhanced Week Schema (with actuals and recommendations)
 * Extends the base WeekSchema with completion data and recommendations
 */
export const EnhancedWeekSchema = WeekSchema.extend({
  // Actual totals (calculated from completed workouts)
  actual: z
    .object({
      totalMiles: z.number(),
      completedWorkouts: z.number(),
      skippedWorkouts: z.number(),
      completionRate: z.number(), // 0-1
      totalElevation: z.number(),
      avgHeartRate: z.number(),
    })
    .optional(),

  // Recommendation (if generated)
  recommendation: CoachRecommendationSchema.optional(),
});

// TypeScript type exports
export type StravaActivity = z.infer<typeof StravaActivitySchema>;
export type ActualWorkoutData = z.infer<typeof ActualWorkoutDataSchema>;
export type EnhancedWorkout = z.infer<typeof EnhancedWorkoutSchema>;
export type WorkoutAdjustment = z.infer<typeof WorkoutAdjustmentSchema>;
export type WeekPerformance = z.infer<typeof WeekPerformanceSchema>;
export type NextWeekAdjustment = z.infer<typeof NextWeekAdjustmentSchema>;
export type CoachRecommendation = z.infer<typeof CoachRecommendationSchema>;
export type EnhancedWeek = z.infer<typeof EnhancedWeekSchema>;

// ═══════════════════════════════════════════════════════════════════════
// STRAVA STREAMS API TYPES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Strava Stream Data
 * Used for detailed heart rate analysis and zone-based TRIMP calculation
 */
export const StravaStreamDataSchema = z.object({
  data: z.array(z.number()),
  series_type: z.literal('time'),
  original_size: z.number().optional(),
  resolution: z.string().optional(),
});

export const StravaStreamsResponseSchema = z.object({
  heartrate: StravaStreamDataSchema.optional(),
  time: StravaStreamDataSchema.optional(),
  cached: z.boolean().optional(),
});

export type StravaStreamData = z.infer<typeof StravaStreamDataSchema>;
export type StravaStreamsResponse = z.infer<typeof StravaStreamsResponseSchema>;
