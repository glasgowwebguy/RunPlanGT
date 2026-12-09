import { HRZone } from "@/shared/adaptiveTypes";

/**
 * Calculate heart rate zones based on maximum heart rate
 * Uses percentages: Zone 1 (50-60%), Zone 2 (60-70%), Zone 3 (70-80%), Zone 4 (80-90%), Zone 5 (90-100%)
 */
export function calculateHRZones(maxHR: number): HRZone[] {
  return [
    {
      zone: 1,
      min: Math.round(maxHR * 0.5),
      max: Math.round(maxHR * 0.6),
      name: "Active Recovery",
      description: "Very easy, conversational pace. Used for recovery runs.",
    },
    {
      zone: 2,
      min: Math.round(maxHR * 0.6),
      max: Math.round(maxHR * 0.7),
      name: "Base/Aerobic",
      description: "Easy, comfortable pace. Builds aerobic base.",
    },
    {
      zone: 3,
      min: Math.round(maxHR * 0.7),
      max: Math.round(maxHR * 0.8),
      name: "Tempo",
      description:
        "Moderately hard, sustainable pace. Improves lactate threshold.",
    },
    {
      zone: 4,
      min: Math.round(maxHR * 0.8),
      max: Math.round(maxHR * 0.9),
      name: "Lactate Threshold",
      description: "Hard, race pace effort. Increases anaerobic capacity.",
    },
    {
      zone: 5,
      min: Math.round(maxHR * 0.9),
      max: Math.round(maxHR * 1.0),
      name: "VO2 Max",
      description: "Very hard, maximum effort. Improves maximum oxygen uptake.",
    },
  ];
}

/**
 * Estimate maximum heart rate using age-based formula (220 - age)
 * This is a general estimate; actual max HR varies by individual
 */
export function estimateMaxHR(age: number): number {
  return 220 - age;
}

/**
 * Get the appropriate HR zone for a workout type
 */
export function getZoneForWorkoutType(
  workoutType: string,
  zones: HRZone[]
): HRZone {
  const zoneMap: Record<string, number> = {
    EasyRun: 2,
    LongRun: 2,
    TempoRun: 3,
    Intervals: 4,
    HillRepeats: 4,
    Rest: 1,
    CrossTraining: 2,
    Yoga: 1,
    StrengthAndConditioning: 2,
    Pilates: 1,
    Custom: 2,
  };

  const zoneIndex = zoneMap[workoutType] || 2;
  return zones[zoneIndex - 1];
}

/**
 * Check if a heart rate is within the target zone
 */
export function isHRInZone(hr: number, zone: HRZone): boolean {
  return hr >= zone.min && hr <= zone.max;
}

/**
 * Calculate HR deviation from target zone
 * Returns percentage deviation from zone midpoint
 */
export function calculateHRDeviation(
  actualHR: number,
  targetZone: HRZone
): number {
  const zoneMidpoint = (targetZone.min + targetZone.max) / 2;
  return (actualHR - zoneMidpoint) / zoneMidpoint;
}

/**
 * Get status color based on HR performance
 */
export function getHRStatus(
  actualHR: number | undefined,
  targetZone: HRZone
): "success" | "warning" | "danger" | null {
  if (!actualHR) return null;

  const inZone = isHRInZone(actualHR, targetZone);
  if (inZone) return "success";

  const deviation = Math.abs(calculateHRDeviation(actualHR, targetZone));
  return deviation < 0.1 ? "warning" : "danger";
}

/**
 * Format HR zone for display
 */
export function formatHRZone(zone: HRZone): string {
  return `Zone ${zone.zone}: ${zone.min}-${zone.max} bpm (${zone.name})`;
}
