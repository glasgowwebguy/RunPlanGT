/**
 * Script to create 2 test coaches in Firestore
 * Run this in your browser console on a page that has Firebase initialized
 *
 * Instructions:
 * 1. Open your Firebase console
 * 2. Go to Firestore Database
 * 3. Create a new collection called 'coaches'
 * 4. Add two documents with the following data:
 */

export const TEST_COACHES = [
  {
    // Document ID: test_coach_1
    id: "test_coach_1",
    email: "sarah.macleod@example.com",
    name: "Sarah MacLeod",
    phone: "+44 7700 900123",
    location: "Edinburgh, Scotland",
    avatar: "SM",
    bio: "Former GB international and qualified UKA coach specializing in marathon and ultra preparation. I focus on building strong aerobic foundations while preventing injury through smart progression.",

    // Professional
    specialties: ["Marathon", "Ultra", "Trail Running"],
    credentials: ["UKA Level 3", "RRCA Certified", "Sports Science BSc"],
    experience: "15+ years coaching runners of all levels",
    responseTime: "Within 24 hours",
    price: 20,

    // Stats
    rating: 4.9,
    reviewCount: 127,

    // Status
    status: "active",

    // Subscription (8-month trial)
    subscriptionStatus: "trial",
    trialStartDate: new Date().toISOString(),
    trialEndDate: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(), // 240 days from now
    subscriptionExpiry: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(),

    // Stripe (test account - you'll need to create real ones)
    stripeAccountId: "acct_test_sarah",
    stripeAccountComplete: true,

    // Meta
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approvedAt: new Date().toISOString(),
    approvedBy: "admin",
  },
  {
    // Document ID: test_coach_2
    id: "test_coach_2",
    email: "duncan.mackenzie@example.com",
    name: "Duncan MacKenzie",
    phone: "+44 7700 900456",
    location: "Glasgow, Scotland",
    avatar: "DM",
    bio: "Speed specialist helping runners break personal bests from 5K to half marathon. My approach combines structured speed work with proper recovery to maximize performance gains.",

    // Professional
    specialties: ["5K", "10K", "Half Marathon"],
    credentials: ["UKA Level 2", "Running Fitness Leader"],
    experience: "10+ years coaching club and competitive runners",
    responseTime: "Within 48 hours",
    price: 18,

    // Stats
    rating: 4.8,
    reviewCount: 89,

    // Status
    status: "active",

    // Subscription (8-month trial)
    subscriptionStatus: "trial",
    trialStartDate: new Date().toISOString(),
    trialEndDate: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(),
    subscriptionExpiry: new Date(
      Date.now() + 240 * 24 * 60 * 60 * 1000
    ).toISOString(),

    // Stripe (test account)
    stripeAccountId: "acct_test_duncan",
    stripeAccountComplete: true,

    // Meta
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approvedAt: new Date().toISOString(),
    approvedBy: "admin",
  },
];

// To add these to Firestore, you can use Firebase console or this code:
/*
import { db } from '../react-app/config/firebase';
import { doc, setDoc } from 'firebase/firestore';

async function createTestCoaches() {
  for (const coach of TEST_COACHES) {
    const { id, ...coachData } = coach;
    await setDoc(doc(db, 'coaches', id), coachData);
    console.log(`Created coach: ${coach.name}`);
  }
  console.log('✅ Test coaches created successfully!');
}

createTestCoaches();
*/
