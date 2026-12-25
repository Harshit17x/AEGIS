import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../constants/config';
import {
  fetchUserProfile,
  fetchUserSettings,
  getDefaultUserSettings,
  loginWithEmail,
  logoutUser,
  registerWithEmail,
  saveUserSettings,
  subscribeToAuthState,
  updateUserProfileData,
} from '../services/firebase/auth';
import { UserProfile, UserSettings } from '../types';

const ONBOARDING_KEY = 'aegis_onboarding_completed';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  settings: UserSettings;
  loading: boolean;
  firebaseReady: boolean;
  onboardingCompleted: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    displayName: string;
    phone?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  updateSettings: (updates: Partial<UserSettings>) => Promise<void>;
  completeOnboarding: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(getDefaultUserSettings('guest'));
  const [loading, setLoading] = useState(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean | null>(null);
  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then((val) => setOnboardingCompleted(val === 'true'))
      .catch(() => setOnboardingCompleted(false));

    const unsub = subscribeToAuthState(async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const [prof, userSettings] = await Promise.all([
            fetchUserProfile(firebaseUser.uid),
            fetchUserSettings(firebaseUser.uid),
          ]);
          setProfile(prof);
          setSettings(userSettings);
        } catch {
          setSettings(getDefaultUserSettings(firebaseUser.uid));
        }
      } else {
        setProfile(null);
        setSettings(getDefaultUserSettings('guest'));
      }
      setLoading(false);
    });

    return unsub;
  }, []);

  const signIn = async (email: string, password: string) => {
    await loginWithEmail(email, password);
  };

  const signUp = async (params: {
    email: string;
    password: string;
    displayName: string;
    phone?: string;
  }) => {
    const newProfile = await registerWithEmail(params);
    setProfile(newProfile);
  };

  const signOut = async () => {
    await logoutUser();
    setProfile(null);
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) throw new Error('Not authenticated.');
    await updateUserProfileData(user.uid, updates);
    setProfile((prev) => (prev ? { ...prev, ...updates, updatedAt: Date.now() } : prev));
  };

  const updateSettings = async (updates: Partial<UserSettings>) => {
    const next = { ...settings, ...updates, updatedAt: Date.now() };
    setSettings(next);
    if (user && firebaseReady) {
      await saveUserSettings(user.uid, updates);
    }
  };

  const completeOnboarding = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    setOnboardingCompleted(true);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        settings,
        loading: loading || onboardingCompleted === null,
        firebaseReady,
        onboardingCompleted: onboardingCompleted ?? false,
        signIn,
        signUp,
        signOut,
        updateProfile,
        updateSettings,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
