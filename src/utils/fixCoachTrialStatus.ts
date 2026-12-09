import { doc, updateDoc, getDoc } from "firebase/firestore";
// @ts-ignore
import { coachDb } from "../react-app/config/firebase-coach";

/**
 * Fix coach trial status - manually grant a free trial to an approved coach
 * Usage: Run this in browser console on the admin page or via Node
 */
export async function fixCoachTrialStatus(
  coachId: string,
  trialMonths: number = 8
) {
  try {
    console.log(`🔧 Fixing trial status for coach: ${coachId}`);

    // Get current coach data
    const coachRef = doc(coachDb, "coaches", coachId);
    const coachSnap = await getDoc(coachRef);

    if (!coachSnap.exists()) {
      console.error("❌ Coach not found");
      return false;
    }

    const coachData = coachSnap.data();
    console.log("📊 Current data:", {
      status: coachData.status,
      subscriptionStatus: coachData.subscriptionStatus,
      trialEndDate: coachData.trialEndDate,
    });

    // Set trial dates
    const now = new Date();
    const trialEnd = new Date(now);
    trialEnd.setMonth(trialEnd.getMonth() + trialMonths);

    // Update to trial status
    await updateDoc(coachRef, {
      status: "active",
      subscriptionStatus: "trial",
      trialStartDate: now.toISOString(),
      trialEndDate: trialEnd.toISOString(),
      subscriptionExpiry: trialEnd.toISOString(),
      hasPaidSubscription: false,
      approvedAt: now.toISOString(),
      approvedBy: "admin-manual-fix",
      updatedAt: now.toISOString(),
    });

    console.log("✅ Coach trial status updated successfully!");
    console.log(`📅 Trial ends: ${trialEnd.toLocaleDateString("en-GB")}`);
    console.log(`🎁 Trial duration: ${trialMonths} months`);

    return true;
  } catch (error) {
    console.error("❌ Error fixing coach trial status:", error);
    return false;
  }
}

// For browser console use
(window as any).fixCoachTrialStatus = fixCoachTrialStatus;
