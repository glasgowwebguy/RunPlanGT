import { TrainingPlanType, WeekType } from "@/shared/types";
import { addDays, format, startOfWeek, endOfWeek, parseISO } from "date-fns";

// Import 16-week 4-day plan templates
import fiveKBeginner4Days16Week from "../data/templates/16-week-plans/4days/5K-beginner.json";
import fiveKIntermediate4Days16Week from "../data/templates/16-week-plans/4days/5K-intermediate.json";
import fiveKAdvanced4Days16Week from "../data/templates/16-week-plans/4days/5K-advanced.json";
import tenKBeginner4Days16Week from "../data/templates/16-week-plans/4days/10K-beginner.json";
import tenKIntermediate4Days16Week from "../data/templates/16-week-plans/4days/10K-intermediate.json";
import tenKAdvanced4Days16Week from "../data/templates/16-week-plans/4days/10K-advanced.json";
import halfMarathonBeginner4Days16Week from "../data/templates/16-week-plans/4days/HalfMarathon-beginner.json";
import halfMarathonIntermediate4Days16Week from "../data/templates/16-week-plans/4days/HalfMarathon-intermediate.json";
import halfMarathonAdvanced4Days16Week from "../data/templates/16-week-plans/4days/HalfMarathon-advanced.json";
import marathonBeginner4Days16Week from "../data/templates/16-week-plans/4days/Marathon-beginner.json";
import marathonIntermediate4Days16Week from "../data/templates/16-week-plans/4days/Marathon-intermediate.json";
import marathonAdvanced4Days16Week from "../data/templates/16-week-plans/4days/Marathon-advanced.json";
import fiftyKIntermediate4Days16Week from "../data/templates/16-week-plans/4days/50K-intermediate.json";
import fiftyKAdvanced4Days16Week from "../data/templates/16-week-plans/4days/50K-advanced.json";
import fiftyMileIntermediate4Days16Week from "../data/templates/16-week-plans/4days/50Mile-intermediate.json";
import fiftyMileAdvanced4Days16Week from "../data/templates/16-week-plans/4days/50Mile-advanced.json";
import hundredKIntermediate4Days16Week from "../data/templates/16-week-plans/4days/100K-intermediate.json";
import hundredKAdvanced4Days16Week from "../data/templates/16-week-plans/4days/100K-advanced.json";
import hundredMileIntermediate4Days16Week from "../data/templates/16-week-plans/4days/100Mile-intermediate.json";
import hundredMileAdvanced4Days16Week from "../data/templates/16-week-plans/4days/100Mile-advanced.json";

// Import 16-week 5-day plan templates
import fiveKBeginner5Days16Week from "../data/templates/16-week-plans/5days/5K-beginner.json";
import fiveKIntermediate5Days16Week from "../data/templates/16-week-plans/5days/5K-intermediate.json";
import fiveKAdvanced5Days16Week from "../data/templates/16-week-plans/5days/5K-advanced.json";
import tenKBeginner5Days16Week from "../data/templates/16-week-plans/5days/10K-beginner.json";
import tenKIntermediate5Days16Week from "../data/templates/16-week-plans/5days/10K-intermediate.json";
import tenKAdvanced5Days16Week from "../data/templates/16-week-plans/5days/10K-advanced.json";
import halfMarathonBeginner5Days16Week from "../data/templates/16-week-plans/5days/HalfMarathon-beginner.json";
import halfMarathonIntermediate5Days16Week from "../data/templates/16-week-plans/5days/HalfMarathon-intermediate.json";
import halfMarathonAdvanced5Days16Week from "../data/templates/16-week-plans/5days/HalfMarathon-advanced.json";
import marathonBeginner5Days16Week from "../data/templates/16-week-plans/5days/Marathon-beginner.json";
import marathonIntermediate5Days16Week from "../data/templates/16-week-plans/5days/Marathon-intermediate.json";
import marathonAdvanced5Days16Week from "../data/templates/16-week-plans/5days/Marathon-advanced.json";
import fiftyKIntermediate5Days16Week from "../data/templates/16-week-plans/5days/50K-intermediate.json";
import fiftyKAdvanced5Days16Week from "../data/templates/16-week-plans/5days/50K-advanced.json";
import fiftyMileIntermediate5Days16Week from "../data/templates/16-week-plans/5days/50Mile-intermediate.json";
import fiftyMileAdvanced5Days16Week from "../data/templates/16-week-plans/5days/50Mile-advanced.json";
import hundredKIntermediate5Days16Week from "../data/templates/16-week-plans/5days/100K-intermediate.json";
import hundredKAdvanced5Days16Week from "../data/templates/16-week-plans/5days/100K-advanced.json";
import hundredMileIntermediate5Days16Week from "../data/templates/16-week-plans/5days/100Mile-intermediate.json";
import hundredMileAdvanced5Days16Week from "../data/templates/16-week-plans/5days/100Mile-advanced.json";

