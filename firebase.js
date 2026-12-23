import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC6j_KB2rydHo48xPjWe5t4pvAW3oWYcHs",
  authDomain: "arma-anomalie.firebaseapp.com",
  projectId: "arma-anomalie",
  storageBucket: "arma-anomalie.firebasestorage.app",
  messagingSenderId: "18744848771",
  appId: "1:18744848771:web:e6e0914918d094701386b6",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);
