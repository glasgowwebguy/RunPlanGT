/**
 * Experience Level Validation
 * Helps ensure users select appropriate experience level based on current weekly mileage
 */

export interface ExperienceLevelThresholds {
  min: number; // Minimum recommended weekly miles
  max: number; // Maximum recommended weekly miles
  recommended: string; // Message about this level
}

export interface ValidationResult {
  isAppropriate: boolean;
  message: string;
  suggestedLevel?: "Beginner" | "Intermediate" | "Advanced";
  isSuggestedStarting?: boolean; // True when showing recommended starting mileage
}

// Define thresholds for each race distance and experience level
const EXPERIENCE_THRESHOLDS: Record<
  string,
  Record<string, ExperienceLevelThresholds>
> = {
  "5K": {
    Beginner: {
      min: 1,
      max: 18,
      recommended:
        "Beginner 5K plans can start from ~1 mile/week and build gradually (aim toward 10-18 miles/week).",
    },
    Intermediate: {
      min: 12,
      max: 22,
      recommended:
        "Intermediate 5K runners typically run 12-22 miles per week with some race experience",
    },
    Advanced: {
      min: 18,
      max: 30,
      recommended:
        "Advanced 5K runners maintain 18-30 miles per week with extensive racing experience",
    },
  },
  "10K": {
    Beginner: {
      min: 10,
      max: 20,
      recommended: "10K beginners should have a base of 10-20 miles per week",
    },
    Intermediate: {
      min: 15,
      max: 30,
      recommended:
        "Intermediate 10K runners run 15-30 miles per week with previous race experience",
    },
    Advanced: {
      min: 22,
      max: 40,
      recommended:
        "Advanced 10K runners maintain 22-40 miles per week with multiple race finishes",
    },
  },
  HalfMarathon: {
    Beginner: {
      min: 10,
      max: 25,
      recommended:
        "Beginners should be running 10-25 miles per week consistently",
    },
    Intermediate: {
      min: 20,
      max: 45,
      recommended:
        "Intermediate runners typically run 20-45 miles per week with some race experience",
    },
    Advanced: {
      min: 35,
      max: 55,
      recommended:
        "Advanced runners maintain 35-55 miles per week with extensive racing experience",
    },
  },
  Marathon: {
    Beginner: {
      min: 15,
      max: 35,
      recommended:
        "Marathon beginners should have a base of 15-35 miles per week and half marathon experience",
    },
    Intermediate: {
      min: 25,
      max: 55,
      recommended:
        "Intermediate marathoners run 25-55 miles per week with previous marathon experience",
    },
    Advanced: {
      min: 45,
      max: 65,
      recommended:
        "Advanced marathoners maintain 45-65 miles per week with multiple marathon finishes",
    },
  },
  "50K": {
    Beginner: {
      min: 0,
      max: 0,
      recommended:
        "50K races are not recommended for beginners. Consider a marathon first.",
    },
    Intermediate: {
      min: 30,
      max: 60,
      recommended:
        "50K intermediate runners should run 30-60 miles per week with marathon experience",
    },
    Advanced: {
      min: 50,
      max: 70,
      recommended:
        "Advanced 50K runners maintain 50-70 miles per week with ultra experience",
    },
  },
  "50Mile": {
    Beginner: {
      min: 0,
      max: 0,
      recommended:
        "50-mile races are not recommended for beginners. Build experience with shorter ultras first.",
    },
    Intermediate: {
      min: 30,
      max: 65,
      recommended:
        "50-mile intermediate runners should run 30-65 miles per week with 50K+ experience",
    },
    Advanced: {
      min: 55,
      max: 80,
      recommended:
        "Advanced 50-mile runners maintain 55-80 miles per week with multiple ultra finishes",
    },
  },
  "100K": {
    Beginner: {
      min: 0,
      max: 0,
      recommended:
        "100K races are not recommended for beginners. Significant ultra experience required.",
    },
    Intermediate: {
      min: 30,
      max: 75,
      recommended:
        "100K intermediate runners should run 30-75 miles per week with 50-mile experience",
    },
    Advanced: {
      min: 65,
      max: 90,
      recommended:
        "Advanced 100K runners maintain 65-90 miles per week with extensive ultra experience",
    },
  },
  "100Mile": {
    Beginner: {
      min: 0,
      max: 0,
      recommended:
        "100-mile races are not recommended for beginners. Extensive ultra experience required.",
    },
    Intermediate: {
      min: 30,
      max: 80,
      recommended:
        "100-mile intermediate runners should run 30-80 miles per week with 100K+ experience",
    },
    Advanced: {
      min: 70,
      max: 100,
      recommended:
        "Advanced 100-mile runners maintain 70-100 miles per week with multiple 100K+ finishes",
    },
  },
};

