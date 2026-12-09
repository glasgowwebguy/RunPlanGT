import z from "zod";

/**
 * Session types for daily recommendations
 */
export const SessionTypeSchema = z.enum([
  "Easy",
  "Tempo",
  "Interval",
  "Long",
  "Recovery",
  "Rest",
  "Custom",
]);

export type SessionType = z.infer<typeof SessionTypeSchema>;

/**
 * Training Load Metrics (ATL, CTL, TSB)
 */
export const TrainingLoadSchema = z.object({
  acute: z.number(), // Acute Training Load (7-day weighted average)
  chronic: z.number(), // Chronic Training Load (28-day weighted average)
  tsb: z.number(), // Training Stress Balance (CTL - ATL)
  ratio: z.number(), // Load Ratio (ATL/CTL) - ideal: 0.8-1.3
  trend: z.enum(["increasing", "stable", "decreasing"]),
  lastUpdated: z.string(), // ISO date
});

export type TrainingLoad = z.infer<typeof TrainingLoadSchema>;

/**
 * Recovery Metrics
 */
export const RecoveryMetricsSchema = z.object({
  restingHR: z.number().optional(), // Morning resting heart rate
  hrv: z.number().optional(), // Heart rate variability
  sleepQuality: z.number().min(0).max(10).optional(), // Self-reported 0-10
  fatigue: z.number().min(0).max(10).optional(), // Self-reported 0-10
  soreness: z.number().min(0).max(10).optional(), // Self-reported 0-10
  recoveryScore: z.number().min(0).max(100), // Composite score
});

export type RecoveryMetrics = z.infer<typeof RecoveryMetricsSchema>;

/**
 * Adaptive Factors (used for daily recommendation logic)
 */
export const AdaptiveFactorsSchema = z.object({
  load: TrainingLoadSchema,
  recovery: RecoveryMetricsSchema,
  compliance: z.number().min(0).max(1), // Recent workout compliance rate
  progression: z.number(), // Rate of volume increase (%)
  injuryRisk: z.number().min(0).max(1), // 0 = low, 1 = high
  daysUntilRace: z.number().optional(), // Days until goal race
  lastWorkoutDate: z.string().optional(), // ISO date
  consecutiveRestDays: z.number(), // Number of consecutive rest days
});

export type AdaptiveFactors = z.infer<typeof AdaptiveFactorsSchema>;

/**
 * Target HR Zones for recommendation
 */
export const TargetHRZonesSchema = z.object({
  primary: z.string(), // e.g., "Zone 2"
  range: z.tuple([z.number(), z.number()]), // [min, max] BPM
  percentage: z.tuple([z.number(), z.number()]).optional(), // [min%, max%] of max HR
});

export type TargetHRZones = z.infer<typeof TargetHRZonesSchema>;

/**
 * Interval structure for workouts
 */
export const IntervalStructureSchema = z.object({
  reps: z.number(),
  distance: z.number(), // miles per rep
  pace: z.string(), // e.g., "5K pace", "threshold"
  rest: z.string(), // e.g., "2:00", "400m jog"
});

export type IntervalStructure = z.infer<typeof IntervalStructureSchema>;

/**
 * Alternative workout option
 */
export const AlternativeWorkoutSchema = z.object({
  type: SessionTypeSchema,
  distance: z.number(), // miles (0 for rest)
  reasoning: z.string(),
  hrZone: z.string().optional(),
});

export type AlternativeWorkout = z.infer<typeof AlternativeWorkoutSchema>;

/**
 * Daily Recommendation
 */
export const DailyRecommendationSchema = z.object({
  id: z.string(),
  date: z.string(), // YYYY-MM-DD
  sessionType: SessionTypeSchema,
  targetMiles: z.number(),
  targetHRZones: TargetHRZonesSchema,

  // Workout structure (for intervals/tempo)
  intervals: IntervalStructureSchema.optional(),
  warmupMiles: z.number().optional(),
  cooldownMiles: z.number().optional(),

  // Reasoning and confidence
  reasoning: z.string(),
  confidence: z.number().min(0).max(1), // 0.0 to 1.0

  // Risk and benefit analysis
  risks: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),

  // Alternative options
  alternatives: z.array(AlternativeWorkoutSchema).optional(),

  // Underlying factors
  factors: AdaptiveFactorsSchema.optional(),

  // Metadata
  createdAt: z.string(), // ISO timestamp
  acceptedAt: z.string().optional(), // ISO timestamp
  rejectedAt: z.string().optional(), // ISO timestamp
});

export type DailyRecommendation = z.infer<typeof DailyRecommendationSchema>;

/**
 * Training impulse (TRIMP) score for a workout
 */
export interface WorkoutTRIMP {
  date: string;
  duration: number; // seconds
  avgHR: number;
  maxHR: number;
  trimp: number; // Calculated training impulse
}

/**
 * Activity summary for training load calculation
 */
export interface ActivitySummary {
  date: string; // YYYY-MM-DD
  distanceMiles: number;
  duration: number; // seconds
  avgHR?: number;
  elevationGain?: number;
  trimp: number; // Training impulse score
}
