import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
  : undefined;

// In a local environment, the SDK may be initialized multiple times,
// so we check if it already exists.
const adminApp = !getApps().length
  ? initializeApp(
      serviceAccount
        ? {
            credential: cert(serviceAccount),
            projectId: 'studio-2983602854-5dec5',
          }
        : { projectId: 'studio-2983602854-5dec5' }
    )
  : getApp();

const firestore = getFirestore(adminApp);
const auth = getAuth(adminApp);

export { adminApp, firestore, auth };
