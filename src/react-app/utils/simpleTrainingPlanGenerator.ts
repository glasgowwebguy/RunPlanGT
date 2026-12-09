import { addDays, format, startOfWeek, endOfWeek, parseISO } from "date-fns";
import { TrainingPlanType } from "@/shared/types";
import { loadFullPlanTemplate } from "./fullTemplateLoader";

interface PlanConfig {
  name: string;
  raceDate: string;
  raceDistance:
    | "5K"
    | "10K"
    | "HalfMarathon"
    | "Marathon"
    | "50K"
    | "50Mile"
    | "100K"
    | "100Mile";
  maxHeartRate: number;
  currentWeeklyMiles: number;
  targetWeeklyMiles: number;
  experienceLevel: "Beginner" | "Intermediate" | "Advanced";
  planDuration: 16 | 26;
  trainingDays: number;
  longRunDay:
    | "Monday"
    | "Tuesday"
    | "Wednesday"
    | "Thursday"
    | "Friday"
    | "Saturday"
    | "Sunday";
  selectedDays: (
    | "Monday"
    | "Tuesday"
    | "Wednesday"
    | "Thursday"
    | "Friday"
    | "Saturday"
    | "Sunday"
  )[];
}

/**
 * Simple training plan generator
 * Loads a pre-made template and personalizes it with user's data
 */
export function generateSimpleTrainingPlan(
  config: PlanConfig
): TrainingPlanType {
  // Load the appropriate template based on plan duration
  let template;

  if (config.planDuration === 16) {
    // Load 16-week template
    template = load16WeekTemplate(
      config.raceDistance,
      config.experienceLevel,
      config.trainingDays
    );
  } else {
    // Load 26-week template
    template = loadFullPlanTemplate(
      config.raceDistance,
      config.experienceLevel,
      config.trainingDays
    );
  }

  if (!template) {
    throw new Error(
      `No template found for ${config.raceDistance} ${config.experienceLevel} (${config.planDuration} weeks)`
    );
  }

  // Calculate race date alignment based on plan duration
  // Parse the date string as a local date at noon to avoid timezone issues
  const [year, month, day] = config.raceDate.split("-").map(Number);
  const raceDate = new Date(year, month - 1, day, 12, 0, 0);

  // Calculate total days in plan (weeks * 7 days)
  const totalDays = config.planDuration * 7;

  // Start the plan exactly N days before the race
  // This ensures the race falls on the exact date selected
  const planStartDate = addDays(raceDate, -totalDays + 1); // +1 because race day is included

  // Personalize the template with user's data
  const personalizedPlan: TrainingPlanType = {
    ...template,
    id: Date.now().toString(), // New unique ID
    name: config.name, // User's plan name
    raceDate: config.raceDate, // User's race date
    maxHeartRate: config.maxHeartRate, // User's max HR
    currentWeeklyMiles: config.currentWeeklyMiles, // Keep for reference
    targetWeeklyMiles: config.targetWeeklyMiles, // Keep for reference
    trainingDays: config.trainingDays, // User's selected training days
    longRunDay: config.longRunDay, // User's long run day
    selectedDays: config.selectedDays, // User's training days
    createdAt: new Date().toISOString(), // Current timestamp
    // Update all week dates to align with user's race date
    // And adapt workouts to user's selected training days if different from template
    weeks: template.weeks.map((week, index) => {
      // Calculate the start of this week (no forcing to Monday!)
      const weekStart = addDays(planStartDate, index * 7);
      const weekEnd = addDays(weekStart, 6); // Week is 7 days

      // Check if user's selected days match template
      const templateTrainingDays = template.selectedDays || [];
      const userTrainingDays = config.selectedDays;
      const daysMatch =
        templateTrainingDays.length === userTrainingDays.length &&
        templateTrainingDays.every((day) => userTrainingDays.includes(day));

      let adjustedDays = week.days.map((day, dayOffset) => {
        const dayDate = addDays(weekStart, dayOffset);
        return {
          ...day,
          date: format(dayDate, "yyyy-MM-dd"),
          dayName: format(dayDate, "EEEE"), // Calculate actual day name from date
        };
      });

      // If user selected different days than template, rearrange workouts
      if (!daysMatch) {
        adjustedDays = rearrangeWorkouts(
          week,
          weekStart,
          templateTrainingDays,
          config.selectedDays,
          config.longRunDay
        );
      }

      // Recalculate total weekly mileage (only count running workouts, not exercise minutes)
      const isMinutesBasedWorkout = (workout: any) => {
        // Check if it's a predefined exercise type
        if (
          [
            "CrossTraining",
            "Yoga",
            "StrengthAndConditioning",
            "Pilates",
          ].includes(workout.type)
        ) {
          return true;
        }
        // Check if it's a Custom workout with useMinutes enabled
        if (workout.type === "Custom" && workout.useMinutes) {
          return true;
        }
        return false;
      };

      const totalMiles = adjustedDays.reduce((total, day) => {
        if (day.workout) {
          // Only add distance if it's a running workout (not minutes-based)
          const distance1 = !isMinutesBasedWorkout(day.workout)
            ? day.workout.distance || 0
            : 0;
          const distance2 =
            day.workout.workout2 && !isMinutesBasedWorkout(day.workout.workout2)
              ? day.workout.workout2.distance || 0
              : 0;
          return total + distance1 + distance2;
        }
        return total;
      }, 0);

      // For the final week, ensure race day is on the correct date
      let finalDays = adjustedDays;
      if (index === template.weeks.length - 1) {
        // This is the final week - find which day matches the race date
        const raceDateString = format(raceDate, "yyyy-MM-dd");

        // Find if there's a race day workout in the template
        const raceWorkout = adjustedDays.find(
          (d) => d.workout?.description === "Race Day"
        )?.workout;

        if (raceWorkout) {
          // Remove race day from wherever it is
          finalDays = adjustedDays.map((day) => ({
            ...day,
            workout:
              day.workout?.description === "Race Day" ? null : day.workout,
          }));

          // Place race day on the day that matches the actual race date
          finalDays = finalDays.map((day) => ({
            ...day,
            workout: day.date === raceDateString ? raceWorkout : day.workout,
          }));
        }
      }

      return {
        ...week,
        startDate: format(weekStart, "yyyy-MM-dd"),
        endDate: format(weekEnd, "yyyy-MM-dd"),
        days: finalDays,
        totalMiles: Math.round(totalMiles),
        originalTotalMiles: Math.round(totalMiles), // ✨ Preserve original template mileage for adaptive adjustments
      };
    }),
  };

  return personalizedPlan;
}