/**
 * Validates if current weekly mileage is appropriate for selected experience level
 */
export function validateExperienceLevel(
  raceDistance: string,
  experienceLevel: string,
  currentWeeklyMiles: number,
  displayValue?: number,
  unit?: string
): ValidationResult {
  // Use display value and unit for messages if provided
  const displayMileage = displayValue ?? currentWeeklyMiles;
  const unitLabel = unit === "kilometers" ? "km/week" : "miles/week";

  // Helper to convert miles to display unit
  const toDisplayUnit = (miles: number): number => {
    if (unit === "kilometers") {
      return miles * 1.60934;
    }
    return miles;
  };

  // Helper to format threshold range in display unit
  const formatThresholdRange = (min: number, max: number): string => {
    const displayMin = Math.round(toDisplayUnit(min));
    const displayMax = Math.round(toDisplayUnit(max));
    return `${displayMin}-${displayMax} ${unitLabel}`;
  };

  const thresholds = EXPERIENCE_THRESHOLDS[raceDistance]?.[experienceLevel];

  if (!thresholds) {
    return {
      isAppropriate: true,
      message: "",
    };
  }

  // Check if this race distance is not recommended for beginners
  if (thresholds.min === 0 && thresholds.max === 0) {
    return {
      isAppropriate: false,
      message: `⚠️ ${thresholds.recommended}`,
      suggestedLevel: "Intermediate",
    };
  }

  // Check if mileage is too low
  if (currentWeeklyMiles < thresholds.min) {
    const thresholdRange = formatThresholdRange(thresholds.min, thresholds.max);
    return {
      isAppropriate: false,
      message: `⚠️ Your current mileage (${displayMileage.toFixed(
        1
      )} ${unitLabel}) is below the recommended minimum for ${experienceLevel} level. Recommended range: ${thresholdRange}`,
    };
  }

  // Check if mileage is too high (suggests higher experience level)
  if (currentWeeklyMiles > thresholds.max) {
    const suggestedLevel = getSuggestedLevel(raceDistance, currentWeeklyMiles);
    return {
      isAppropriate: false,
      message: `💡 Your current mileage (${displayMileage.toFixed(
        1
      )} ${unitLabel}) suggests you may be ready for ${suggestedLevel} level training. Consider selecting a more challenging plan.`,
      suggestedLevel,
    };
  }

  // Check if this is the recommended starting mileage (within 2 miles of minimum)
  if (
    currentWeeklyMiles >= thresholds.min &&
    currentWeeklyMiles <= thresholds.min + 2
  ) {
    const thresholdRange = formatThresholdRange(thresholds.min, thresholds.max);
    return {
      isAppropriate: true,
      message: `ℹ️ Suggested starting mileage for ${experienceLevel} level: ${displayMileage.toFixed(
        1
      )} ${unitLabel}. Recommended range: ${thresholdRange}`,
      isSuggestedStarting: true,
    };
  }

  // Mileage is appropriate
  return {
    isAppropriate: true,
    message: `✓ Your current mileage (${displayMileage.toFixed(
      1
    )} ${unitLabel}) is appropriate for ${experienceLevel} level training.`,
  };
}

/**
 * Suggests appropriate experience level based on current weekly mileage
 */
function getSuggestedLevel(
  raceDistance: string,
  currentWeeklyMiles: number
): "Beginner" | "Intermediate" | "Advanced" {
  const raceThresholds = EXPERIENCE_THRESHOLDS[raceDistance];
  if (!raceThresholds) return "Intermediate";

  // Check from highest to lowest
  if (
    currentWeeklyMiles >= raceThresholds.Advanced.min &&
    raceThresholds.Advanced.min > 0
  ) {
    return "Advanced";
  }
  if (
    currentWeeklyMiles >= raceThresholds.Intermediate.min &&
    raceThresholds.Intermediate.min > 0
  ) {
    return "Intermediate";
  }
  return "Beginner";
}

/**
 * Get recommended mileage range for a given race and experience level
 */
export function getRecommendedMileageRange(
  raceDistance: string,
  experienceLevel: string
): { min: number; max: number; message: string } | null {
  const thresholds = EXPERIENCE_THRESHOLDS[raceDistance]?.[experienceLevel];
  if (!thresholds) return null;

  return {
    min: thresholds.min,
    max: thresholds.max,
    message: thresholds.recommended,
  };
}
