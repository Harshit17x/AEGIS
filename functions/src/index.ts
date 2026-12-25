import { activeUntil, epochMillis } from './sharing';
import { alertLocation, alertMessage, AlertLocation } from './alerts';
import * as crypto from 'crypto';
import * as admin from 'firebase-admin';
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';

admin.initializeApp();
const db = admin.firestore();

interface TriggerSOSInput {
  latitude: number | null;
  longitude: number | null;
  locationAvailable?: boolean;
  accuracy?: number;
  address?: string;
  triggerMethod: 'sos_button' | 'gesture' | 'audio_guard' | 'manual';
  incidentId?: string;
  shareDurationHours?: number;
}

interface NotificationDeliveryResult {
  contactId: string;
  contactName: string;
  channel: 'fcm' | 'sms_webhook';
  status: 'delivered' | 'failed';
  errorMessage?: string;
  providerMessageId?: string;
}

function generateShareToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

async function dispatchContactNotification(
  contact: FirebaseFirestore.DocumentData,
  contactId: string,
  payload: {
    userName: string;
    incidentId: string;
    shareUrl: string;
    location: AlertLocation | null;
    title: string;
  }
): Promise<NotificationDeliveryResult> {
  const message = alertMessage(
    payload.userName, payload.location, payload.shareUrl, contact.shareLiveLocation
  );
  const fcmToken = typeof contact.fcmToken === 'string' ? contact.fcmToken.trim() : '';

  // 1. Try Firebase Cloud Messaging if the contact has a registered device token
  if (fcmToken && contact.notifyPush !== false) {
    try {
      const messageId = await admin.messaging().send({
        token: fcmToken,
        notification: {
          title: payload.title,
          body: message.body,
        },
        data: {
          type: 'AEGIS_SOS_ALERT',
          incidentId: payload.incidentId,
          ...message.data,
        },
        android: {
          priority: 'high',
          notification: {
            channelId: 'aegis_emergency',
            priority: 'max',
          },
        },
      });

      return {
        contactId,
        contactName: contact.name || 'Trusted Contact',
        channel: 'fcm',
        status: 'delivered',
        providerMessageId: messageId,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'FCM delivery failed';
      return {
        contactId,
        contactName: contact.name || 'Trusted Contact',
        channel: 'fcm',
        status: 'failed',
        errorMessage: message,
      };
    }
  }

  // 2. Try optional external SMS/Alert webhook if configured via Cloud Functions secret/env
  const smsWebhookUrl = process.env.SMS_WEBHOOK_URL;
  if (smsWebhookUrl && contact.notifySms !== false && typeof contact.phone === 'string') {
    try {
      const response = await fetch(smsWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.SMS_WEBHOOK_SECRET
            ? { Authorization: `Bearer ${process.env.SMS_WEBHOOK_SECRET}` }
            : {}),
        },
        body: JSON.stringify({
          to: contact.phone,
          message: `${payload.title}: ${message.sms}`,
          incidentId: payload.incidentId,
        }),
      });

      if (!response.ok) {
        return {
          contactId,
          contactName: contact.name || 'Trusted Contact',
          channel: 'sms_webhook',
          status: 'failed',
          errorMessage: `SMS provider returned HTTP ${response.status}`,
        };
      }

      const data = (await response.json().catch(() => ({}))) as { messageId?: string };
      return {
        contactId,
        contactName: contact.name || 'Trusted Contact',
        channel: 'sms_webhook',
        status: 'delivered',
        providerMessageId: data.messageId || 'webhook-accepted',
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'SMS webhook request failed';
      return {
        contactId,
        contactName: contact.name || 'Trusted Contact',
        channel: 'sms_webhook',
        status: 'failed',
        errorMessage: message,
      };
    }
  }

  // 3. No verified delivery channel available — honestly report failure
  return {
    contactId,
    contactName: contact.name || 'Trusted Contact',
    channel: 'fcm',
    status: 'failed',
    errorMessage:
      'No verified push token or SMS gateway configured for this contact. Use direct call or manual share.',
  };
}

