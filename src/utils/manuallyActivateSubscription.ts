/**
 * Manual Subscription Activation Script
 *
 * Use this to manually activate a coach's subscription after successful Stripe payment
 * when the webhook fails to update Firestore.
 *
 * Run with: npx tsx src/utils/manuallyActivateSubscription.ts
 */

import { initializeApp } from "firebase/app";
import { getFirestore, doc, updateDoc, getDoc } from "firebase/firestore";

// Firebase config for coaches database (same as seedCoaches.ts)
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

// Initialize Firebase
const app = initializeApp(firebaseConfig, "coach-activation-script");
const db = getFirestore(app);

async function activateCoachSubscription(
  coachId: string,
  paymentIntentId: string
) {
  try {
    console.log("🔐 Manually activating subscription for coach:", coachId);

    // Get current coach data
    const coachRef = doc(db, "coaches", coachId);
    const coachSnap = await getDoc(coachRef);

    if (!coachSnap.exists()) {
      console.error("❌ Coach not found:", coachId);
      return;
    }

    const coachData = coachSnap.data();
    console.log("👤 Coach:", coachData.name, coachData.email);
    console.log("📊 Current status:", coachData.subscriptionStatus);
    console.log("💳 Has paid:", coachData.hasPaidSubscription);

    // Calculate subscription dates
    const now = new Date();
    const subscriptionEnd = new Date(now);
    subscriptionEnd.setFullYear(subscriptionEnd.getFullYear() + 1);

    // Update Firestore with subscription details
    await updateDoc(coachRef, {
      hasPaidSubscription: true,
      subscriptionStatus: "active",
      subscriptionMode: "paid",
      requiresPayment: false,
      subscriptionStartDate: now.toISOString(),
      subscriptionEndDate: subscriptionEnd.toISOString(),
      subscriptionExpiry: subscriptionEnd.toISOString(),
      stripePaymentId: paymentIntentId,
      stripeSubscriptionId: paymentIntentId, // Admin panel checks this field
      lastPaymentAmount: 10000, // £100 in pence
      updatedAt: now.toISOString(),
    });

    console.log("✅ Subscription activated successfully!");
    console.log(
      "📅 Subscription expires:",
      subscriptionEnd.toLocaleDateString("en-GB")
    );
    console.log("💰 Payment ID:", paymentIntentId);
    console.log("\n🎉 Coach can now be approved by admin!");
  } catch (error) {
    console.error("❌ Error activating subscription:", error);
    throw error;
  }
}

// USAGE: Update these values with the actual coach ID and payment intent ID
const COACH_ID = "ge2mZEGpnGMRiquGPrWp740A3xk1"; // Glas Guy - Correct ID from Firebase Console
const PAYMENT_INTENT_ID = "pi_3SJUcPB8trq7dJqK08jA4TQs"; // From Stripe

// Run the script
activateCoachSubscription(COACH_ID, PAYMENT_INTENT_ID)
  .then(() => {
    console.log("\n✅ Script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });
