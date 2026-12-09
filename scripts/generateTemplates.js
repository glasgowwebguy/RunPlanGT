/**
 * Template Generator Script
 * Generates all training plan templates using the current generator
 */

import { generateTrainingPlan } from "../src/react-app/utils/trainingPlanGenerator.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define all template configurations
const templates = [
  // 10K
  {
    raceDistance: "10K",
    experienceLevel: "Beginner",
    currentWeeklyMiles: 10,
    targetWeeklyMiles: 20,
  },
  {
    raceDistance: "10K",
    experienceLevel: "Intermediate",
    currentWeeklyMiles: 15,
    targetWeeklyMiles: 30,
  },
  {
    raceDistance: "10K",
    experienceLevel: "Advanced",
    currentWeeklyMiles: 22,
    targetWeeklyMiles: 40,
  },
  // Half Marathon
  {
    raceDistance: "HalfMarathon",
    experienceLevel: "Beginner",
    currentWeeklyMiles: 10,
    targetWeeklyMiles: 25,
  },
  {
    raceDistance: "HalfMarathon",
    experienceLevel: "Intermediate",
    currentWeeklyMiles: 20,
    targetWeeklyMiles: 45,
  },
  {
    raceDistance: "HalfMarathon",
    experienceLevel: "Advanced",
    currentWeeklyMiles: 35,
    targetWeeklyMiles: 55,
  },
  // Marathon
  {
    raceDistance: "Marathon",
    experienceLevel: "Beginner",
    currentWeeklyMiles: 15,
    targetWeeklyMiles: 35,
  },
  {
    raceDistance: "Marathon",
    experienceLevel: "Intermediate",
    currentWeeklyMiles: 25,
    targetWeeklyMiles: 55,
  },
  {
    raceDistance: "Marathon",
    experienceLevel: "Advanced",
    currentWeeklyMiles: 45,
    targetWeeklyMiles: 65,
  },
  // 50K
  {
    raceDistance: "50K",
    experienceLevel: "Intermediate",
    currentWeeklyMiles: 30,
    targetWeeklyMiles: 60,
  },
  {
    raceDistance: "50K",
    experienceLevel: "Advanced",
    currentWeeklyMiles: 50,
    targetWeeklyMiles: 70,
  },
  // 50 Mile
  {
    raceDistance: "50Mile",
    experienceLevel: "Intermediate",
    currentWeeklyMiles: 30,
    targetWeeklyMiles: 65,
  },
  {
    raceDistance: "50Mile",
    experienceLevel: "Advanced",
    currentWeeklyMiles: 55,
    targetWeeklyMiles: 80,
  },
  // 100K
  {
    raceDistance: "100K",
    experienceLevel: "Intermediate",
    currentWeeklyMiles: 30,
    targetWeeklyMiles: 75,
  },
  {
    raceDistance: "100K",
    experienceLevel: "Advanced",
    currentWeeklyMiles: 65,
    targetWeeklyMiles: 90,
  },
  // 100 Mile
  {
    raceDistance: "100Mile",
    experienceLevel: "Intermediate",
    currentWeeklyMiles: 30,
    targetWeeklyMiles: 80,
  },
  {
    raceDistance: "100Mile",
    experienceLevel: "Advanced",
    currentWeeklyMiles: 70,
    targetWeeklyMiles: 100,
  },
];

// Generate each template
console.log("🏃 Starting template generation...\n");

const outputDir = path.join(__dirname, "../src/react-app/data/templates/full");

// Ensure output directory exists
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

let successCount = 0;
let errorCount = 0;

for (const config of templates) {
  const filename = `${
    config.raceDistance
  }-${config.experienceLevel.toLowerCase()}.json`;
  const filepath = path.join(outputDir, filename);

  try {
    // Generate the plan
    const plan = generateTrainingPlan({
      name: `${config.raceDistance} ${config.experienceLevel} Template`,
      raceDate: "2026-09-01", // Default race date (will be replaced by user)
      raceDistance: config.raceDistance,
      maxHeartRate: 185, // Default max HR (will be replaced by user)
      currentWeeklyMiles: config.currentWeeklyMiles,
      targetWeeklyMiles: config.targetWeeklyMiles,
      experienceLevel: config.experienceLevel,
      trainingDays: 4, // Default 4 days (template includes all 7)
      longRunDay: "Sunday", // Default long run day
      selectedDays: ["Tuesday", "Wednesday", "Saturday", "Sunday"], // Default training days
    });

    // Write to file
    fs.writeFileSync(filepath, JSON.stringify(plan, null, 2));

    console.log(
      `✅ Generated: ${filename} (${plan.weeks.length} weeks, Target: ${config.targetWeeklyMiles} mi/week)`
    );
    successCount++;
  } catch (error) {
    console.error(`❌ Error generating ${filename}:`, error.message);
    errorCount++;
  }
}

console.log(`\n✨ Template generation complete!`);
console.log(`   Success: ${successCount}`);
console.log(`   Errors: ${errorCount}`);
console.log(`\n📁 Templates saved to: ${outputDir}`);