export const triggerSOS = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication is required to trigger SOS.');
  }

  const uid = request.auth.uid;
  const data = request.data as TriggerSOSInput;

  if (!data || typeof data !== 'object') {
    throw new HttpsError('invalid-argument', 'SOS details are required.');
  }
  const location = alertLocation(data);
  if (!location && data.locationAvailable !== false &&
      !(data.latitude === 0 && data.longitude === 0 && data.locationAvailable === undefined)) {
    throw new HttpsError('invalid-argument', 'Invalid coordinates. Indicate when GPS is unavailable.');
  }

  const now = admin.firestore.Timestamp.now();
  const shareHours = Math.min(Math.max(Number(data.shareDurationHours) || 4, 1), 24);
  const expiresAt = admin.firestore.Timestamp.fromMillis(
    Date.now() + shareHours * 60 * 60 * 1000
  );

  const userDoc = await db.collection('users').doc(uid).get();
  const userName = userDoc.exists
    ? (userDoc.data()?.displayName as string) || 'AEGIS User'
    : 'AEGIS User';

  const incidentRef = data.incidentId
    ? db.collection('emergency_incidents').doc(data.incidentId)
    : db.collection('emergency_incidents').doc();

  if (data.incidentId) {
    const existing = await incidentRef.get();
    if (existing.exists && existing.data()?.userId !== uid) {
      throw new HttpsError('permission-denied', 'Cannot update another user incident.');
    }
  }

  const contactsSnap = await db
    .collection('emergency_contacts')
    .where('userId', '==', uid)
    .get();

  const allowSharing = location && contactsSnap.docs.some((doc) => {
    const contact = doc.data();
    return contact.shareLiveLocation === true &&
      (contact.notifyPush !== false || contact.notifySms !== false);
  });
  const shareToken = allowSharing ? generateShareToken() : '';
  const sessionRef = allowSharing ? db.collection('live_locations').doc() : null;
  const baseShareUrl =
    process.env.SHARE_BASE_URL || 'https://aegis-safety.web.app/live';
  const shareUrl = sessionRef ? `${baseShareUrl}?session=${sessionRef.id}&token=${shareToken}` : '';

  if (location && sessionRef) {
    const currentLocation = { ...location, timestamp: Date.now() };
    await sessionRef.set({
      userId: uid,
      incidentId: incidentRef.id,
      shareToken,
      isActive: true,
      expiresAt,
      currentLocation,
      trail: [currentLocation],
      createdAt: now,
      updatedAt: now,
    });
  }

  const deliveryResults: NotificationDeliveryResult[] = [];
  for (const contactDoc of contactsSnap.docs) {
    const result = await dispatchContactNotification(
      contactDoc.data(),
      contactDoc.id,
      {
        userName,
        incidentId: incidentRef.id,
        shareUrl,
        location,
        title: `EMERGENCY SOS: ${userName}`,
      }
    );
    deliveryResults.push(result);

    await db.collection('notification_logs').add({
      incidentId: incidentRef.id,
      userId: uid,
      contactId: result.contactId,
      contactName: result.contactName,
      channel: result.channel,
      status: result.status,
      errorMessage: result.errorMessage || null,
      providerMessageId: result.providerMessageId || null,
      attempts: 1,
      createdAt: now,
      updatedAt: now,
    });
  }

  const delivered = deliveryResults.filter((r) => r.status === 'delivered').length;
  const failed = deliveryResults.filter((r) => r.status === 'failed').length;

  const notificationSummary = {
    total: deliveryResults.length,
    sent: delivered,
    delivered,
    failed,
    pending: 0,
  };

  await incidentRef.set(
    {
      userId: uid,
      status: 'active',
      triggerMethod: data.triggerMethod || 'sos_button',
      location,
      locationAvailable: Boolean(location),
      liveLocationSessionId: sessionRef?.id ?? '',
      shareToken,
      shareUrl,
      notificationSummary,
      createdAt: now,
      updatedAt: now,
    },
    { merge: true }
  );

  return {
    incidentId: incidentRef.id,
    liveLocationSessionId: sessionRef?.id ?? '',
    shareUrl,
    shareToken,
    notificationSummary,
    deliveryResults,
  };
});

