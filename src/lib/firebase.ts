import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export let isFirebaseInitialized = false;

let app: any;
export let db: any;
export let auth: any;
export let googleProvider: any;

const isValidConfig = firebaseConfig && 
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== "" && 
  !firebaseConfig.apiKey.includes("YOUR_API_KEY") &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId;

try {
  if (isValidConfig) {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    isFirebaseInitialized = true;
  }
} catch (e) {
  console.warn("Firebase failed to initialize. Falling back to local/guest mode.", e);
}

if (!isFirebaseInitialized) {
  db = null;
  auth = {
    currentUser: null,
    onAuthStateChanged: (callback: any) => {
      const checkGuest = () => {
        const guestActive = typeof window !== 'undefined' && localStorage.getItem('barakah_guest_mode') === 'true';
        if (guestActive) {
          callback({
            uid: 'default_user',
            email: 'guest@barakah.com',
            displayName: 'Guest User',
            isGuest: true
          });
        } else {
          callback(null);
        }
      };
      checkGuest();
      // Listen to localStorage changes or guest mode events if possible, or just standard check
      if (typeof window !== 'undefined') {
        const handleStorage = (e: StorageEvent) => {
          if (e.key === 'barakah_guest_mode') {
            checkGuest();
          }
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
      }
      return () => {};
    },
    signOut: async () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('barakah_guest_mode');
        // trigger event so onAuthStateChanged updates immediately
        window.dispatchEvent(new Event('storage'));
      }
    }
  } as any;
  googleProvider = null;
}

export const signInWithGoogle = () => {
  if (!isFirebaseInitialized) {
    alert("Firebase is not configured for this local development server. Please continue as guest.");
    return Promise.reject(new Error("Firebase is not configured."));
  }
  return signInWithPopup(auth, googleProvider).catch(err => {
    if (err.code === 'auth/popup-blocked') {
      alert('Please allow popups for this site');
    }
    throw err;
  });
};

export const signOutUser = () => auth.signOut();

// Connection test as per instructions
async function testConnection() {
  if (!isFirebaseInitialized) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  
  // Do NOT throw inside snapshot/list listeners to avoid unhandled "Script error." in the browser
  if (operationType !== OperationType.LIST) {
    throw new Error(JSON.stringify(errInfo));
  }
}