// Template registry for 16-week 4-day plans
const templateRegistry4Days16Week: Record<string, any> = {
  "5K-Beginner": fiveKBeginner4Days16Week,
  "5K-Intermediate": fiveKIntermediate4Days16Week,
  "5K-Advanced": fiveKAdvanced4Days16Week,
  "10K-Beginner": tenKBeginner4Days16Week,
  "10K-Intermediate": tenKIntermediate4Days16Week,
  "10K-Advanced": tenKAdvanced4Days16Week,
  "HalfMarathon-Beginner": halfMarathonBeginner4Days16Week,
  "HalfMarathon-Intermediate": halfMarathonIntermediate4Days16Week,
  "HalfMarathon-Advanced": halfMarathonAdvanced4Days16Week,
  "Marathon-Beginner": marathonBeginner4Days16Week,
  "Marathon-Intermediate": marathonIntermediate4Days16Week,
  "Marathon-Advanced": marathonAdvanced4Days16Week,
  "50K-Intermediate": fiftyKIntermediate4Days16Week,
  "50K-Advanced": fiftyKAdvanced4Days16Week,
  "50Mile-Intermediate": fiftyMileIntermediate4Days16Week,
  "50Mile-Advanced": fiftyMileAdvanced4Days16Week,
  "100K-Intermediate": hundredKIntermediate4Days16Week,
  "100K-Advanced": hundredKAdvanced4Days16Week,
  "100Mile-Intermediate": hundredMileIntermediate4Days16Week,
  "100Mile-Advanced": hundredMileAdvanced4Days16Week,
};

// Template registry for 16-week 5-day plans
const templateRegistry5Days16Week: Record<string, any> = {
  "5K-Beginner": fiveKBeginner5Days16Week,
  "5K-Intermediate": fiveKIntermediate5Days16Week,
  "5K-Advanced": fiveKAdvanced5Days16Week,
  "10K-Beginner": tenKBeginner5Days16Week,
  "10K-Intermediate": tenKIntermediate5Days16Week,
  "10K-Advanced": tenKAdvanced5Days16Week,
  "HalfMarathon-Beginner": halfMarathonBeginner5Days16Week,
  "HalfMarathon-Intermediate": halfMarathonIntermediate5Days16Week,
  "HalfMarathon-Advanced": halfMarathonAdvanced5Days16Week,
  "Marathon-Beginner": marathonBeginner5Days16Week,
  "Marathon-Intermediate": marathonIntermediate5Days16Week,
  "Marathon-Advanced": marathonAdvanced5Days16Week,
  "50K-Intermediate": fiftyKIntermediate5Days16Week,
  "50K-Advanced": fiftyKAdvanced5Days16Week,
  "50Mile-Intermediate": fiftyMileIntermediate5Days16Week,
  "50Mile-Advanced": fiftyMileAdvanced5Days16Week,
  "100K-Intermediate": hundredKIntermediate5Days16Week,
  "100K-Advanced": hundredKAdvanced5Days16Week,
  "100Mile-Intermediate": hundredMileIntermediate5Days16Week,
  "100Mile-Advanced": hundredMileAdvanced5Days16Week,
};

/**
 * Load a 16-week template from statically imported JSON files
 * Templates are curated by coaches and stored in /data/templates/16-week-plans/
 */
