import type { GeoPoint } from '../../types';
import { isValidCoordinates } from '../../utils/validation';

interface Tracker {
  expiresAt: number;
  initial: GeoPoint;
  watch: (
    onPoint: (point: GeoPoint) => void,
    onError: () => void,
  ) => Promise<{ remove: () => void }>;
  publish: (point: GeoPoint, trail: GeoPoint[]) => Promise<void>;
  onExpired: () => void;
  onError: (message: string) => void;
}

// Each session owns its subscription so stopping a trip never disables SOS.
export function trackSession({
  expiresAt,
  initial,
  watch,
  publish,
  onExpired,
  onError,
}: Tracker) {
  let stopped = false;
  let subscription: { remove: () => void } | undefined;
  let trail = [initial];
  let timer: ReturnType<typeof setTimeout> | undefined;
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    subscription?.remove();
  }
  function expire() {
    if (stopped) return;
    stop();
    onExpired();
  }
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    expire();
    return stop;
  }
  timer = setTimeout(expire, expiresAt - Date.now());
  const warn = () => {
    if (!stopped)
      onError('Updates interrupted. The link may show an older location.');
  };
  void watch((point) => {
    if (stopped) return;
    if (Date.now() >= expiresAt) return expire();
    if (!isValidCoordinates(point.latitude, point.longitude)) return warn();
    trail = [...trail.slice(-49), point];
    void publish(point, trail).then(() => {
      if (!stopped) onError('');
    }, warn);
  }, warn).then((sub) => {
    if (stopped) sub.remove();
    else subscription = sub;
  }, warn);
  return stop;
}
