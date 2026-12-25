import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { Accelerometer } from 'expo-sensors';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  cancelEmergencySOS,
  resolveEmergencySOS,
  retryFailedNotifications,
  triggerEmergencySOS,
} from '../services/emergency/sos';
import {
  createLiveLocationSession,
  stopLiveLocationSession,
  subscribeEmergencyContacts,
  subscribeIncidents,
  subscribeSafetyAlerts,
  updateLiveLocationPoint,
} from '../services/firebase/firestore';
import {
  getCurrentLocation,
  getSOSLocation,
  watchLocationUpdates,
} from '../services/location/locationService';
import { sendLocalSafetyNotification } from '../services/notifications/notificationService';
import {
  EmergencyContact,
  EmergencyIncident,
  GeoPoint,
  LiveLocationSession,
  NotificationSummary,
  SafetyAlert,
  TriggerMethod,
} from '../types';
import { formatAlertStatus } from '../utils/format';
import { useAuth } from './AuthContext';

interface ActiveSOSState {
  incidentId: string;
  location: GeoPoint | null;
  shareUrl: string;
  backendConfirmed: boolean;
  notificationSummary: NotificationSummary;
  errorMessage?: string;
}

interface SafetyContextValue {
  contacts: EmergencyContact[];
  incidents: EmergencyIncident[];
  alerts: SafetyAlert[];
  currentLocation: GeoPoint | null;
  liveSession: LiveLocationSession | null;
  activeSOS: ActiveSOSState | null;
  sosLoading: boolean;
  refreshLocation: () => Promise<GeoPoint | null>;
  activateSOS: (method: TriggerMethod) => Promise<ActiveSOSState>;
  cancelSOS: (reason?: string) => Promise<void>;
  resolveSOS: () => Promise<void>;
  retrySOSNotifications: () => Promise<void>;
  startLiveSharing: (durationHours?: number) => Promise<LiveLocationSession>;
  stopLiveSharing: () => Promise<void>;
}

const SafetyContext = createContext<SafetyContextValue | null>(null);

