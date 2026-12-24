import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  initializeAuth,
  // @ts-expect-error getReactNativePersistence is exported in firebase/auth react-native bundle
  getReactNativePersistence,
} from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Functions, getFunctions } from 'firebase/functions';
import { Platform } from 'react-native';
import { AppConfig, isFirebaseConfigured } from '../../constants/config';

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firebaseDb: Firestore | null = null;
let firebaseFunctions: Functions | null = null;

export function getFirebaseServices(): {
  configured: boolean;
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
  functions: Functions | null;
} {
  if (!isFirebaseConfigured()) {
    return {
      configured: false,
      app: null,
      auth: null,
      db: null,
      functions: null,
    };
  }

  if (!firebaseApp) {
    firebaseApp =
      getApps().length > 0 ? getApps()[0] : initializeApp(AppConfig.firebase);
  }

  if (!firebaseAuth) {
    if (Platform.OS === 'web') {
      firebaseAuth = getAuth(firebaseApp);
    } else {
      try {
        firebaseAuth = initializeAuth(firebaseApp, {
          persistence: getReactNativePersistence(AsyncStorage),
        });
      } catch {
        firebaseAuth = getAuth(firebaseApp);
      }
    }
  }

  if (!firebaseDb) {
    firebaseDb = getFirestore(firebaseApp);
  }

  if (!firebaseFunctions) {
    firebaseFunctions = getFunctions(firebaseApp);
  }

  return {
    configured: true,
    app: firebaseApp,
    auth: firebaseAuth,
    db: firebaseDb,
    functions: firebaseFunctions,
  };
}
