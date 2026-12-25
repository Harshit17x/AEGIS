import * as Haptics from 'expo-haptics';
import { trackSession } from '../services/location/tracking';
import { Accelerometer } from 'expo-sensors';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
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
  liveLocationSessionId?: string;
  shareExpiresAt?: number | null;
  trackingError?: string;
  location: GeoPoint | null;
  triggerMethod: TriggerMethod;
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
  sharingError: string;
  activeSOS: ActiveSOSState | null;
  sosLoading: boolean;
  refreshLocation: () => Promise<GeoPoint | null>;
  activateSOS: (method: TriggerMethod) => Promise<ActiveSOSState>;
  cancelSOS: (reason?: string) => Promise<void>;
  resolveSOS: () => Promise<void>;
  retrySOSNotifications: () => Promise<void>;
  startLiveSharing: (durationHours?: number) => Promise<LiveLocationSession>;
  stopLiveSharing: (
    sessionId?: string,
    alreadyRevoked?: boolean,
  ) => Promise<void>;
}

const SafetyContext = createContext<SafetyContextValue | null>(null);

export function SafetyProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  // Never carry a previous account's location or subscriptions into the next one.
  return <AccountSafety key={user?.uid ?? 'guest'}>{children}</AccountSafety>;
}

function AccountSafety({ children }: { children: React.ReactNode }) {
  const { user, settings } = useAuth();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [currentLocation, setCurrentLocation] = useState<GeoPoint | null>(null);
  const [liveSession, setLiveSession] = useState<LiveLocationSession | null>(
    null,
  );
  const [activeSOS, setActiveSOS] = useState<ActiveSOSState | null>(null);
  const [sosLoading, setSosLoading] = useState(false);

  const [sharingError, setSharingError] = useState('');
  const startingShare = useRef(false);
  const triggering = useRef(false);
  const lastShakeRef = useRef<number>(0);

  useEffect(() => {
    if (!user) return;
    const unsubContacts = subscribeEmergencyContacts(user.uid, setContacts);
    const unsubIncidents = subscribeIncidents(user.uid, (list) => {
      setIncidents(list);
      const ongoing = list.find((i) => i.status === 'active');
      if (!ongoing) setActiveSOS(null);
      if (ongoing) {
        setActiveSOS((prev) =>
          prev && prev.incidentId === ongoing.id && prev.backendConfirmed
            ? { ...prev, notificationSummary: ongoing.notificationSummary }
            : {
                incidentId: ongoing.id,
                triggerMethod: ongoing.triggerMethod,
                liveLocationSessionId: ongoing.liveLocationSessionId,
                shareExpiresAt: ongoing.shareExpiresAt,
                location: ongoing.location ?? null,
                shareUrl: ongoing.shareUrl || '',
                backendConfirmed: ongoing.notificationSummary.pending === 0,
                notificationSummary: ongoing.notificationSummary,
              },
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
      if (activeSOS) return activeSOS;
      if (triggering.current) throw new Error('An SOS is already in progress.');
      triggering.current = true;
      setSosLoading(true);
      try {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error,
        ).catch(() => null);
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
          liveLocationSessionId: res.liveLocationSessionId,
          shareExpiresAt: res.shareExpiresAt,
          location: loc,
          triggerMethod: method,
          shareUrl: res.shareUrl,
          backendConfirmed: res.backendConfirmed,
          notificationSummary: res.notificationSummary,
          errorMessage: res.errorMessage,
        };
        setActiveSOS((current) =>
          current?.incidentId === state.incidentId && current.backendConfirmed
            ? current
            : state,
        );

        void sendLocalSafetyNotification(
          'AEGIS SOS Activated',
          res.backendConfirmed
            ? formatAlertStatus(res.notificationSummary)
            : 'Dispatch unconfirmed. Call directly if needed.',
        ).catch(() => null);

        return state;
      } finally {
        triggering.current = false;
        setSosLoading(false);
      }
    },
    [user, settings.locationSharingDefaultHours, activeSOS],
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
  }, [
    user,
    settings.gestureTriggerEnabled,
    settings.gestureType,
    activeSOS,
    activateSOS,
  ]);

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
    [activeSOS],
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
    if (!activeSOS || !user || sosLoading) return;
    setSosLoading(true);
    try {
      const { incidentId } = activeSOS;
      if (
        !activeSOS.backendConfirmed &&
        activeSOS.notificationSummary.total === 0
      ) {
        const location = await getSOSLocation();
        await triggerEmergencySOS({
          userId: user.uid,
          incidentId,
          location,
          triggerMethod: activeSOS.triggerMethod,
          shareDurationHours: settings.locationSharingDefaultHours,
        });
        // The incident listener supplies the fresh position and session.
        return;
      }
      const result = await retryFailedNotifications(incidentId);
      setActiveSOS((prev) =>
        prev?.incidentId === incidentId
          ? {
              ...prev,
              backendConfirmed: result.notificationSummary.pending === 0,
              notificationSummary: result.notificationSummary,
              errorMessage: undefined,
            }
          : prev,
      );
    } finally {
      setSosLoading(false);
    }
  }, [activeSOS, user, sosLoading, settings.locationSharingDefaultHours]);

  const startLiveSharing = useCallback(
    async (durationHours = settings.locationSharingDefaultHours) => {
      if (!user) throw new Error('Sign in required for live location sharing.');
      if (startingShare.current || liveSession) {
        throw new Error(
          'Stop the current sharing session before starting another.',
        );
      }
      startingShare.current = true;
      try {
        const initial = await getCurrentLocation(false);
        const session = await createLiveLocationSession({
          userId: user.uid,
          initialLocation: initial,
          durationHours,
        });
        setCurrentLocation(initial);
        setSharingError('');
        setLiveSession(session);
        return session;
      } finally {
        startingShare.current = false;
      }
    },
    [user, settings.locationSharingDefaultHours, liveSession],
  );

  const stopLiveSharing = useCallback(
    async (sessionId = liveSession?.id, alreadyRevoked = false) => {
      if (!sessionId) return;
      // Only clear the link whose revocation was acknowledged.
      if (!alreadyRevoked) await stopLiveLocationSession(sessionId);
      setLiveSession((current) => (current?.id === sessionId ? null : current));
      if (liveSession?.id === sessionId) setSharingError('');
    },
    [liveSession],
  );

  useEffect(() => {
    if (!liveSession || liveSession.userId !== user?.uid) return;
    return trackSession({
      initial: liveSession.currentLocation,
      expiresAt: liveSession.expiresAt,
      watch: watchLocationUpdates,
      publish: (point, trail) => {
        setCurrentLocation(point);
        return updateLiveLocationPoint(liveSession.id, point, trail);
      },
      onExpired: () => {
        setLiveSession(null);
        setSharingError('Your sharing link has expired.');
      },
      onError: setSharingError,
    });
  }, [liveSession, user?.uid]);

  const sosSessionId = activeSOS?.liveLocationSessionId;
  const sosExpiresAt = activeSOS?.shareExpiresAt;
  const sosPoint = activeSOS?.location;
  useEffect(() => {
    if (!user || !sosSessionId || !sosPoint || !sosExpiresAt) return;
    return trackSession({
      initial: sosPoint,
      expiresAt: sosExpiresAt,
      watch: watchLocationUpdates,
      publish: (point, trail) => {
        setCurrentLocation(point);
        return updateLiveLocationPoint(sosSessionId, point, trail);
      },
      onExpired: () =>
        setActiveSOS((current) =>
          current?.liveLocationSessionId === sosSessionId
            ? {
                ...current,
                liveLocationSessionId: '',
                shareUrl: '',
                trackingError: 'The SOS location link has expired.',
              }
            : current,
        ),
      onError: (trackingError) =>
        setActiveSOS((current) =>
          current?.liveLocationSessionId === sosSessionId &&
          current.trackingError !== trackingError
            ? { ...current, trackingError }
            : current,
        ),
    });
  }, [sosSessionId, sosExpiresAt, sosPoint, user]);

  return (
    <SafetyContext.Provider
      value={{
        contacts,
        incidents,
        alerts,
        currentLocation,
        liveSession,
        sharingError,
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