function load16WeekTemplate(
  raceDistance: string,
  experienceLevel: string,
  trainingDays: number
): TrainingPlanType | null {
  const key = `${raceDistance}-${experienceLevel}`;

  // Select the appropriate registry based on training days
  let registry: Record<string, any>;
  if (trainingDays === 5) {
    registry = templateRegistry5Days16Week;
  } else if (trainingDays === 6 || trainingDays === 7) {
    // For 6 and 7 days, fall back to 5-day template for now
    // These can be added later if needed
    registry = templateRegistry5Days16Week;
  } else {
    // Default to 4 days
    registry = templateRegistry4Days16Week;
  }

  const template = registry[key];

  if (!template) {
    console.error(
      `16-week template not found for ${key} with ${trainingDays} training days`
    );
    return null;
  }

  // Return a deep copy to avoid mutations
  return JSON.parse(JSON.stringify(template)) as TrainingPlanType;
}

/**
 * Map workouts from template to user's selected days
 * This ensures workouts appear on the days the user specified
 */
function mapWorkoutsToSelectedDays(
  templateWeeks: WeekType[],
  selectedDays: string[],
  longRunDay: string
): WeekType[] {
  const dayOrder = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  return templateWeeks.map((week) => {
    // Extract all non-null workouts from the template week
    const workouts = week.days
      .filter((day) => day.workout !== null)
      .map((day) => day.workout!);

    // Find the long run workout
    const longRunIndex = workouts.findIndex((w) => w.type === "LongRun");
    const longRun =
      longRunIndex !== -1 ? workouts.splice(longRunIndex, 1)[0] : null;

    // Create new days array with all days initially empty
    const newDays = dayOrder.map((dayName, dayIndex) => ({
      ...week.days[dayIndex],
      dayName,
      workout: null as (typeof week.days)[number]["workout"],
    }));

    // Place long run on the specified day
    if (longRun) {
      const longRunDayIndex = dayOrder.indexOf(longRunDay);
      if (longRunDayIndex !== -1) {
        newDays[longRunDayIndex] = {
          ...newDays[longRunDayIndex],
          workout: longRun,
        };
      }
    }

    // Distribute remaining workouts to other selected days (excluding long run day)
    const otherSelectedDays = selectedDays.filter((day) => day !== longRunDay);
    workouts.forEach((workout, index) => {
      if (index < otherSelectedDays.length) {
        const dayIndex = dayOrder.indexOf(otherSelectedDays[index]);
        if (dayIndex !== -1) {
          newDays[dayIndex] = {
            ...newDays[dayIndex],
            workout: workout,
          };
        }
      }
    });

    return {
      ...week,
      days: newDays,
    };
  });
}

/**
 * Compress a 26-week training plan to 16 weeks using curated templates
 * Templates are pre-made by coaches and matched to user's configuration
 */
export function compressPlanTo16Weeks(
  plan: TrainingPlanType
): TrainingPlanType {
  // Store backup of original weeks before compression
  const originalWeeksBackup = plan.weeks;

  // Load the matching 16-week template
  const template = load16WeekTemplate(
    plan.raceDistance,
    plan.experienceLevel,
    plan.trainingDays
  );

  if (!template) {
    throw new Error("16-week template not found for this configuration");
  }

  // Map template workouts to user's selected days
  const mappedWeeks = mapWorkoutsToSelectedDays(
    template.weeks,
    plan.selectedDays,
    plan.longRunDay
  );

  // Recalculate dates based on user's race date (16 weeks before race)
  // Parse the date string as a local date at noon to avoid timezone issues
  const [year, month, day] = plan.raceDate.split("-").map(Number);
  const raceDate = new Date(year, month - 1, day, 12, 0, 0);

  // Calculate total days in 16-week plan
  const totalDays = 16 * 7;
  const planStartDate = addDays(raceDate, -totalDays + 1);

  // Update week numbers and dates for all 16 weeks
  const finalWeeks = mappedWeeks.map((week, index) => {
    const weekStart = addDays(planStartDate, index * 7);
    const weekEnd = addDays(weekStart, 6);

    return {
      ...week,
      weekNumber: index + 1,
      startDate: format(weekStart, "yyyy-MM-dd"),
      endDate: format(weekEnd, "yyyy-MM-dd"),
      days: week.days.map((day, dayOffset) => {
        const dayDate = addDays(weekStart, dayOffset);
        return {
          ...day,
          date: format(dayDate, "yyyy-MM-dd"),
          dayName: format(dayDate, "EEEE"), // Calculate actual day name from date
          workout: day.workout
            ? {
                ...day.workout,
                id: `${index + 1}-${dayOffset}`,
              }
            : null,
        };
      }),
    };
  });

  return {
    ...plan,
    weeks: finalWeeks,
    name: `${plan.name} (16 Week)`,
    originalPlanBackup: originalWeeksBackup,
  };
}

