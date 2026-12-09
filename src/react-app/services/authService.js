import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "firebase/auth";
import { coachAuth as auth } from "../config/firebase-coach";

export const authService = {
  signup: (email, password) =>
    createUserWithEmailAndPassword(auth, email, password),
  login: (email, password) => signInWithEmailAndPassword(auth, email, password),
  logout: () => signOut(auth),
  resetPassword: (email) => sendPasswordResetEmail(auth, email),
  getCurrentUser: () => auth.currentUser,
  onAuthChange: (callback) => onAuthStateChanged(auth, callback),
};
