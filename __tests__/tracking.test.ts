import { trackSession } from '../services/location/tracking';
import type { GeoPoint } from '../types';

const initial = { latitude: 1, longitude: 2 };
beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

function setup() {
  let update!: (point: GeoPoint) => void;
  const remove = jest.fn();
  const publish = jest.fn().mockResolvedValue(undefined);
  const onExpired = jest.fn();
  const onError = jest.fn();
  const stop = trackSession({
    expiresAt: Date.now() + 10000,
    initial,
    watch: async (callback) => {
      update = callback;
      return { remove };
    },
    publish,
    onExpired,
    onError,
  });
  return { stop, update, remove, publish, onExpired, onError };
}

test('expiry stops tracking even when another fix is queued', async () => {
  const tracker = setup();
  const point = { ...initial, latitude: 3 };
  tracker.update(point);
  expect(tracker.publish).toHaveBeenCalledWith(point, [initial, point]);
  await jest.advanceTimersByTimeAsync(10000);
  tracker.update(initial);
  tracker.stop();
  expect(tracker.onExpired).toHaveBeenCalledTimes(1);
  expect(tracker.remove).toHaveBeenCalledTimes(1);
  expect(tracker.publish).toHaveBeenCalledTimes(1);
});

test('stopping one session during startup releases its watcher and leaves SOS running', async () => {
  const trip = setup(),
    sos = setup();
  trip.stop();
  await Promise.resolve();
  trip.update(initial);
  sos.update(initial);
  expect(trip.remove).toHaveBeenCalledTimes(1);
  expect(trip.publish).not.toHaveBeenCalled();
  expect(sos.publish).toHaveBeenCalledTimes(1);
  sos.stop();
  expect(jest.getTimerCount()).toBe(0);
});

test('failed location writes warn and subsequent fixes can recover', async () => {
  const tracker = setup();
  tracker.publish.mockRejectedValueOnce(new Error('offline'));
  tracker.update(initial);
  await Promise.resolve();
  expect(tracker.onError).toHaveBeenCalledWith(
    expect.stringContaining('interrupted'),
  );
  tracker.update(initial);
  await Promise.resolve();
  expect(tracker.onError).toHaveBeenLastCalledWith('');
  tracker.stop();
});
