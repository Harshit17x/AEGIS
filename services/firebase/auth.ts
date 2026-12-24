import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { AppConfig } from '../../constants/config';
import { UserProfile, UserSettings } from '../../types';
import { getFirebaseServices } from './client';

export function getDefaultUserSettings(userId: string): UserSettings {
  return {
    userId,
    sosCountdownSeconds: 5,
    gestureTriggerEnabled: false,
    gestureType: 'shake',
    audioGuardEnabled: false,
    audioSensitivity: 'medium',
    distressKeywords: ['help', 'stop', 'emergency', 'sos', 'leave me'],
    threatShieldEnabled: true,
    movementMonitoringConsent: false,
    locationSharingDefaultHours: 4,
    localEmergencyNumber: AppConfig.defaultEmergencyNumber,
    fakeCallDefaultName: 'Mom',
    fakeCallDefaultDelaySeconds: 5,
    notificationsEnabled: true,
    updatedAt: Date.now(),
  };
}

export async function registerWithEmail(params: {
  email: string;
  password: string;
  displayName: string;
  phone?: string;
}): Promise<UserProfile> {
  const { auth, db, configured } = getFirebaseServices();
  if (!configured || !auth || !db) {
    throw new Error('Firebase is not configured. Add EXPO_PUBLIC_FIREBASE_* keys to .env.');
  }

  const cred = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );

  await updateProfile(cred.user, { displayName: params.displayName.trim() });

  const now = Date.now();
  const profile: UserProfile = {
    uid: cred.user.uid,
    email: params.email.trim().toLowerCase(),
    displayName: params.displayName.trim(),
    phone: params.phone?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'users', cred.user.uid), profile);
  await setDoc(
    doc(db, 'user_settings', cred.user.uid),
    getDefaultUserSettings(cred.user.uid)
  );

  return profile;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const { auth, configured } = getFirebaseServices();
  if (!configured || !auth) {
    throw new Error('Firebase is not configured. Add EXPO_PUBLIC_FIREBASE_* keys to .env.');
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function logoutUser(): Promise<void> {
  const { auth } = getFirebaseServices();
  if (auth) {
    await signOut(auth);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { auth, configured } = getFirebaseServices();
  if (!configured || !auth) {
    throw new Error('Firebase is not configured.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export function subscribeToAuthState(
  callback: (user: User | null) => void
): () => void {
  const { auth, configured } = getFirebaseServices();
  if (!configured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const { db } = getFirebaseServices();
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function updateUserProfileData(
  uid: string,
  updates: Partial<UserProfile>
): Promise<void> {
  const { db } = getFirebaseServices();
  if (!db) throw new Error('Firestore not initialized.');
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function fetchUserSettings(uid: string): Promise<UserSettings> {
  const { db } = getFirebaseServices();
  if (!db) return getDefaultUserSettings(uid);
  const snap = await getDoc(doc(db, 'user_settings', uid));
  if (!snap.exists()) {
    const defaults = getDefaultUserSettings(uid);
    await setDoc(doc(db, 'user_settings', uid), defaults);
    return defaults;
  }
  return snap.data() as UserSettings;
}

export async function saveUserSettings(
  uid: string,
  updates: Partial<UserSettings>
): Promise<void> {
  const { db } = getFirebaseServices();
  if (!db) throw new Error('Firestore not initialized.');
  await setDoc(
    doc(db, 'user_settings', uid),
    {
      ...updates,
      userId: uid,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}
