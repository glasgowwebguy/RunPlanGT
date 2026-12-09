/**
 * Script to seed test coaches into Firestore
 * Run this with: npm run seed-coaches
 */

import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc } from "firebase/firestore";

// 👉 Coach dashboard Firebase project - set these in your shell or .env.local
//    before running this script (see .env.example).
const firebaseConfig = {
  apiKey: process.env.VITE_COACH_FIREBASE_API_KEY,
  authDomain: process.env.VITE_COACH_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_COACH_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_COACH_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_COACH_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_COACH_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const TEST_COACHES = [
  {
    id: "test_coach_1",
    email: "sarah.macleod@example.com",
    name: "Sarah MacLeod",
    phone: "+44 7700 900123",
    location: "Edinburgh, Scotland",
    avatar: "SM",
    bio: "Former GB international and qualified UKA coach specializing in marathon and ultra preparation. I focus on building strong aerobic foundations while preventing injury through smart progression.",
    specialties: ["Marathon", "Ultra", "Trail Running"],
    credentials: ["UKA Level 3", "RRCA Certified", "Sports Science BSc"],
    experience: "15+ years coaching runners of all levels",
    responseTime: "Within 24 hours",
    price: 20,
    rating: 4.9,
    reviewCount: 127,
    status: "active",
    subscriptionStatus: "trial",
    trialStartDate: new Date().toISOString(),
    trialEndDate: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(),
    subscriptionExpiry: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(),
    stripeAccountId: "acct_test_sarah",
    stripeAccountComplete: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approvedAt: new Date().toISOString(),
    approvedBy: "admin",
  },
  {
    id: "test_coach_2",
    email: "duncan.mackenzie@example.com",
    name: "Duncan MacKenzie",
    phone: "+44 7700 900456",
    location: "Glasgow, Scotland",
    avatar: "DM",
    bio: "Speed specialist helping runners break personal bests from 5K to half marathon. My approach combines structured speed work with proper recovery to maximize performance gains.",
    specialties: ["5K", "10K", "Half Marathon"],
    credentials: ["UKA Level 2", "Running Fitness Leader"],
    experience: "10+ years coaching club and competitive runners",
    responseTime: "Within 48 hours",
    price: 18,
    rating: 4.8,
    reviewCount: 89,
    status: "active",
    subscriptionStatus: "trial",
    trialStartDate: new Date().toISOString(),
    trialEndDate: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(),
    subscriptionExpiry: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(),
    stripeAccountId: "acct_test_duncan",
    stripeAccountComplete: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approvedAt: new Date().toISOString(),
    approvedBy: "admin",
  },
];

async function seedCoaches() {
  console.log("🌱 Seeding test coaches to Firestore...\n");

  for (const coach of TEST_COACHES) {
    const { id, ...coachData } = coach;

    try {
      await setDoc(doc(db, "coaches", id), coachData);
      console.log(`✅ Created coach: ${coach.name} (${id})`);
    } catch (error) {
      console.error(`❌ Failed to create ${coach.name}:`, error);
    }
  }

  console.log("\n🎉 Test coaches seeded successfully!");
  console.log("\nYou can now:");
  console.log("1. Start the worker: cd workers && wrangler dev");
  console.log("2. Start the frontend: npm run dev");
  console.log(
    '3. Test the "Get Coach Review" button on the Training Plan page\n'
  );

  process.exit(0);
}

seedCoaches().catch((error) => {
  console.error("❌ Seeding failed:", error);
  process.exit(1);
});
