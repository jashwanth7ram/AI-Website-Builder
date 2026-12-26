import { initializeApp } from "firebase/app";
import {getAuth, GoogleAuthProvider} from "firebase/auth"
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "aiwebsitebuilder-8990b.firebaseapp.com",
  projectId: "aiwebsitebuilder-8990b",
  storageBucket: "aiwebsitebuilder-8990b.firebasestorage.app",
  messagingSenderId: "275026809308",
  appId: "1:275026809308:web:f4ee47ff2654a4007bbf19",
  measurementId: "G-EHHEX8E5LC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app)
const provider = new GoogleAuthProvider()
export {auth,provider}