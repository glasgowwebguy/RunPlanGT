import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Firebase config for Coach Dashboard & Admin (the coach dashboard Firebase project)
// 👉 Values come from .env.local - see .env.example.
const firebaseCoachConfig = {
  apiKey: import.meta.env.VITE_COACH_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_COACH_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_COACH_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_COACH_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_COACH_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_COACH_FIREBASE_APP_ID,
};

// Initialize Firebase for Coach Dashboard
const coachApp = initializeApp(firebaseCoachConfig, "coach-dashboard");

// Initialize Firestore and Auth for coaches
export const coachDb = getFirestore(coachApp);
export const coachAuth = getAuth(coachApp);