/**
 * Rearrange workouts from template to match user's selected days
 * Keeps all workout properties intact, just moves them to different days
 */
function rearrangeWorkouts(
  week: any,
  weekStart: Date,
  _templateDays: string[],
  userSelectedDays: string[],
  userLongRunDay: string
): any[] {
  // Extract workouts from the template week
  const templateWorkouts = week.days
    .filter((day: any) => day.workout !== null)
    .map((day: any) => ({
      dayName: day.dayName,
      workout: day.workout,
    }));

  // Separate long run from other workouts
  const longRunWorkout = templateWorkouts.find(
    (w: any) => w.workout.type === "LongRun"
  );
  const otherWorkouts = templateWorkouts.filter(
    (w: any) => w.workout.type !== "LongRun"
  );

  // Create mapping of user days to workouts
  const workoutMapping: Record<string, any> = {};

  // Assign long run to user's long run day
  if (longRunWorkout) {
    workoutMapping[userLongRunDay] = longRunWorkout.workout;
  }

  // Assign other workouts to remaining user days (in order)
  const remainingUserDays = userSelectedDays.filter(
    (day) => day !== userLongRunDay
  );
  otherWorkouts.forEach((workout: any, index: number) => {
    if (index < remainingUserDays.length) {
      workoutMapping[remainingUserDays[index]] = workout.workout;
    }
  });

  // Build the week with all 7 days
  const newDays = [];
  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const dayDate = addDays(weekStart, dayOffset);
    const dayName = format(dayDate, "EEEE");
    const dateString = format(dayDate, "yyyy-MM-dd");

    const workout = workoutMapping[dayName] || null;

    newDays.push({
      date: dateString,
      dayName,
      workout: workout
        ? {
            ...workout,
            id: `${week.weekNumber}-${dayOffset}`,
          }
        : null,
    });
  }

  return newDays;
}

/**
 * Load a 16-week template
 */
function load16WeekTemplate(
  raceDistance: string,
  experienceLevel: string,
  trainingDays: number
): TrainingPlanType | null {
  try {
    const dayFolder = `${trainingDays}days`;
    const fileName = `${raceDistance}-${experienceLevel.toLowerCase()}.json`;

    // Dynamic import of the 16-week template
    const templatePath = `/src/react-app/data/templates/16-week-plans/${dayFolder}/${fileName}`;

    // Use synchronous XMLHttpRequest for template loading
    const xhr = new XMLHttpRequest();
    xhr.open("GET", templatePath, false); // false = synchronous
    xhr.send();

    if (xhr.status === 200) {
      return JSON.parse(xhr.responseText);
    }

    console.error(`16-week template not found: ${templatePath}`);
    return null;
  } catch (error) {
    console.error("Error loading 16-week template:", error);
    return null;
  }
}

