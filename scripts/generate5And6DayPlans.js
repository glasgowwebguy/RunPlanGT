import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read all 4-day templates
const fourDaysDir = path.join(
  __dirname,
  "../src/react-app/data/templates/4days"
);
const fiveDaysDir = path.join(
  __dirname,
  "../src/react-app/data/templates/5days"
);
const sixDaysDir = path.join(
  __dirname,
  "../src/react-app/data/templates/6days"
);
const sevenDaysDir = path.join(
  __dirname,
  "../src/react-app/data/templates/7days"
);

const files = fs.readdirSync(fourDaysDir).filter((f) => f.endsWith(".json"));

files.forEach((filename) => {
  const fourDayPlan = JSON.parse(
    fs.readFileSync(path.join(fourDaysDir, filename), "utf8")
  );

  // Generate 5-day plan
  const fiveDayPlan = generateFiveDayPlan(fourDayPlan);
  fs.writeFileSync(
    path.join(fiveDaysDir, filename),
    JSON.stringify(fiveDayPlan, null, 2)
  );

  // Generate 6-day plan
  const sixDayPlan = generateSixDayPlan(fourDayPlan);
  fs.writeFileSync(
    path.join(sixDaysDir, filename),
    JSON.stringify(sixDayPlan, null, 2)
  );

  // Generate 7-day plan
  const sevenDayPlan = generateSevenDayPlan(fourDayPlan);
  fs.writeFileSync(
    path.join(sevenDaysDir, filename),
    JSON.stringify(sevenDayPlan, null, 2)
  );
});

console.log(
  `Generated ${files.length} templates for 5-day, 6-day, and 7-day plans`
);

function generateFiveDayPlan(fourDayPlan) {
  const fiveDayPlan = JSON.parse(JSON.stringify(fourDayPlan)); // Deep clone

  // Update metadata
  fiveDayPlan.trainingDays = 5;
  fiveDayPlan.selectedDays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Saturday",
    "Sunday",
  ];

  // Update each week
  fiveDayPlan.weeks = fiveDayPlan.weeks.map((week) => {
    const newWeek = { ...week };

    // Calculate additional mileage for the 5th day
    // We'll add about 15-20% of total weekly mileage to Monday
    const totalMiles = week.totalMiles || 0;
    const mondayMiles = Math.max(3, Math.round(totalMiles * 0.18));

    newWeek.days = week.days.map((day, index) => {
      // Monday (index 0) - Add Easy Run
      if (index === 0 && day.dayName === "Monday") {
        return {
          ...day,
          workout: {
            id: `${week.weekNumber}-0`,
            type: "EasyRun",
            customName: null,
            distance: mondayMiles,
            heartRateZone: week.phase?.includes("Recovery") ? "Zone1" : "Zone2",
            description: week.phase?.includes("Recovery")
              ? "Recovery run - very easy pace"
              : "Easy aerobic run",
            isDoubleDay: false,
            workout2: null,
          },
        };
      }
      return day;
    });

    // Recalculate total miles
    newWeek.totalMiles = newWeek.days.reduce((total, day) => {
      if (day.workout) {
        return total + (day.workout.distance || 0);
      }
      return total;
    }, 0);

    return newWeek;
  });

  return fiveDayPlan;
}

