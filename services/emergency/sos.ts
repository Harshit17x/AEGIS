import { httpsCallable } from 'firebase/functions';
import {
  collection,
  doc,
  runTransaction,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { GeoPoint, NotificationSummary, TriggerMethod } from '../../types';
import { getFirebaseServices } from '../firebase/client';

export interface TriggerSOSResponse {
  incidentId: string;
  liveLocationSessionId: string;
  shareExpiresAt?: number | null;
  shareUrl: string;
  shareToken: string;
  notificationSummary: NotificationSummary;
  backendConfirmed: boolean;
  errorMessage?: string;
}

export async function triggerEmergencySOS(params: {
  userId: string;
  incidentId?: string;
  location: GeoPoint | null;
  triggerMethod: TriggerMethod;
  shareDurationHours?: number;
}): Promise<TriggerSOSResponse> {
  const { functions, db, configured } = getFirebaseServices();
  if (!configured || !db) {
    throw new Error('Firebase is not configured. Cannot create SOS incident.');
  }

  const incidentRef = params.incidentId
    ? doc(db, 'emergency_incidents', params.incidentId)
    : doc(collection(db, 'emergency_incidents'));
  if (functions) {
    try {
      const callable = httpsCallable<
        {
          incidentId: string;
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
        incidentId: incidentRef.id,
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
      if (params.incidentId) throw err;
      const now = Timestamp.now();
      const pendingSummary: NotificationSummary = {
        total: 0,
        sent: 0,
        accepted: 0,
        delivered: 0,
        failed: 0,
        pending: 1,
      };

      // Queue a create-only fallback. Rules prevent overwriting a server dispatch
      // after a lost response. Do not block emergency controls on an offline write.
      void setDoc(incidentRef, {
        userId: params.userId,
        status: 'active',
        triggerMethod: params.triggerMethod,
        location: params.location,
        notificationSummary: pendingSummary,
        createdAt: now,
        updatedAt: now,
      }).catch(() => {
        // The incident subscription remains authoritative if the callable won.
      });

      return {
        incidentId: incidentRef.id,
        liveLocationSessionId: '',
        shareUrl: '',
        shareToken: '',
        notificationSummary: pendingSummary,
        backendConfirmed: false,
        errorMessage: 'Unable to confirm dispatch. Call directly or retry.',
      };
    }
  }

  throw new Error('Firebase Functions not initialized.');
}

async function finishSOS(
  incidentId: string,
  status: 'resolved' | 'cancelled',
  reason?: string,
) {
  const { functions, db } = getFirebaseServices();
  if (!db) throw new Error('Unable to confirm that sharing stopped.');
  if (functions) {
    try {
      await httpsCallable(
        functions,
        status === 'resolved' ? 'resolveSOS' : 'cancelSOS',
      )({
        incidentId,
        ...(reason ? { reason } : {}),
      });
      return;
    } catch {
      // A failed callable must not leave its location link readable.
    }
  }
  await runTransaction(db, async (transaction) => {
    const incidentRef = doc(db, 'emergency_incidents', incidentId);
    const incident = (await transaction.get(incidentRef)).data();
    if (
      !incident ||
      (incident.status !== 'active' && incident.status !== status)
    ) {
      throw new Error('Unable to close this incident. Refresh and try again.');
    }
    const now = Date.now();
    if (incident.liveLocationSessionId) {
      const session = doc(db, 'live_locations', incident.liveLocationSessionId);
      const current = (await transaction.get(session)).data();
      if (current?.incidentId !== incidentId)
        throw new Error('Unable to verify linked session.');
      transaction.update(session, { isActive: false, updatedAt: now });
    }
    if (incident.status === 'active') {
      transaction.update(incidentRef, {
        status,
        [status + 'At']: now,
        ...(reason ? { cancellationReason: reason } : {}),
        updatedAt: now,
      });
    }
  });
}

export function cancelEmergencySOS(
  incidentId: string,
  reason = 'User cancelled false alarm',
) {
  return finishSOS(incidentId, 'cancelled', reason);
}

export function resolveEmergencySOS(incidentId: string) {
  return finishSOS(incidentId, 'resolved');
}

export async function retryFailedNotifications(
  incidentId: string,
): Promise<{
  newlyAccepted: number;
  notificationSummary: NotificationSummary;
}> {
  const { functions } = getFirebaseServices();
  if (!functions) {
    throw new Error('Firebase Functions not available.');
  }
  const callable = httpsCallable<
    { incidentId: string },
    { newlyAccepted: number; notificationSummary: NotificationSummary }
  >(functions, 'retryIncidentNotifications');
  const res = await callable({ incidentId });
  return res.data;
}