export const retryIncidentNotifications = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const { incidentId } = request.data as { incidentId?: string };
  if (!incidentId) {
    throw new HttpsError('invalid-argument', 'incidentId is required.');
  }

  const incidentRef = db.collection('emergency_incidents').doc(incidentId);
  const incidentSnap = await incidentRef.get();
  if (!incidentSnap.exists) {
    throw new HttpsError('not-found', 'Incident not found.');
  }

  const incidentData = incidentSnap.data()!;
  if (incidentData.userId !== uid) {
    throw new HttpsError('permission-denied', 'Not authorized to retry this incident.');
  }

  if (incidentData.status !== 'active') {
    throw new HttpsError('failed-precondition', 'This incident has ended.');
  }

  const sessionId = incidentData.liveLocationSessionId;
  const session = sessionId
    ? (await db.collection('live_locations').doc(sessionId).get()).data()
    : null;
  const canShare = session && session.userId === uid && session.incidentId === incidentId &&
    session.shareToken === incidentData.shareToken && activeUntil(session);

  const failedLogsSnap = await db
    .collection('notification_logs')
    .where('incidentId', '==', incidentId)
    .where('status', '==', 'failed')
    .get();

  const userDoc = await db.collection('users').doc(uid).get();
  const userName = userDoc.exists
    ? (userDoc.data()?.displayName as string) || 'AEGIS User'
    : 'AEGIS User';

  let newlyDelivered = 0;
  const now = admin.firestore.Timestamp.now();

  for (const logDoc of failedLogsSnap.docs) {
    const logData = logDoc.data();
    const contactSnap = await db
      .collection('emergency_contacts')
      .doc(logData.contactId)
      .get();

    if (!contactSnap.exists || contactSnap.data()?.userId !== uid) continue;

    const result = await dispatchContactNotification(
      contactSnap.data()!,
      contactSnap.id,
      {
        userName,
        incidentId,
        shareUrl: canShare ? incidentData.shareUrl : '',
        location: alertLocation({
          ...incidentData.location,
          locationAvailable: incidentData.locationAvailable,
        }),
        title: `EMERGENCY SOS (RETRY): ${userName}`,
      }
    );

    if (result.status === 'delivered') {
      newlyDelivered++;
    }

    await logDoc.ref.update({
      status: result.status,
      errorMessage: result.errorMessage || null,
      providerMessageId: result.providerMessageId || null,
      attempts: (logData.attempts || 1) + 1,
      updatedAt: now,
    });
  }

  // Recompute summary from all logs
  const allLogsSnap = await db
    .collection('notification_logs')
    .where('incidentId', '==', incidentId)
    .get();

  let delivered = 0;
  let failed = 0;
  allLogsSnap.forEach((doc) => {
    if (doc.data().status === 'delivered') delivered++;
    else if (doc.data().status === 'failed') failed++;
  });

  const notificationSummary = {
    total: allLogsSnap.size,
    sent: delivered,
    delivered,
    failed,
    pending: 0,
  };

  await incidentRef.update({
    notificationSummary,
    updatedAt: now,
  });

  return {
    incidentId,
    newlyDelivered,
    notificationSummary,
  };
});

