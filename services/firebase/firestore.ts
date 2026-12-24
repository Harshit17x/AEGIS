import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  EmergencyContact,
  EmergencyIncident,
  GeoPoint,
  LiveLocationSession,
  NotificationLog,
  SafetyAlert,
  TripSession,
} from '../../types';
import { getFirebaseServices } from './client';

function requireDb() {
  const { db, configured } = getFirebaseServices();
  if (!configured || !db) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return db;
}

// ==========================================
// Emergency Contacts CRUD
// ==========================================

export function subscribeEmergencyContacts(
  userId: string,
  onData: (contacts: EmergencyContact[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db, configured } = getFirebaseServices();
  if (!configured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'emergency_contacts'),
    where('userId', '==', userId),
    orderBy('isPrimary', 'desc'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as EmergencyContact));
      onData(items);
    },
    (err) => onError?.(err)
  );
}

export async function createEmergencyContact(
  userId: string,
  input: Omit<EmergencyContact, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const db = requireDb();
  const now = Date.now();

  if (input.isPrimary) {
    await clearPrimaryContactFlag(userId);
  }

  const docRef = await addDoc(collection(db, 'emergency_contacts'), {
    ...input,
    userId,
    createdAt: now,
    updatedAt: now,
  });

  return docRef.id;
}

export async function updateEmergencyContact(
  userId: string,
  contactId: string,
  updates: Partial<Omit<EmergencyContact, 'id' | 'userId' | 'createdAt'>>
): Promise<void> {
  const db = requireDb();
  if (updates.isPrimary) {
    await clearPrimaryContactFlag(userId, contactId);
  }
  await updateDoc(doc(db, 'emergency_contacts', contactId), {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function deleteEmergencyContact(contactId: string): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, 'emergency_contacts', contactId));
}

async function clearPrimaryContactFlag(userId: string, excludeId?: string): Promise<void> {
  const db = requireDb();
  const q = query(
    collection(db, 'emergency_contacts'),
    where('userId', '==', userId),
    where('isPrimary', '==', true)
  );
  const snap = await getDocs(q);
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.docs.forEach((d) => {
    if (d.id !== excludeId) {
      batch.update(d.ref, { isPrimary: false, updatedAt: Date.now() });
    }
  });
  await batch.commit();
}

// ==========================================
// Emergency Incidents & Notification Logs
// ==========================================

export function subscribeIncidents(
  userId: string,
  onData: (incidents: EmergencyIncident[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db, configured } = getFirebaseServices();
  if (!configured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'emergency_incidents'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt:
          typeof d.data().createdAt === 'number'
            ? d.data().createdAt
            : d.data().createdAt?.toMillis?.() ?? Date.now(),
        updatedAt:
          typeof d.data().updatedAt === 'number'
            ? d.data().updatedAt
            : d.data().updatedAt?.toMillis?.() ?? Date.now(),
      })) as EmergencyIncident[];
      onData(items);
    },
    (err) => onError?.(err)
  );
}

export async function fetchIncidentNotificationLogs(
  incidentId: string
): Promise<NotificationLog[]> {
  const db = requireDb();
  const q = query(
    collection(db, 'notification_logs'),
    where('incidentId', '==', incidentId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt:
      typeof d.data().createdAt === 'number'
        ? d.data().createdAt
        : d.data().createdAt?.toMillis?.() ?? Date.now(),
    updatedAt:
      typeof d.data().updatedAt === 'number'
        ? d.data().updatedAt
        : d.data().updatedAt?.toMillis?.() ?? Date.now(),
  })) as NotificationLog[];
}

// ==========================================
// Live Location Sessions
// ==========================================

export async function createLiveLocationSession(params: {
  userId: string;
  initialLocation: GeoPoint;
  durationHours: number;
  tripId?: string;
}): Promise<LiveLocationSession> {
  const db = requireDb();
  const now = Date.now();
  const expiresAt = now + params.durationHours * 60 * 60 * 1000;
  const shareToken = `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

  const payload = {
    userId: params.userId,
    tripId: params.tripId || null,
    shareToken,
    isActive: true,
    expiresAt,
    currentLocation: params.initialLocation,
    trail: [params.initialLocation],
    createdAt: now,
    updatedAt: now,
  };

  const ref = await addDoc(collection(db, 'live_locations'), payload);
  return { id: ref.id, ...payload } as LiveLocationSession;
}

export async function updateLiveLocationPoint(
  sessionId: string,
  point: GeoPoint,
  recentTrail: GeoPoint[]
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'live_locations', sessionId), {
    currentLocation: point,
    trail: recentTrail.slice(-50),
    updatedAt: Date.now(),
  });
}

export async function stopLiveLocationSession(sessionId: string): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'live_locations', sessionId), {
    isActive: false,
    updatedAt: Date.now(),
  });
}

// ==========================================
// Safety Alerts & Trip Sessions
// ==========================================

export function subscribeSafetyAlerts(
  userId: string,
  onData: (alerts: SafetyAlert[]) => void
): () => void {
  const { db, configured } = getFirebaseServices();
  if (!configured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'safety_alerts'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(30)
  );

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as SafetyAlert));
    onData(items);
  });
}

export async function recordSafetyAlert(
  userId: string,
  alert: Omit<SafetyAlert, 'id' | 'userId' | 'createdAt' | 'acknowledged'>
): Promise<string> {
  const db = requireDb();
  const ref = await addDoc(collection(db, 'safety_alerts'), {
    ...alert,
    userId,
    acknowledged: false,
    createdAt: Date.now(),
  });
  return ref.id;
}

export async function createTripSession(
  trip: Omit<TripSession, 'id'>
): Promise<string> {
  const db = requireDb();
  const ref = await addDoc(collection(db, 'trip_sessions'), trip);
  return ref.id;
}

export async function updateTripStatus(
  tripId: string,
  status: TripSession['status']
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'trip_sessions', tripId), {
    status,
    ...(status === 'arrived' ? { arrivedAt: Date.now() } : {}),
    updatedAt: Date.now(),
  });
}