export function SafetyProvider({ children }: { children: React.ReactNode }) {
  const { user, settings } = useAuth();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [currentLocation, setCurrentLocation] = useState<GeoPoint | null>(null);
  const [liveSession, setLiveSession] = useState<LiveLocationSession | null>(null);
  const [activeSOS, setActiveSOS] = useState<ActiveSOSState | null>(null);
  const [sosLoading, setSosLoading] = useState(false);

  const locationSubRef = useRef<Location.LocationSubscription | null>(null);
  const trailRef = useRef<GeoPoint[]>([]);
  const lastShakeRef = useRef<number>(0);

  useEffect(() => {
    if (!user) {
      setContacts([]);
      setIncidents([]);
      setAlerts([]);
      setActiveSOS(null);
      return;
    }

    const unsubContacts = subscribeEmergencyContacts(user.uid, setContacts);
    const unsubIncidents = subscribeIncidents(user.uid, (list) => {
      setIncidents(list);
      const ongoing = list.find((i) => i.status === 'active');
      if (!ongoing) setActiveSOS(null);
      if (ongoing) {
        setActiveSOS((prev) =>
          prev && prev.incidentId === ongoing.id
            ? { ...prev, notificationSummary: ongoing.notificationSummary }
            : {
                incidentId: ongoing.id,
                location: ongoing.location ?? null,
                shareUrl: ongoing.shareUrl || '',
                backendConfirmed: ongoing.notificationSummary.pending === 0,
                notificationSummary: ongoing.notificationSummary,
              }
        );
      }
    });
    const unsubAlerts = subscribeSafetyAlerts(user.uid, setAlerts);

    return () => {
      unsubContacts();
      unsubIncidents();
      unsubAlerts();
    };
  }, [user]);

  const refreshLocation = useCallback(async (): Promise<GeoPoint | null> => {
    try {
      const loc = await getCurrentLocation();
      setCurrentLocation(loc);
      return loc;
    } catch {
      return null;
    }
  }, []);

  const activateSOS = useCallback(
    async (method: TriggerMethod): Promise<ActiveSOSState> => {
      if (!user) {
        throw new Error('You must be signed in to trigger SOS.');
      }
      setSosLoading(true);
      try {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => null);
        const loc = await getSOSLocation();
        if (loc) setCurrentLocation(loc);

        const res = await triggerEmergencySOS({
          userId: user.uid,
          location: loc,
          triggerMethod: method,
          shareDurationHours: settings.locationSharingDefaultHours,
        });

        const state: ActiveSOSState = {
          incidentId: res.incidentId,
          location: loc,
          shareUrl: res.shareUrl,
          backendConfirmed: res.backendConfirmed,
          notificationSummary: res.notificationSummary,
          errorMessage: res.errorMessage,
        };
        setActiveSOS(state);

        void sendLocalSafetyNotification(
          'AEGIS SOS Activated',
          res.backendConfirmed
            ? formatAlertStatus(res.notificationSummary)
            : 'Incident recorded. Backend delivery unconfirmed — use direct call if needed.'
        ).catch(() => null);

        return state;
      } finally {
        setSosLoading(false);
      }
    },
    [user, settings.locationSharingDefaultHours]
  );

  // Optional shake gesture SOS trigger when explicitly enabled in Settings
  useEffect(() => {
    if (
      Platform.OS === 'web' ||
      !user ||
      !settings.gestureTriggerEnabled ||
      settings.gestureType !== 'shake'
    ) {
      return;
    }
    Accelerometer.setUpdateInterval(200);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (magnitude > 2.9 && now - lastShakeRef.current > 8000 && !activeSOS) {
        lastShakeRef.current = now;
        activateSOS('gesture').catch(() => null);
      }
    });
    return () => sub.remove();
  }, [user, settings.gestureTriggerEnabled, settings.gestureType, activeSOS, activateSOS]);

  const cancelSOS = useCallback(
    async (reason?: string) => {
      if (!activeSOS) return;
      setSosLoading(true);
      try {
        await cancelEmergencySOS(activeSOS.incidentId, reason);
        setActiveSOS(null);
      } finally {
        setSosLoading(false);
      }
    },
    [activeSOS]
  );

  const resolveSOS = useCallback(async () => {
    if (!activeSOS) return;
    setSosLoading(true);
    try {
      await resolveEmergencySOS(activeSOS.incidentId);
      setActiveSOS(null);
    } finally {
      setSosLoading(false);
    }
  }, [activeSOS]);

  const retrySOSNotifications = useCallback(async () => {
    if (!activeSOS) return;
    setSosLoading(true);
    try {
      const result = await retryFailedNotifications(activeSOS.incidentId);
      setActiveSOS((prev) =>
        prev
          ? {
              ...prev,
              backendConfirmed: true,
              notificationSummary: result.notificationSummary,
            }
          : prev
      );
    } finally {
      setSosLoading(false);
    }
  }, [activeSOS]);

  const startLiveSharing = useCallback(
    async (durationHours = settings.locationSharingDefaultHours) => {
      if (!user) throw new Error('Sign in required for live location sharing.');
      const initial = await getCurrentLocation();
      setCurrentLocation(initial);
      trailRef.current = [initial];

      const session = await createLiveLocationSession({
        userId: user.uid,
        initialLocation: initial,
        durationHours,
      });
      setLiveSession(session);

      locationSubRef.current?.remove();
      locationSubRef.current = await watchLocationUpdates(async (point) => {
        setCurrentLocation(point);
        trailRef.current = [...trailRef.current.slice(-49), point];
        await updateLiveLocationPoint(session.id, point, trailRef.current).catch(() => null);
      });

      return session;
    },
    [user, settings.locationSharingDefaultHours]
  );

  const stopLiveSharing = useCallback(async () => {
    locationSubRef.current?.remove();
    locationSubRef.current = null;
    if (liveSession) {
      await stopLiveLocationSession(liveSession.id).catch(() => null);
      setLiveSession(null);
    }
  }, [liveSession]);

  return (
    <SafetyContext.Provider
      value={{
        contacts,
        incidents,
        alerts,
        currentLocation,
        liveSession,
        activeSOS,
        sosLoading,
        refreshLocation,
        activateSOS,
        cancelSOS,
        resolveSOS,
        retrySOSNotifications,
        startLiveSharing,
        stopLiveSharing,
      }}
    >
      {children}
    </SafetyContext.Provider>
  );
}

export function useSafety(): SafetyContextValue {
  const ctx = useContext(SafetyContext);
  if (!ctx) throw new Error('useSafety must be used inside SafetyProvider');
  return ctx;
}
