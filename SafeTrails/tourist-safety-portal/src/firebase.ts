// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore, collection, addDoc } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { Landmark } from "./types";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDzzh2x2GRMDl9s8Ee-28eXVl-FUBgKdA0",
  authDomain: "tourist-safety-system-86cf3.firebaseapp.com",
  projectId: "tourist-safety-system-86cf3",
  storageBucket: "tourist-safety-system-86cf3.appspot.com",
  messagingSenderId: "622335618690",
  appId: "1:622335618690:web:2ea6f310b44380f5784e9b",
  measurementId: "G-Z7YWGCQDV0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const auth = getAuth(app);

// Sample Data for Landmarks
const landmarks: Omit<Landmark, 'id'>[] = [
    {
        name: "Fortサンプル",
        type: "Military",
        area: [
            { lat: 51.52, lng: -0.1 },
            { lat: 51.52, lng: -0.08 },
            { lat: 51.53, lng: -0.08 },
            { lat: 51.53, lng: -0.1 },
        ],
    },
    {
        name: "Restricted Zone Alpha",
        type: "Restricted",
        area: [
            { lat: 51.49, lng: -0.12 },
            { lat: 51.49, lng: -0.1 },
            { lat: 51.5, lng: -0.1 },
            { lat: 51.5, lng: -0.12 },
        ],
    },
];

// Function to add sample landmarks to Firestore
const addSampleLandmarks = async () => {
    try {
        for (const landmark of landmarks) {
            await addDoc(collection(db, "landmarks"), landmark);
        }
        console.log("Sample landmarks added successfully!");
    } catch (error) {
        console.error("Error adding sample landmarks: ", error);
    }
};

// You might want to call this function once, for example, during app initialization
// addSampleLandmarks();

export { app, analytics, db, auth, firebaseConfig };
