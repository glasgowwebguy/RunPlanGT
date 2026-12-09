/**
 * Generate 16-week training plan templates from existing 26-week templates
 * This creates curated 16-week versions that coaches can edit
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Race distances and experience levels to generate
const raceDistances = [
  "5K",
  "10K",
  "HalfMarathon",
  "Marathon",
  "50K",
  "50Mile",
  "100K",
  "100Mile",
];
const experienceLevels = ["beginner", "intermediate", "advanced"];
const trainingDays = ["4days", "5days", "6days", "7days"];

/**
 * Intelligently compress a 26-week plan to 16 weeks
 * Strategy: Keep last 3 weeks (taper + race), intelligently select from remaining 23
 */
function compress26WeeksTo16(plan) {
  const weeks = plan.weeks;

  // Always keep the last 3 weeks (taper and race week)
  const lastThreeWeeks = weeks.slice(-3);

  // Get the remaining 23 weeks
  const remainingWeeks = weeks.slice(0, -3);

  // Select 13 weeks from the remaining 23
  // Strategy: Take every ~1.77th week to get good distribution
  const selectedWeeks = [];
  const step = remainingWeeks.length / 13;

  for (let i = 0; i < 13; i++) {
    const index = Math.round(i * step);
    if (index < remainingWeeks.length) {
      selectedWeeks.push(remainingWeeks[index]);
    }
  }

  // Combine selected weeks with last 3 weeks
  const final16Weeks = [...selectedWeeks.slice(0, 13), ...lastThreeWeeks];

  // Renumber weeks and update dates
  const compressedWeeks = final16Weeks.map((week, index) => {
    return {
      ...week,
      weekNumber: index + 1,
      days: week.days.map((day, dayIndex) => ({
        ...day,
        workout: day.workout
          ? {
              ...day.workout,
              id: `${index + 1}-${dayIndex}`,
            }
          : null,
      })),
    };
  });

  return {
    ...plan,
    name: `${plan.name.replace(" Template", "")} 16-Week Template`,
    weeks: compressedWeeks,
  };
}

/**
 * Generate 16-week plans for all configurations
 */
function generateAll16WeekPlans() {
  let generated = 0;
  let skipped = 0;

  trainingDays.forEach((dayConfig) => {
    const sourcePath = path.join(
      __dirname,
      "..",
      "src",
      "react-app",
      "data",
      "templates",
      dayConfig
    );
    const targetPath = path.join(
      __dirname,
      "..",
      "src",
      "react-app",
      "data",
      "templates",
      "16-week-plans",
      dayConfig
    );

    // Ensure target directory exists
    if (!fs.existsSync(targetPath)) {
      fs.mkdirSync(targetPath, { recursive: true });
    }

    // Process each race distance and experience level
    raceDistances.forEach((distance) => {
      experienceLevels.forEach((level) => {
        const sourceFile = `${distance}-${level}.json`;
        const sourceFilePath = path.join(sourcePath, sourceFile);

        // Skip if source doesn't exist
        if (!fs.existsSync(sourceFilePath)) {
          skipped++;
          return;
        }

        try {
          // Read the 26-week template
          const template26Week = JSON.parse(
            fs.readFileSync(sourceFilePath, "utf8")
          );

          // Compress to 16 weeks
          const template16Week = compress26WeeksTo16(template26Week);

          // Write to target location
          const targetFile = path.join(targetPath, sourceFile);
          fs.writeFileSync(
            targetFile,
            JSON.stringify(template16Week, null, 2),
            "utf8"
          );

          generated++;
          console.log(`✓ Generated: ${dayConfig}/${sourceFile}`);
        } catch (error) {
          console.error(
            `✗ Error processing ${dayConfig}/${sourceFile}:`,
            error.message
          );
        }
      });
    });
  });

  console.log(`\n✅ Generation complete!`);
  console.log(`   Generated: ${generated} files`);
  console.log(`   Skipped: ${skipped} files (source not found)`);
}

// Run the generation
console.log("🚀 Generating 16-week training plan templates...\n");
generateAll16WeekPlans();
