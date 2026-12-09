import z from "zod";

export const HeartRateZone = z.enum([
  "Zone1",
  "Zone2",
  "Zone3",
  "Zone4",
  "Zone5",
]);
export const WorkoutType = z.enum([
  "EasyRun",
  "LongRun",
  "TempoRun",
  "Intervals",
  "HillRepeats",
  "Rest",
  "CrossTraining",
  "Yoga",
  "StrengthAndConditioning",
  "Pilates",
  "Custom",
]);
export const TrainingPhase = z.enum([
  "Build",
  "Peak",
  "Taper",
  "Build (Recovery)",
  "Peak (Recovery)",
  "Taper (Recovery)",
]);
export const Theme = z.enum(["runnva", "stratva", "default", "blackmode"]);
export const DistanceUnit = z.enum(["miles", "kilometers"]);

export const WorkoutSchema = z.object({
  id: z.string(),
  type: WorkoutType,
  customName: z.string().nullable().default(null),
  distance: z.number().nullable(),
  originalDistance: z.number().nullable().optional(), // Track original planned distance before adaptive adjustments
  heartRateZone: HeartRateZone.nullable(),
  description: z.string(),
  useMinutes: z.boolean().optional().default(false), // For Custom workouts: true = minutes, false = distance
  isDoubleDay: z.boolean().default(false),
  workout2: z
    .object({
      type: WorkoutType,
      customName: z.string().nullable().default(null),
      distance: z.number().nullable(),
      originalDistance: z.number().nullable().optional(), // Track original planned distance before adaptive adjustments
      heartRateZone: HeartRateZone.nullable(),
      description: z.string(),
      useMinutes: z.boolean().optional().default(false), // For Custom workouts: true = minutes, false = distance
    })
    .nullable()
    .default(null),
});

export const DaySchema = z.object({
  date: z.string(),
  dayName: z.string(),
  workout: WorkoutSchema.nullable(),
});

export const WeekSchema = z.object({
  weekNumber: z.number(),
  phase: TrainingPhase,
  startDate: z.string(),
  endDate: z.string(),
  totalMiles: z.number(),
  originalTotalMiles: z.number().optional(), // Track original planned miles before adaptive adjustments
  hasBeenAdjusted: z.boolean().optional(), // Prevent double adjustments
  adjustmentHistory: z.array(z.object({
    appliedAt: z.string(), // ISO timestamp
    reductionPercent: z.number(),
    reason: z.string().optional(),
  })).optional(), // Track all adjustments applied to this week

  // Race week detection (Phase 2)
  containsRaceDay: z.boolean().optional(), // Does this week contain a race?
  raceDetails: z.object({
    date: z.string(),
    distance: z.string(), // "Marathon", "Half Marathon", "10K"
    isKeyRace: z.boolean(), // A-race vs B-race
  }).optional(),

  days: z.array(DaySchema),
});

export const TrainingPlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  raceDate: z.string(),
  raceDistance: z.enum([
    "5K",
    "10K",
    "HalfMarathon",
    "Marathon",
    "50K",
    "50Mile",
    "100K",
    "100Mile",
  ]),
  maxHeartRate: z.number(),
  currentWeeklyMiles: z.number(),
  targetWeeklyMiles: z.number(),
  experienceLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),
  trainingDays: z.number().min(4).max(7),
  longRunDay: z.enum([
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ]),
  selectedDays: z.array(
    z.enum([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ])
  ),
  weeks: z.array(WeekSchema),
  createdAt: z.string(),
  originalPlanBackup: z.array(WeekSchema).optional(), // Backup of original 26-week plan before compression
});

export type HeartRateZoneType = z.infer<typeof HeartRateZone>;
export type WorkoutTypeType = z.infer<typeof WorkoutType>;
export type TrainingPhaseType = z.infer<typeof TrainingPhase>;
export type ThemeType = z.infer<typeof Theme>;
export type DistanceUnitType = z.infer<typeof DistanceUnit>;
export type WorkoutType = z.infer<typeof WorkoutSchema>;
export type DayType = z.infer<typeof DaySchema>;
export type WeekType = z.infer<typeof WeekSchema>;
export type TrainingPlanType = z.infer<typeof TrainingPlanSchema>;

export const HeartRateZones = {
  Zone1: {
    range: "93-111",
    name: "Active Recovery",
    description: "Very easy, conversational pace",
  },
  Zone2: {
    range: "111-130",
    name: "Base/Aerobic",
    description: "Easy, comfortable pace",
  },
  Zone3: {
    range: "130-148",
    name: "Tempo",
    description: "Moderately hard, sustainable pace",
  },
  Zone4: {
    range: "148-167",
    name: "Lactate Threshold",
    description: "Hard, race pace effort",
  },
  Zone5: {
    range: "167-185",
    name: "VO2 Max",
    description: "Very hard, maximum effort",
  },
};

export const WorkoutTypes = {
  EasyRun: "Easy Run",
  LongRun: "Long Run",
  TempoRun: "Tempo Run",
  Intervals: "Intervals",
  HillRepeats: "Hill Repeats",
  Rest: "Rest",
  CrossTraining: "Cross Training",
  Yoga: "Yoga",
  StrengthAndConditioning: "Strength and Conditioning",
  Pilates: "Pilates",
  Custom: "Custom",
};
