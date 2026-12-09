import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
} from "firebase/firestore";

// Use the Coach Dashboard Firebase project (<coach-project-id>)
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

console.log("🔑 Using Firebase Coach Dashboard config:");
console.log(`   Project: ${firebaseConfig.projectId}`);
console.log(`   Auth Domain: ${firebaseConfig.authDomain}\n`);

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function setupCoachAuth() {
  console.log("🔧 Setting up test coach authentication...\n");

  try {
    // Coach credentials
    const email = "sarah.macleod@example.com";
    const password = "password123";

    // Step 1: Create Firebase Auth user
    console.log(`📧 Creating Firebase Auth user: ${email}`);

    let uid: string;
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      uid = userCredential.user.uid;
      console.log(`✅ Auth user created with UID: ${uid}\n`);
    } catch (error: any) {
      if (error.code === "auth/email-already-in-use") {
        console.log("⚠️  Auth user already exists, fetching UID...");
        // Sign in to get the UID
        const { signInWithEmailAndPassword } = await import("firebase/auth");
        const userCred = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
        uid = userCred.user.uid;
        console.log(`✅ Found existing user with UID: ${uid}\n`);
      } else {
        throw error;
      }
    }

    // Step 2: Check if old test_coach_1 document exists and delete it
    console.log("🔍 Checking for old test coach document...");
    const oldCoachRef = doc(db, "coaches", "test_coach_1");
    const oldDocSnap = await getDoc(oldCoachRef);

    if (oldDocSnap.exists()) {
      console.log("🗑️  Deleting old test_coach_1 document...");
      await deleteDoc(oldCoachRef);
      console.log("✅ Old document deleted\n");
    }

    // Step 3: Create new coach document with UID as document ID
    console.log(`📝 Creating coach document with ID: ${uid}`);

    const trialEndDate = new Date();
    trialEndDate.setMonth(trialEndDate.getMonth() + 8); // 8 months from now

    const coachData = {
      email: email,
      name: "Sarah MacLeod",
      phone: "+44 7700 900123",
      location: "Edinburgh, Scotland",
      avatar: "SM",
      bio: "Former GB international and qualified UKA coach specializing in marathon and ultra preparation.",
      specialties: ["Marathon", "Ultra", "Trail Running"],
      credentials: ["UKA Level 3", "RRCA Certified", "Sports Science BSc"],
      experience: "15+ years coaching",
      responseTime: "Within 24 hours",
      price: 20,
      rating: 4.9,
      reviewCount: 127,
      status: "active",
      stripeAccountId: "acct_test_sarah",
      stripeAccountComplete: true,
      subscriptionStatus: "trial",
      trialStartDate: new Date().toISOString(),
      trialEndDate: trialEndDate.toISOString(),
      subscriptionExpiry: trialEndDate.toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      approvedAt: new Date().toISOString(),
      approvedBy: "admin",
    };

    const coachRef = doc(db, "coaches", uid);
    await setDoc(coachRef, coachData);

    console.log("✅ Coach document created successfully!\n");

    // Step 4: Also ensure test_coach_2 exists
    console.log("🔍 Checking for second test coach...");
    const coach2Ref = doc(db, "coaches", "test_coach_2");
    const coach2Snap = await getDoc(coach2Ref);

    if (!coach2Snap.exists()) {
      console.log("📝 Creating second test coach (Duncan MacKenzie)...");
      await setDoc(coach2Ref, {
        email: "duncan.mackenzie@example.com",
        name: "Duncan MacKenzie",
        phone: "+44 7700 900456",
        location: "Glasgow, Scotland",
        avatar: "DM",
        bio: "Speed specialist helping runners break personal bests from 5K to half marathon.",
        specialties: ["5K", "10K", "Half Marathon"],
        credentials: ["UKA Level 2", "Running Fitness Leader"],
        experience: "10+ years coaching",
        responseTime: "Within 48 hours",
        price: 18,
        rating: 4.8,
        reviewCount: 89,
        status: "active",
        stripeAccountId: "acct_test_duncan",
        stripeAccountComplete: true,
        subscriptionStatus: "trial",
        trialStartDate: new Date().toISOString(),
        trialEndDate: trialEndDate.toISOString(),
        subscriptionExpiry: trialEndDate.toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        approvedAt: new Date().toISOString(),
        approvedBy: "admin",
      });
      console.log("✅ Second test coach created\n");
    } else {
      console.log("✅ Second test coach already exists\n");
    }

    console.log("═══════════════════════════════════════════════");
    console.log("🎉 Test coach authentication setup complete!");
    console.log("═══════════════════════════════════════════════\n");
    console.log("📋 Login Credentials:");
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   UID: ${uid}`);
    console.log(`\n🔗 Login URL: http://localhost:5173/coach/login`);
    console.log(`\n✅ You can now login to the coach dashboard!\n`);
  } catch (error: any) {
    console.error("❌ Error:", error.message);
    throw error;
  }
}

setupCoachAuth()
  .then(() => {
    console.log("✨ Setup completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Setup failed:", error);
    process.exit(1);
  });
