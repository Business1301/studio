
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  "projectId": "studio-2983602854-5dec5",
  "appId": "1:351831984019:web:1961bf4d6c7903000f0a66",
  "apiKey": "AIzaSyD7mee4mRR8tk_yesd_ddLMLOQ9nygQbaM",
  "authDomain": "studio-2983602854-5dec5.firebaseapp.com",
};

// Initialize Firebase
const firebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const firestore = getFirestore(firebaseApp);
const auth = getAuth(firebaseApp);


export { firebaseApp, firestore, auth };