export const cancelSOS = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const { incidentId, reason } = request.data as {
    incidentId?: string;
    reason?: string;
  };
  if (!incidentId) {
    throw new HttpsError('invalid-argument', 'incidentId is required.');
  }

  const incidentRef = db.collection('emergency_incidents').doc(incidentId);
  const incidentSnap = await incidentRef.get();
  if (!incidentSnap.exists) {
    throw new HttpsError('not-found', 'Incident not found.');
  }

  const incident = incidentSnap.data()!;
  if (incident.userId !== uid) {
    throw new HttpsError('permission-denied', 'Not authorized to cancel this incident.');
  }

  const now = admin.firestore.Timestamp.now();
  await incidentRef.update({
    status: 'cancelled',
    cancellationReason: reason || 'User cancelled false alarm',
    cancelledAt: now,
    updatedAt: now,
  });

  if (incident.liveLocationSessionId) {
    await db
      .collection('live_locations')
      .doc(incident.liveLocationSessionId)
      .update({
        isActive: false,
        updatedAt: now,
      })
      .catch(() => null);
  }

  return { incidentId, status: 'cancelled' };
});

export const resolveSOS = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const { incidentId } = request.data as { incidentId?: string };
  if (!incidentId) {
    throw new HttpsError('invalid-argument', 'incidentId is required.');
  }

  const incidentRef = db.collection('emergency_incidents').doc(incidentId);
  const incidentSnap = await incidentRef.get();
  if (!incidentSnap.exists) {
    throw new HttpsError('not-found', 'Incident not found.');
  }

  const incident = incidentSnap.data()!;
  if (incident.userId !== uid) {
    throw new HttpsError('permission-denied', 'Not authorized to resolve this incident.');
  }

  const now = admin.firestore.Timestamp.now();
  await incidentRef.update({
    status: 'resolved',
    resolvedAt: now,
    updatedAt: now,
  });

  if (incident.liveLocationSessionId) {
    await db
      .collection('live_locations')
      .doc(incident.liveLocationSessionId)
      .update({
        isActive: false,
        updatedAt: now,
      })
      .catch(() => null);
  }

  return { incidentId, status: 'resolved' };
});

export const getSharedLocation = onRequest(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') {
    res.status(405).set('Allow', 'GET').end();
    return;
  }
  const sessionId = typeof req.query.session === 'string' ? req.query.session : '';
  const token = typeof req.query.token === 'string' ? req.query.token : '';

  if (!/^[A-Za-z0-9_-]{1,128}$/.test(sessionId) || !token) {
    res.status(400).json({ error: 'Missing session or token parameter.' });
    return;
  }

  const sessionSnap = await db.collection('live_locations').doc(sessionId).get();
  if (!sessionSnap.exists) {
    res.status(404).json({ error: 'Location sharing session not found.' });
    return;
  }

  const session = sessionSnap.data()!;
  if (session.shareToken !== token) {
    res.status(403).json({ error: 'Invalid sharing token.' });
    return;
  }

  const expiresAtMs = activeUntil(session);
  if (!expiresAtMs) {
    res.status(410).json({ error: 'This live location sharing session has expired or ended.' });
    return;
  }

  res.status(200).json({
    sessionId,
    isActive: session.isActive,
    currentLocation: session.currentLocation,
    trailCount: Array.isArray(session.trail) ? session.trail.length : 0,
    updatedAt: epochMillis(session.updatedAt) ?? epochMillis(session.currentLocation?.timestamp),
    expiresAt: expiresAtMs,
  });
});

export const notifyTripArrival = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const { tripId } = request.data as { tripId?: string };
  if (!tripId) {
    throw new HttpsError('invalid-argument', 'tripId is required.');
  }

  const tripRef = db.collection('trip_sessions').doc(tripId);
  const tripSnap = await tripRef.get();
  if (!tripSnap.exists) {
    throw new HttpsError('not-found', 'Trip session not found.');
  }

  const trip = tripSnap.data()!;
  if (trip.userId !== uid) {
    throw new HttpsError('permission-denied', 'Not authorized.');
  }

  const now = admin.firestore.Timestamp.now();
  await tripRef.update({
    status: 'arrived',
    arrivedAt: now,
    updatedAt: now,
  });

  if (trip.liveLocationSessionId) {
    await db
      .collection('live_locations')
      .doc(trip.liveLocationSessionId)
      .update({
        isActive: false,
        updatedAt: now,
      })
      .catch(() => null);
  }

  return { tripId, status: 'arrived' };
});
