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
  status: 'accepted' | 'failed';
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
  },
): Promise<NotificationDeliveryResult> {
  const message = alertMessage(
    payload.userName,
    payload.location,
    payload.shareUrl,
    contact.shareLiveLocation,
  );
  const fcmToken =
    typeof contact.fcmToken === 'string' ? contact.fcmToken.trim() : '';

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
        status: 'accepted',
        providerMessageId: messageId,
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'FCM delivery failed';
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
  if (
    smsWebhookUrl &&
    contact.notifySms !== false &&
    typeof contact.phone === 'string'
  ) {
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

      const data = (await response.json().catch(() => ({}))) as {
        messageId?: string;
      };
      return {
        contactId,
        contactName: contact.name || 'Trusted Contact',
        channel: 'sms_webhook',
        status: 'accepted',
        providerMessageId: data.messageId || 'webhook-accepted',
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'SMS webhook request failed';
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

function linkFor(sessionId: string, token: string) {
  const project = process.env.GCLOUD_PROJECT || admin.app().options.projectId;
  const base =
    process.env.SHARE_BASE_URL ||
    (project && `https://${project}.web.app/live`);
  if (!base)
    throw new HttpsError('failed-precondition', 'Sharing is not configured.');
  const url = new URL(base);
  url.searchParams.set('session', sessionId);
  url.searchParams.set('token', token);
  return url.toString();
}

function sharingExpiry(hours: unknown) {
  const duration = Math.min(Math.max(Number(hours) || 4, 1), 24);
  return admin.firestore.Timestamp.fromMillis(Date.now() + duration * 3600000);
}

export const startLiveShare = onCall(async ({ auth, data }) => {
  if (!auth)
    throw new HttpsError('unauthenticated', 'Sign in to share your location.');
  const point = alertLocation({
    ...data?.initialLocation,
    locationAvailable: true,
  });
  if (!point)
    throw new HttpsError('invalid-argument', 'A valid location is required.');
  const ref = db.collection('live_locations').doc();
  const shareToken = generateShareToken();
  const shareUrl = linkFor(ref.id, shareToken);
  const now = admin.firestore.Timestamp.now();
  const expiresAt = sharingExpiry(data.durationHours);
  const currentLocation = { ...point, timestamp: now.toMillis() };
  const session = {
    userId: auth.uid,
    shareToken,
    isActive: true,
    expiresAt,
    currentLocation,
    trail: [currentLocation],
    createdAt: now,
    updatedAt: now,
  };
  await ref.create(session);
  return {
    ...session,
    id: ref.id,
    shareUrl,
    expiresAt: expiresAt.toMillis(),
    createdAt: now.toMillis(),
    updatedAt: now.toMillis(),
  };
});

export const triggerSOS = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      'unauthenticated',
      'Authentication is required to trigger SOS.',
    );
  }

  const uid = request.auth.uid;
  const data = request.data as TriggerSOSInput;

  if (!data || typeof data !== 'object') {
    throw new HttpsError('invalid-argument', 'SOS details are required.');
  }
  const location = alertLocation(data);
  if (
    !location &&
    data.locationAvailable !== false &&
    !(
      data.latitude === 0 &&
      data.longitude === 0 &&
      data.locationAvailable === undefined
    )
  ) {
    throw new HttpsError(
      'invalid-argument',
      'Invalid coordinates. Indicate when GPS is unavailable.',
    );
  }

  const now = admin.firestore.Timestamp.now();
  const expiresAt = sharingExpiry(data.shareDurationHours);

  const userDoc = await db.collection('users').doc(uid).get();
  const userName = userDoc.exists
    ? (userDoc.data()?.displayName as string) || 'AEGIS User'
    : 'AEGIS User';

  if (
    data.incidentId !== undefined &&
    (typeof data.incidentId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(data.incidentId))
  ) {
    throw new HttpsError('invalid-argument', 'Invalid incident ID.');
  }
  const incidentRef = data.incidentId
    ? db.collection('emergency_incidents').doc(data.incidentId)
    : db.collection('emergency_incidents').doc();

  const contactsSnap = await db
    .collection('emergency_contacts')
    .where('userId', '==', uid)
    .get();

  const allowSharing =
    location &&
    contactsSnap.docs.some((doc) => {
      const contact = doc.data();
      return (
        contact.shareLiveLocation === true &&
        (contact.notifyPush !== false || contact.notifySms !== false)
      );
    });
  const shareToken = allowSharing ? generateShareToken() : '';
  const sessionRef = allowSharing
    ? db.collection('live_locations').doc()
    : null;
  const shareUrl = sessionRef ? linkFor(sessionRef.id, shareToken) : '';
  const shareExpiresAt = sessionRef ? expiresAt.toMillis() : null;

  // Reserve the incident and its link before contacting any external provider.
  // A lost response may be retried with the same ID without duplicating alerts.
  await db.runTransaction(async (transaction) => {
    const existing = (await transaction.get(incidentRef)).data();
    if (existing) {
      if (existing.userId !== uid)
        throw new HttpsError('permission-denied', 'Not your incident.');
      if (
        existing.status !== 'active' ||
        existing.dispatchState ||
        !existing.notificationSummary?.pending ||
        existing.notificationSummary.total !== 0
      ) {
        throw new HttpsError(
          'failed-precondition',
          'Dispatch already started or incident closed. Check incident history.',
        );
      }
    }
    if (location && sessionRef) {
      const currentLocation = { ...location, timestamp: now.toMillis() };
      transaction.create(sessionRef, {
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
    transaction.set(incidentRef, {
      userId: uid,
      status: 'active',
      dispatchState: 'sending',
      triggerMethod:
        existing?.triggerMethod || data.triggerMethod || 'sos_button',
      location,
      locationAvailable: Boolean(location),
      liveLocationSessionId: sessionRef?.id ?? '',
      shareExpiresAt,
      shareToken,
      shareUrl,
      notificationSummary: {
        total: contactsSnap.size,
        sent: 0,
        accepted: 0,
        delivered: 0,
        failed: 0,
        pending: contactsSnap.size,
      },
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
  });

  const deliveryResults: NotificationDeliveryResult[] = [];
  for (const contactDoc of contactsSnap.docs) {
    if ((await incidentRef.get()).data()?.status !== 'active') break;
    const result = await dispatchContactNotification(
      contactDoc.data(),
      contactDoc.id,
      {
        userName,
        incidentId: incidentRef.id,
        shareUrl,
        location,
        title: `EMERGENCY SOS: ${userName}`,
      },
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

  const accepted = deliveryResults.filter(
    (r) => r.status === 'accepted',
  ).length;
  const failed = deliveryResults.filter((r) => r.status === 'failed').length;

  const notificationSummary = {
    total: deliveryResults.length,
    sent: accepted,
    accepted,
    delivered: 0,
    failed,
    pending: 0,
  };

  await incidentRef.update({
    dispatchState: 'complete',
    notificationSummary,
    updatedAt: admin.firestore.Timestamp.now(),
  });

  return {
    incidentId: incidentRef.id,
    liveLocationSessionId: sessionRef?.id ?? '',
    shareExpiresAt,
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
    throw new HttpsError(
      'permission-denied',
      'Not authorized to retry this incident.',
    );
  }

  if (incidentData.status !== 'active') {
    throw new HttpsError('failed-precondition', 'This incident has ended.');
  }

  if (
    incidentData.dispatchState === 'sending' ||
    incidentData.notificationSummary?.pending
  ) {
    throw new HttpsError(
      'failed-precondition',
      'No confirmed dispatch to retry yet.',
    );
  }
  const sessionId = incidentData.liveLocationSessionId;
  const session = sessionId
    ? (await db.collection('live_locations').doc(sessionId).get()).data()
    : null;
  const canShare =
    session &&
    session.userId === uid &&
    session.incidentId === incidentId &&
    session.shareToken === incidentData.shareToken &&
    activeUntil(session);

  const failedLogsSnap = await db
    .collection('notification_logs')
    .where('incidentId', '==', incidentId)
    .where('status', '==', 'failed')
    .get();

  const userDoc = await db.collection('users').doc(uid).get();
  const userName = userDoc.exists
    ? (userDoc.data()?.displayName as string) || 'AEGIS User'
    : 'AEGIS User';

  let newlyAccepted = 0;
  const now = admin.firestore.Timestamp.now();

  for (const logDoc of failedLogsSnap.docs) {
    const logData = logDoc.data();
    const contactSnap = await db
      .collection('emergency_contacts')
      .doc(logData.contactId)
      .get();

    if (!contactSnap.exists || contactSnap.data()?.userId !== uid) continue;
    const claimed = await db.runTransaction(async (transaction) => {
      const incident = (await transaction.get(incidentRef)).data();
      const log = (await transaction.get(logDoc.ref)).data();
      if (
        incident?.status !== 'active' ||
        log?.status !== 'failed' ||
        log.userId !== uid
      )
        return false;
      transaction.update(logDoc.ref, { status: 'queued', updatedAt: now });
      return true;
    });
    if (!claimed) continue;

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
      },
    );

    if (result.status === 'accepted') {
      newlyAccepted++;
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

  let accepted = 0;
  let failed = 0;
  allLogsSnap.forEach((doc) => {
    // Legacy records used "delivered" for the provider's acknowledgement.
    if (doc.data().status === 'accepted' || doc.data().status === 'delivered')
      accepted++;
    else if (doc.data().status === 'failed') failed++;
  });

  const notificationSummary = {
    total: allLogsSnap.size,
    sent: accepted,
    accepted,
    delivered: 0,
    failed,
    pending: allLogsSnap.size - accepted - failed,
  };

  await incidentRef.update({
    notificationSummary,
    updatedAt: now,
  });

  return {
    incidentId,
    newlyAccepted,
    notificationSummary,
  };
});

// Read both documents before writing so a close cannot leave a usable link.
async function finishSession(
  uid: string,
  id: string,
  status: 'cancelled' | 'resolved' | 'arrived',
  reason?: string,
) {
  if (typeof id !== 'string' || !id || id.includes('/')) {
    throw new HttpsError('invalid-argument', 'A valid record ID is required.');
  }
  const isTrip = status === 'arrived';
  const ref = db
    .collection(isTrip ? 'trip_sessions' : 'emergency_incidents')
    .doc(id);
  await db.runTransaction(async (transaction) => {
    const record = (await transaction.get(ref)).data();
    if (!record) throw new HttpsError('not-found', 'Record not found.');
    if (record.userId !== uid)
      throw new HttpsError('permission-denied', 'Not your record.');
    if (record.status !== 'active' && record.status !== status) {
      throw new HttpsError(
        'failed-precondition',
        'This record has already been closed.',
      );
    }
    const now = admin.firestore.Timestamp.now();
    if (record.liveLocationSessionId) {
      const sessionRef = db
        .collection('live_locations')
        .doc(record.liveLocationSessionId);
      const session = (await transaction.get(sessionRef)).data();
      if (session) {
        if (
          session.userId !== uid ||
          (isTrip ? session.incidentId : session.incidentId !== id)
        ) {
          throw new HttpsError(
            'permission-denied',
            'The linked session does not match.',
          );
        }
        transaction.update(sessionRef, { isActive: false, updatedAt: now });
      }
    }
    if (record.status === 'active') {
      transaction.update(ref, {
        status,
        [status + 'At']: now,
        ...(status === 'cancelled'
          ? { cancellationReason: reason || 'False alarm' }
          : {}),
        updatedAt: now,
      });
    }
  });
}

export const cancelSOS = onCall(async ({ auth, data }) => {
  if (!auth)
    throw new HttpsError('unauthenticated', 'Authentication required.');
  await finishSession(auth.uid, data?.incidentId, 'cancelled', data?.reason);
  return { incidentId: data.incidentId, status: 'cancelled' };
});

export const resolveSOS = onCall(async ({ auth, data }) => {
  if (!auth)
    throw new HttpsError('unauthenticated', 'Authentication required.');
  await finishSession(auth.uid, data?.incidentId, 'resolved');
  return { incidentId: data.incidentId, status: 'resolved' };
});

// Both the legacy HTTP reader and the app viewer enforce the same link checks.
async function readShare(sessionId: unknown, token: unknown) {
  if (
    typeof sessionId !== 'string' ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(sessionId) ||
    typeof token !== 'string' ||
    !token
  ) {
    throw new HttpsError(
      'invalid-argument',
      'A valid session and token are required.',
    );
  }
  const session = (
    await db.collection('live_locations').doc(sessionId).get()
  ).data();
  if (!session) throw new HttpsError('not-found', 'Session not found.');
  if (session.shareToken !== token) {
    throw new HttpsError('permission-denied', 'Invalid sharing link.');
  }
  if (session.incidentId) {
    const incident = (
      await db.collection('emergency_incidents').doc(session.incidentId).get()
    ).data();
    if (
      !incident ||
      incident.status !== 'active' ||
      incident.userId !== session.userId ||
      incident.liveLocationSessionId !== sessionId
    ) {
      throw new HttpsError('failed-precondition', 'This incident has ended.');
    }
  }
  const expiresAt = activeUntil(session);
  const point = alertLocation({
    ...session.currentLocation,
    locationAvailable: true,
  });
  if (!expiresAt || !point) {
    throw new HttpsError(
      'failed-precondition',
      'This session has expired or ended.',
    );
  }
  const { latitude, longitude, accuracy } = point;
  return {
    sessionId,
    isActive: true,
    expiresAt,
    currentLocation: {
      latitude,
      longitude,
      accuracy,
      timestamp: epochMillis(session.currentLocation.timestamp),
    },
    trailCount: Array.isArray(session.trail) ? session.trail.length : 0,
    updatedAt:
      epochMillis(session.updatedAt) ??
      epochMillis(session.currentLocation.timestamp),
  };
}

// The callable passes the token in the request body and supports a signed-out browser.
export const viewLiveShare = onCall(({ data }) =>
  readShare(data?.session, data?.token),
);

export const getSharedLocation = onRequest(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') {
    res.status(405).set('Allow', 'GET').end();
    return;
  }
  try {
    res.status(200).json(await readShare(req.query.session, req.query.token));
  } catch (err) {
    if (!(err instanceof HttpsError)) throw err;
    const status =
      err.code === 'failed-precondition' ? 410 : err.httpErrorCode.status;
    res.status(status).json({ error: err.message });
  }
});

export const notifyTripArrival = onCall(async ({ auth, data }) => {
  if (!auth)
    throw new HttpsError('unauthenticated', 'Authentication required.');
  await finishSession(auth.uid, data?.tripId, 'arrived');
  return { tripId: data.tripId, status: 'arrived' };
});
