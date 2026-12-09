import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, updateDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function setupTestCoachAuth() {
  console.log("🔧 Setting up test coach authentication...\n");

  try {
    // Create Firebase Auth user for Sarah MacLeod
    const email = "sarah.macleod@example.com";
    const password = "password123";

    console.log(`📧 Creating auth user for: ${email}`);

    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    const uid = userCredential.user.uid;

    console.log(`✅ Auth user created with UID: ${uid}\n`);

    // Update Firestore document to link it to the auth user
    console.log("📝 Updating Firestore coach document...");

    const coachRef = doc(db, "coaches", "test_coach_1");
    await updateDoc(coachRef, {
      uid: uid,
    });

    console.log("✅ Coach document updated with Firebase UID\n");

    // Also need to rename the document ID to match the UID
    // This requires creating a new document and deleting the old one
    console.log("🔄 Renaming coach document ID to match UID...");

    // Get the old document data
    const { getDoc } = await import("firebase/firestore");
    const oldDocSnap = await getDoc(coachRef);

    if (oldDocSnap.exists()) {
      const oldData = oldDocSnap.data();

      // Create new document with UID as ID
      const newCoachRef = doc(db, "coaches", uid);
      const { setDoc } = await import("firebase/firestore");
      await setDoc(newCoachRef, {
        ...oldData,
        uid: uid,
      });

      console.log(`✅ New coach document created with ID: ${uid}\n`);

      // Delete old document
      const { deleteDoc } = await import("firebase/firestore");
      await deleteDoc(coachRef);

      console.log("✅ Old coach document deleted\n");
    }

    console.log("🎉 Test coach authentication setup complete!\n");
    console.log("📋 Login Credentials:");
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`\n🔗 Login at: http://localhost:5173/coach/login\n`);
  } catch (error: any) {
    if (error.code === "auth/email-already-in-use") {
      console.log("⚠️  Auth user already exists");
      console.log("\n📋 Login Credentials:");
      console.log(`   Email: sarah.macleod@example.com`);
      console.log(`   Password: password123`);
      console.log(`\n🔗 Login at: http://localhost:5173/coach/login\n`);
    } else {
      console.error("❌ Error:", error.message);
      throw error;
    }
  }
}

setupTestCoachAuth()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