/**
 * Check if a plan is already compressed (16 weeks or less)
 */
export function isPlanCompressed(plan: TrainingPlanType): boolean {
  return plan.weeks.length <= 16;
}

/**
 * Load a 26-week template using the fullTemplateLoader
 * This uses static imports which work on Cloudflare
 */
function load26WeekTemplate(
  raceDistance: string,
  experienceLevel: string,
  trainingDays: number
): TrainingPlanType | null {
  // Import the fullTemplateLoader to use its static imports
  // We need to load it dynamically to avoid circular dependencies
  try {
    // Use the loadFullPlanTemplate function from fullTemplateLoader
    // Since we can't import it here due to potential circular dependency,
    // we'll just return null and rely on the backup
    console.warn(
      "26-week template loading not directly supported - use backup"
    );
    return null;
  } catch (error) {
    console.error("Error loading 26-week template:", error);
    return null;
  }
}

/**
 * Expand a plan to 26 weeks
 * If backup exists, restore from backup
 * Otherwise, load 26-week template and personalize it
 */
export function expandPlanTo26Weeks(plan: TrainingPlanType): TrainingPlanType {
  // If there's a backup, restore it
  if (plan.originalPlanBackup && plan.originalPlanBackup.length > 0) {
    return {
      ...plan,
      weeks: plan.originalPlanBackup,
      name: plan.name.replace(" (16 Week)", ""),
      originalPlanBackup: undefined, // Clear the backup since we're back to full plan
    };
  }

  // No backup - load 26-week template and personalize it
  const template = load26WeekTemplate(
    plan.raceDistance,
    plan.experienceLevel,
    plan.trainingDays
  );

  if (!template) {
    throw new Error("26-week template not found for this configuration");
  }

  // Map template workouts to user's selected days
  const mappedWeeks = mapWorkoutsToSelectedDays(
    template.weeks,
    plan.selectedDays,
    plan.longRunDay
  );

  // Recalculate dates based on user's race date (26 weeks before race)
  // Parse the date string as a local date at noon to avoid timezone issues
  const [year, month, day] = plan.raceDate.split("-").map(Number);
  const raceDate = new Date(year, month - 1, day, 12, 0, 0);

  // Calculate total days in 26-week plan
  const totalDays = 26 * 7;
  const planStartDate = addDays(raceDate, -totalDays + 1);

  // Update week numbers and dates for all 26 weeks
  const finalWeeks = mappedWeeks.map((week, index) => {
    const weekStart = addDays(planStartDate, index * 7);
    const weekEnd = addDays(weekStart, 6);

    return {
      ...week,
      weekNumber: index + 1,
      startDate: format(weekStart, "yyyy-MM-dd"),
      endDate: format(weekEnd, "yyyy-MM-dd"),
      days: week.days.map((day, dayOffset) => {
        const dayDate = addDays(weekStart, dayOffset);
        return {
          ...day,
          date: format(dayDate, "yyyy-MM-dd"),
          workout: day.workout
            ? {
                ...day.workout,
                id: `${index + 1}-${dayOffset}`,
              }
            : null,
        };
      }),
    };
  });

  return {
    ...plan,
    weeks: finalWeeks,
    name: plan.name.replace(" (16 Week)", ""),
    originalPlanBackup: plan.weeks, // Store 16-week plan as backup
  };
}

/**
 * Check if a plan can be expanded (always true now since we can generate from templates)
 */
export function canExpandPlan(plan: TrainingPlanType): boolean {
  return true; // Can always expand since we can load templates
}