function generateSixDayPlan(fourDayPlan) {
  const sixDayPlan = JSON.parse(JSON.stringify(fourDayPlan)); // Deep clone

  // Update metadata
  sixDayPlan.trainingDays = 6;
  sixDayPlan.selectedDays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Saturday",
    "Sunday",
  ];

  // Update each week
  sixDayPlan.weeks = sixDayPlan.weeks.map((week) => {
    const newWeek = { ...week };

    // Calculate additional mileage for the 5th and 6th days
    // We'll add about 30-35% of total weekly mileage split between Monday and Thursday
    const totalMiles = week.totalMiles || 0;
    const mondayMiles = Math.max(3, Math.round(totalMiles * 0.18));
    const thursdayMiles = Math.max(3, Math.round(totalMiles * 0.17));

    newWeek.days = week.days.map((day, index) => {
      // Monday (index 0) - Add Easy Run
      if (index === 0 && day.dayName === "Monday") {
        return {
          ...day,
          workout: {
            id: `${week.weekNumber}-0`,
            type: "EasyRun",
            customName: null,
            distance: mondayMiles,
            heartRateZone: week.phase?.includes("Recovery") ? "Zone1" : "Zone2",
            description: week.phase?.includes("Recovery")
              ? "Recovery run - very easy pace"
              : "Easy aerobic run",
            isDoubleDay: false,
            workout2: null,
          },
        };
      }

      // Thursday (index 3) - Add Easy Run
      if (index === 3 && day.dayName === "Thursday") {
        return {
          ...day,
          workout: {
            id: `${week.weekNumber}-3`,
            type: "EasyRun",
            customName: null,
            distance: thursdayMiles,
            heartRateZone: week.phase?.includes("Recovery") ? "Zone1" : "Zone2",
            description: week.phase?.includes("Recovery")
              ? "Recovery run - very easy pace"
              : "Easy aerobic run",
            isDoubleDay: false,
            workout2: null,
          },
        };
      }

      return day;
    });

    // Recalculate total miles
    newWeek.totalMiles = newWeek.days.reduce((total, day) => {
      if (day.workout) {
        return total + (day.workout.distance || 0);
      }
      return total;
    }, 0);

    return newWeek;
  });

  return sixDayPlan;
}

function generateSevenDayPlan(fourDayPlan) {
  const sevenDayPlan = JSON.parse(JSON.stringify(fourDayPlan)); // Deep clone

  // Update metadata
  sevenDayPlan.trainingDays = 7;
  sevenDayPlan.selectedDays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  // Update each week
  sevenDayPlan.weeks = sevenDayPlan.weeks.map((week) => {
    const newWeek = { ...week };

    // Calculate additional mileage for 7-day schedule
    // We'll add about 45-50% of total weekly mileage split between Monday, Thursday, and Friday
    const totalMiles = week.totalMiles || 0;
    const mondayMiles = Math.max(3, Math.round(totalMiles * 0.16));
    const thursdayMiles = Math.max(3, Math.round(totalMiles * 0.16));
    const fridayMiles = Math.max(3, Math.round(totalMiles * 0.15));

    newWeek.days = week.days.map((day, index) => {
      // Monday (index 0) - Add Easy Run
      if (index === 0 && day.dayName === "Monday") {
        return {
          ...day,
          workout: {
            id: `${week.weekNumber}-0`,
            type: "EasyRun",
            customName: null,
            distance: mondayMiles,
            heartRateZone: week.phase?.includes("Recovery") ? "Zone1" : "Zone2",
            description: week.phase?.includes("Recovery")
              ? "Recovery run - very easy pace"
              : "Easy aerobic run",
            isDoubleDay: false,
            workout2: null,
          },
        };
      }

      // Thursday (index 3) - Add Easy Run
      if (index === 3 && day.dayName === "Thursday") {
        return {
          ...day,
          workout: {
            id: `${week.weekNumber}-3`,
            type: "EasyRun",
            customName: null,
            distance: thursdayMiles,
            heartRateZone: week.phase?.includes("Recovery") ? "Zone1" : "Zone2",
            description: week.phase?.includes("Recovery")
              ? "Recovery run - very easy pace"
              : "Easy aerobic run",
            isDoubleDay: false,
            workout2: null,
          },
        };
      }

      // Friday (index 4) - Add Easy Run
      if (index === 4 && day.dayName === "Friday") {
        return {
          ...day,
          workout: {
            id: `${week.weekNumber}-4`,
            type: "EasyRun",
            customName: null,
            distance: fridayMiles,
            heartRateZone: week.phase?.includes("Recovery") ? "Zone1" : "Zone2",
            description: week.phase?.includes("Recovery")
              ? "Recovery run - very easy pace"
              : "Easy aerobic run",
            isDoubleDay: false,
            workout2: null,
          },
        };
      }

      return day;
    });

    // Recalculate total miles
    newWeek.totalMiles = newWeek.days.reduce((total, day) => {
      if (day.workout) {
        return total + (day.workout.distance || 0);
      }
      return total;
    }, 0);

    return newWeek;
  });

  return sevenDayPlan;
}
