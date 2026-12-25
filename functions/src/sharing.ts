// Manual sessions originally used epoch milliseconds, SOS used Firestore timestamps.
export function epochMillis(value: unknown): number | null {
  const raw =
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof value.toMillis === 'function'
      ? value.toMillis()
      : value;
  return typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0
    ? raw
    : null;
}

export function activeUntil(
  session: { isActive?: unknown; expiresAt?: unknown },
  now = Date.now(),
) {
  const expiresAt = epochMillis(session.expiresAt);
  return session.isActive === true && expiresAt && now < expiresAt
    ? expiresAt
    : null;
}
