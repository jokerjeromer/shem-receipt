import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyApGkt5Tgd0xZNDxVRJyMlb42ZOSKLXNVc",
  authDomain: "receipt-generator-ca0c4.firebaseapp.com",
  projectId: "receipt-generator-ca0c4",
  storageBucket: "receipt-generator-ca0c4.appspot.com",
  messagingSenderId: "889326080488",
  appId: "1:889326080488:web:69a2d2ba2f2e45fe40945d",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
