// Run through the local Firestore emulator only. SMS never leaves this process.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { initializeApp, deleteApp } = require('firebase/app');
const {
  getFirestore,
  collection,
  where,
  query,
  getDocs,
  orderBy,
  connectFirestoreEmulator,
  doc,
  setDoc,
  updateDoc,
  writeBatch,
  setLogLevel,
} = require('firebase/firestore');
const admin = require('firebase-admin');
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host || '', /^(127\.0\.0\.1|localhost):\d+$/);
process.env.GCLOUD_PROJECT = 'demo-aegis-ui';
process.env.SMS_WEBHOOK_URL = 'https://sms.invalid';
delete process.env.SMS_WEBHOOK_SECRET;
const api = require('../lib/index.js');
const db = admin.firestore();
const uid = randomUUID();
const client = initializeApp({ projectId: process.env.GCLOUD_PROJECT });
const store = getFirestore(client);
connectFirestoreEmulator(
  store,
  host.split(':')[0],
  Number(host.split(':')[1]),
  { mockUserToken: { sub: uid } },
);
setLogLevel('silent');
const call = (handler, data, user = uid) =>
  handler.run({ auth: { uid: user }, data });
const point = { latitude: 27.25, longitude: 74.5 };
const messages = [];
let rejectSMS = false;
const originalFetch = global.fetch;
global.fetch = async (url, options) => {
  if (url !== process.env.SMS_WEBHOOK_URL) return originalFetch(url, options);
  messages.push(JSON.parse(options.body).message);
  return new Response('{}', { status: rejectSMS ? 503 : 200 });
};
after(async () => {
  global.fetch = originalFetch;
  await deleteApp(client);
  await admin.app().delete();
});
async function read(session, token) {
  const res = {
    set() {
      return this;
    },
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  await api.getSharedLocation(
    { method: 'GET', headers: {}, query: { session, token } },
    res,
  );
  return res;
}
async function contact(userId, shareLiveLocation) {
  return db.collection('emergency_contacts').add({
    userId,
    name: 'Example',
    phone: '0000000000',
    notifySms: true,
    notifyPush: false,
    shareLiveLocation,
  });
}

test('offline incident can be recorded with no GPS, but an invalid pair cannot', async () => {
  const incident = doc(store, 'emergency_incidents', randomUUID());
  await setDoc(incident, { userId: uid, status: 'active', location: null });
  await updateDoc(incident, { status: 'cancelled' });
  await assert.rejects(
    setDoc(doc(store, 'emergency_incidents', randomUUID()), {
      userId: uid,
      status: 'active',
      location: { latitude: 100, longitude: 1 },
    }),
    { code: 'permission-denied' },
  );
});

test('missing GPS still sends SOS without creating a session', async () => {
  const user = randomUUID();
  await contact(user, true);
  const result = await call(
    api.triggerSOS,
    { locationAvailable: false, latitude: null, longitude: null },
    user,
  );
  assert.equal(result.notificationSummary.accepted, 1);
  assert.equal(result.notificationSummary.delivered, 0);
  assert.equal(result.deliveryResults[0].status, 'accepted');
  assert.equal(result.shareUrl, '');
  assert.match(messages.at(-1), /Location unavailable/);
  assert.doesNotMatch(messages.at(-1), /0\.00000|token=/);
});

test('initial dispatch and retries use current contact permission', async () => {
  const user = randomUUID();
  const target = await contact(user, true);
  rejectSMS = true;
  const result = await call(api.triggerSOS, point, user);
  rejectSMS = false;
  assert.equal(result.notificationSummary.failed, 1);
  assert.ok(messages.at(-1).includes(result.shareUrl));
  await target.update({ shareLiveLocation: false });
  const response = await call(
    api.retryIncidentNotifications,
    { incidentId: result.incidentId },
    user,
  );
  assert.equal(response.newlyAccepted, 1);
  assert.doesNotMatch(messages.at(-1), /27\.25|74\.5|token=/);
  const redacted = await call(api.triggerSOS, point, user);
  assert.equal(redacted.shareUrl, '');
  assert.doesNotMatch(messages.at(-1), /27\.25|74\.5|token=/);
});

for (const method of ['cancelSOS', 'resolveSOS']) {
  test(
    method + ' revokes a working link and prevents further updates',
    async () => {
      await contact(uid, true);
      const {
        incidentId,
        liveLocationSessionId: id,
        shareToken: token,
      } = await call(api.triggerSOS, point);
      const session = doc(store, 'live_locations', id);
      assert.equal((await read(id, token)).code, 200);
      assert.equal((await read(id, 'invalid')).code, 403);
      await updateDoc(session, { currentLocation: { ...point, latitude: 28 } });
      assert.equal((await read(id, token)).body.currentLocation.latitude, 28);
      await assert.rejects(call(api[method], { incidentId }, 'other'), {
        code: 'permission-denied',
      });
      await call(api[method], { incidentId });
      assert.equal((await read(id, token)).code, 410);
      await assert.rejects(updateDoc(session, { currentLocation: point }), {
        code: 'permission-denied',
      });
      await assert.rejects(updateDoc(session, { isActive: true }), {
        code: 'permission-denied',
      });
      await assert.rejects(
        call(api.retryIncidentNotifications, { incidentId }),
        { code: 'failed-precondition' },
      );
    },
  );
}

test('client fallback must close the incident and its session together', async () => {
  await contact(uid, true);
  const {
    incidentId,
    liveLocationSessionId: id,
    shareToken: token,
  } = await call(api.triggerSOS, point);
  const incident = doc(store, 'emergency_incidents', incidentId);
  await assert.rejects(updateDoc(incident, { status: 'resolved' }), {
    code: 'permission-denied',
  });
  const batch = writeBatch(store);
  batch.update(incident, { status: 'resolved' });
  batch.update(doc(store, 'live_locations', id), { isActive: false });
  await batch.commit();
  assert.equal((await read(id, token)).code, 410);
});

test('manual links have server-generated tokens, bounded expiry and revocation', async () => {
  const result = await call(api.startLiveShare, {
    initialLocation: point,
    durationHours: 99,
  });
  assert.equal(result.userId, uid);
  assert.ok(Math.abs(result.expiresAt - result.createdAt - 86400000) < 1000);
  assert.match(result.shareToken, /^[0-9a-f]{48}$/);
  const url = new URL(result.shareUrl);
  assert.equal(url.searchParams.get('session'), result.id);
  const view = await read(result.id, url.searchParams.get('token'));
  assert.equal(view.code, 200);
  assert.equal(view.body.expiresAt, result.expiresAt);
  await updateDoc(doc(store, 'live_locations', result.id), { isActive: false });
  assert.equal((await read(result.id, result.shareToken)).code, 410);
});

test('legacy manual sessions return their actual last update and reject expiry', async () => {
  const timestamp = Date.now() - 5000;
  const ref = await db.collection('live_locations').add({
    userId: uid,
    shareToken: 'local',
    isActive: true,
    expiresAt: Date.now() + 50000,
    currentLocation: point,
    updatedAt: timestamp,
  });
  const response = await read(ref.id, 'local');
  assert.equal(response.body.updatedAt, timestamp);
  await ref.update({ expiresAt: timestamp });
  assert.equal((await read(ref.id, 'local')).code, 410);
});

test('an unconfirmed incident retries once under the same ID and cannot be reopened', async () => {
  const user = randomUUID();
  await contact(user, true);
  const ref = await db.collection('emergency_incidents').add({
    userId: user,
    status: 'active',
    location: null,
    notificationSummary: { total: 0, pending: 1 },
  });
  const incidentId = ref.id;
  await assert.rejects(
    call(api.retryIncidentNotifications, { incidentId }, user),
    { code: 'failed-precondition' },
  );
  const count = messages.length;
  const result = await call(api.triggerSOS, { incidentId, ...point }, user);
  assert.equal(result.incidentId, incidentId);
  await assert.rejects(call(api.triggerSOS, { incidentId, ...point }, user), {
    code: 'failed-precondition',
  });
  assert.equal(messages.length, count + 1);
  await call(api.resolveSOS, { incidentId }, user);
  await assert.rejects(call(api.triggerSOS, { incidentId, ...point }, user), {
    code: 'failed-precondition',
  });
});

test('the notification history query is authorized for its owner', async () => {
  await contact(uid, true);
  const { incidentId } = await call(api.triggerSOS, point);
  const logs = await getDocs(
    query(
      collection(store, 'notification_logs'),
      where('userId', '==', uid),
      where('incidentId', '==', incidentId),
      orderBy('createdAt', 'desc'),
    ),
  );
  assert.ok(logs.size > 0);
  assert.ok(logs.docs.every((log) => log.data().userId === uid));
});

test('a signed-out viewer sees only an active shared position and loses access on stop', async () => {
  const result = await call(api.startLiveShare, {
    initialLocation: point,
    durationHours: 1,
  });
  const data = { session: result.id, token: result.shareToken };
  const view = await api.viewLiveShare.run({ data });
  assert.equal(view.currentLocation.longitude, point.longitude);
  assert.equal(view.userId, undefined);
  assert.equal(view.shareToken, undefined);
  assert.equal(view.trail, undefined);
  await assert.rejects(
    api.viewLiveShare.run({ data: { ...data, token: 'invalid' } }),
    { code: 'permission-denied' },
  );
  await updateDoc(doc(store, 'live_locations', result.id), { isActive: false });
  await assert.rejects(api.viewLiveShare.run({ data }), {
    code: 'failed-precondition',
  });
});

test('arrival revokes only the link belonging to that trip', async () => {
  const first = await call(api.startLiveShare, { initialLocation: point });
  const later = await call(api.startLiveShare, { initialLocation: point });
  const trip = await db
    .collection('trip_sessions')
    .add({ userId: uid, status: 'active', liveLocationSessionId: first.id });
  await call(api.notifyTripArrival, { tripId: trip.id });
  assert.equal((await read(first.id, first.shareToken)).code, 410);
  assert.equal((await read(later.id, later.shareToken)).code, 200);
});
