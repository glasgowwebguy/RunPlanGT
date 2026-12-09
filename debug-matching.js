// Debug script to check date matching for Nov 4 activity
import { startOfDay, parseISO, differenceInDays } from 'date-fns';

// Example data from screenshot
const tuesdayWorkout = {
  date: '2024-11-04', // Tuesday Nov 4
  type: 'EasyRun',
  distance: 5.5
};

// Possible Strava activity date formats
const possibleActivityDates = [
  '2024-11-04T07:00:00Z',      // UTC morning
  '2024-11-04T12:00:00Z',      // UTC midday
  '2024-11-04T00:00:00-05:00', // US Eastern
  '2024-11-04T00:00:00-08:00', // US Pacific
  '2024-11-04T10:00:00+00:00', // UK morning
];

console.log('=== Date Matching Debug ===\n');
console.log(`Workout Date: ${tuesdayWorkout.date}`);
console.log(`Workout startOfDay: ${startOfDay(parseISO(tuesdayWorkout.date)).toISOString()}\n`);

possibleActivityDates.forEach((activityDate, i) => {
  const workoutDate = startOfDay(parseISO(tuesdayWorkout.date));
  const stravaDate = startOfDay(parseISO(activityDate));
  const daysDiff = Math.abs(differenceInDays(stravaDate, workoutDate));

  console.log(`Test ${i + 1}: ${activityDate}`);
  console.log(`  Activity startOfDay: ${stravaDate.toISOString()}`);
  console.log(`  Days difference: ${daysDiff}`);
  console.log(`  Would match: ${daysDiff === 0 ? '✅ YES' : '❌ NO'}\n`);
});

// Check today's date
const today = new Date();
console.log(`\nCurrent Date (local): ${today.toLocaleString()}`);
console.log(`Current Date (ISO): ${today.toISOString()}`);
console.log(`Current Date (startOfDay): ${startOfDay(today).toISOString()}`);
