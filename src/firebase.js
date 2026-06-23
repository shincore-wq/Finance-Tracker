import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDqX4WQ73-zN3vGZZFjtgEBf4dLvU9R618",
  authDomain: "student-finance-tracker-db0ef.firebaseapp.com",
  projectId: "student-finance-tracker-db0ef",
  storageBucket: "student-finance-tracker-db0ef.firebasestorage.app",
  messagingSenderId: "15015453036",
  appId: "1:15015453036:web:7ed070453b3d038e00d349",
  measurementId: "G-KLJ5GGHV0W"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);