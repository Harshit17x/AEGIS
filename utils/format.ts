import type { NotificationSummary } from '../types';

export function formatTimestamp(ms?: number | null): string {
  if (!ms) return '—';
  const date = new Date(ms);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(ms?: number | null): string {
  if (!ms) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function formatDurationSeconds(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

export function formatCallTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Older summaries used "delivered" when a provider accepted the message.
export function acceptedCount(summary: NotificationSummary) {
  return summary.accepted ?? summary.delivered;
}

export function formatAlertStatus(summary: NotificationSummary): string {
  const { total, failed, pending } = summary;
  if (!total) return pending ? 'Dispatch unconfirmed' : 'No contacts to notify';
  return [
    `${acceptedCount(summary)} of ${total} accepted by provider`,
    failed ? `${failed} failed` : null,
    pending ? `${pending} pending` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
