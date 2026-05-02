import { initializeApp } from "firebase/app";
import { getFirestore, doc, onSnapshot, setDoc, getDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAIW0VOLVWYsHxxTDTCrRAnr4iT8kaAgKE",
  authDomain: "hirwax0729701615.firebaseapp.com",
  projectId: "hirwax0729701615",
  storageBucket: "hirwax0729701615.firebasestorage.app",
  messagingSenderId: "140553102292",
  appId: "1:140553102292:web:aebb2bc7f4bdd723606c41",
};

export const app = initializeApp(firebaseConfig);
export const firestore = getFirestore(app);

export const SHARED_DOC = { collection: "app2030", doc: "global" };

export { doc, onSnapshot, setDoc, getDoc };