/**
 * Redistribute workouts from template to user's selected days
 * Redistributes total weekly mileage proportionally across selected days
 */
function redistributeWorkouts(
  week: any,
  weekStart: Date,
  userSelectedDays: string[],
  userLongRunDay: string
): any[] {
  // Calculate total weekly mileage from template (excluding 0-distance workouts)
  const totalWeeklyMiles = week.days.reduce((sum: number, day: any) => {
    if (day.workout && (day.workout.distance || 0) > 0) {
      return sum + day.workout.distance;
    }
    return sum;
  }, 0);

  // Get workout types from template for reference
  const templateWorkouts = week.days
    .filter(
      (day: any) => day.workout !== null && (day.workout.distance || 0) > 0
    )
    .map((day: any) => day.workout);

  // Find workout types (long run, tempo, intervals, etc.)
  const longRun = templateWorkouts.find((w: any) => w.type === "LongRun");
  const tempoRun = templateWorkouts.find((w: any) => w.type === "TempoRun");
  const intervals = templateWorkouts.find((w: any) => w.type === "Intervals");
  const hillRepeats = templateWorkouts.find(
    (w: any) => w.type === "HillRepeats"
  );

  // Calculate how to distribute mileage
  const numSelectedDays = userSelectedDays.length;

  // Long run should be ~35-40% of weekly mileage
  const longRunMiles = Math.max(1, Math.round(totalWeeklyMiles * 0.38));
  const remainingMiles = Math.max(0, totalWeeklyMiles - longRunMiles);
  const otherDaysCount = numSelectedDays - 1; // Minus long run day

  // Distribute remaining miles across other days
  const milesPerOtherDay =
    otherDaysCount > 0
      ? Math.max(1, Math.round(remainingMiles / otherDaysCount))
      : 0;

  // Create 7 days for the new week
  const newDays = [];
  let dayIndex = 0;

  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const dayDate = addDays(weekStart, dayOffset);
    const dayName = format(dayDate, "EEEE");
    const dateString = format(dayDate, "yyyy-MM-dd");

    // Check if this day is in user's selected days
    if (userSelectedDays.includes(dayName as any)) {
      // Assign long run to user's long run day
      if (dayName === userLongRunDay) {
        newDays.push({
          date: dateString,
          dayName,
          workout: {
            id: `${week.weekNumber}-${dayOffset}`,
            type: "LongRun",
            customName: null,
            distance: longRunMiles,
            heartRateZone: longRun?.heartRateZone || "Zone2",
            description:
              longRun?.description || "Long run at easy pace - build endurance",
            isDoubleDay: false,
            workout2: null,
          },
        });
      }
      // Assign quality workouts (tempo, intervals, hills) to other days if they exist in template
      else if (dayIndex === 0 && (tempoRun || intervals)) {
        const qualityWorkout = tempoRun || intervals;
        newDays.push({
          date: dateString,
          dayName,
          workout: {
            id: `${week.weekNumber}-${dayOffset}`,
            type: qualityWorkout.type,
            customName: null,
            distance: milesPerOtherDay,
            heartRateZone: qualityWorkout.heartRateZone,
            description: qualityWorkout.description,
            isDoubleDay: false,
            workout2: null,
          },
        });
        dayIndex++;
      } else if (dayIndex === 1 && hillRepeats) {
        newDays.push({
          date: dateString,
          dayName,
          workout: {
            id: `${week.weekNumber}-${dayOffset}`,
            type: "HillRepeats",
            customName: null,
            distance: milesPerOtherDay,
            heartRateZone: hillRepeats.heartRateZone,
            description: hillRepeats.description,
            isDoubleDay: false,
            workout2: null,
          },
        });
        dayIndex++;
      }
      // Assign easy runs to remaining selected days
      else {
        newDays.push({
          date: dateString,
          dayName,
          workout: {
            id: `${week.weekNumber}-${dayOffset}`,
            type: "EasyRun",
            customName: null,
            distance: milesPerOtherDay,
            heartRateZone: week.phase?.includes("Recovery") ? "Zone1" : "Zone2",
            description: week.phase?.includes("Recovery")
              ? "Recovery run - very easy pace"
              : "Easy run - build your base gradually",
            isDoubleDay: false,
            workout2: null,
          },
        });
        dayIndex++;
      }
    } else {
      // Rest day
      newDays.push({
        date: dateString,
        dayName,
        workout: null,
      });
    }
  }

  return newDays;
}
