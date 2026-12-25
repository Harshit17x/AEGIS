import { httpsCallable } from 'firebase/functions';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import {
  GeoPoint,
  NotificationSummary,
  TriggerMethod,
} from '../../types';
import { getFirebaseServices } from '../firebase/client';

export interface TriggerSOSResponse {
  incidentId: string;
  liveLocationSessionId: string;
  shareUrl: string;
  shareToken: string;
  notificationSummary: NotificationSummary;
  backendConfirmed: boolean;
  errorMessage?: string;
}

export async function triggerEmergencySOS(params: {
  userId: string;
  location: GeoPoint | null;
  triggerMethod: TriggerMethod;
  shareDurationHours?: number;
}): Promise<TriggerSOSResponse> {
  const { functions, db, configured } = getFirebaseServices();
  if (!configured || !db) {
    throw new Error('Firebase is not configured. Cannot create SOS incident.');
  }

  // Try Cloud Function first for authoritative server-side notification dispatch & delivery tracking
  if (functions) {
    try {
      const callable = httpsCallable<
        {
          latitude: number | null;
          longitude: number | null;
          locationAvailable: boolean;
          accuracy?: number | null;
          address?: string | null;
          triggerMethod: TriggerMethod;
          shareDurationHours?: number;
        },
        Omit<TriggerSOSResponse, 'backendConfirmed'>
      >(functions, 'triggerSOS');

      const res = await callable({
        locationAvailable: params.location !== null,
        latitude: params.location?.latitude ?? null,
        longitude: params.location?.longitude ?? null,
        accuracy: params.location?.accuracy ?? null,
        address: params.location?.address ?? null,
        triggerMethod: params.triggerMethod,
        shareDurationHours: params.shareDurationHours ?? 4,
      });

      return {
        ...res.data,
        backendConfirmed: true,
      };
    } catch (err: unknown) {
      // Fall through to local Firestore incident creation so the incident is still logged,
      // while honestly reporting that backend notification delivery was NOT confirmed.
      const msg = err instanceof Error ? err.message : 'Cloud Function unreachable';
      const now = Date.now();
      const pendingSummary: NotificationSummary = {
        total: 0,
        sent: 0,
        delivered: 0,
        failed: 0,
        pending: 1,
      };

      const incidentRef = await addDoc(collection(db, 'emergency_incidents'), {
        userId: params.userId,
        status: 'active',
        triggerMethod: params.triggerMethod,
        location: params.location,
        notificationSummary: pendingSummary,
        notes: `Created offline/fallback; backend dispatch failed: ${msg}`,
        createdAt: now,
        updatedAt: now,
      });

      return {
        incidentId: incidentRef.id,
        liveLocationSessionId: '',
        shareUrl: '',
        shareToken: '',
        notificationSummary: pendingSummary,
        backendConfirmed: false,
        errorMessage: `Backend notification dispatch could not be confirmed (${msg}). Use direct call or retry.`,
      };
    }
  }

  throw new Error('Firebase Functions not initialized.');
}

export async function cancelEmergencySOS(
  incidentId: string,
  reason = 'User cancelled false alarm'
): Promise<void> {
  const { functions, db } = getFirebaseServices();
  if (functions) {
    try {
      const callable = httpsCallable(functions, 'cancelSOS');
      await callable({ incidentId, reason });
      return;
    } catch {
      // Fallback to direct Firestore update permitted by security rules
    }
  }
  if (db) {
    await updateDoc(doc(db, 'emergency_incidents', incidentId), {
      status: 'cancelled',
      cancellationReason: reason,
      cancelledAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
}

export async function resolveEmergencySOS(incidentId: string): Promise<void> {
  const { functions, db } = getFirebaseServices();
  if (functions) {
    try {
      const callable = httpsCallable(functions, 'resolveSOS');
      await callable({ incidentId });
      return;
    } catch {
      // Fallback to direct Firestore update
    }
  }
  if (db) {
    await updateDoc(doc(db, 'emergency_incidents', incidentId), {
      status: 'resolved',
      resolvedAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
}

export async function retryFailedNotifications(
  incidentId: string
): Promise<{ newlyDelivered: number; notificationSummary: NotificationSummary }> {
  const { functions } = getFirebaseServices();
  if (!functions) {
    throw new Error('Firebase Functions not available.');
  }
  const callable = httpsCallable<
    { incidentId: string },
    { newlyDelivered: number; notificationSummary: NotificationSummary }
  >(functions, 'retryIncidentNotifications');
  const res = await callable({ incidentId });
  return res.data;
}
