import { activeUntil, epochMillis } from '../functions/src/sharing';

const expires = 1750000000000;
test.each([expires, { toMillis: () => expires }])(
  'reads legacy and Firestore dates and expires at the exact boundary',
  (expiresAt) => {
    const session = { isActive: true, expiresAt };
    expect(epochMillis(expiresAt)).toBe(expires);
    expect(activeUntil(session, expires - 1)).toBe(expires);
    expect(activeUntil(session, expires)).toBeNull();
    expect(activeUntil(session, expires + 1)).toBeNull();
    expect(
      activeUntil({ ...session, isActive: false }, expires - 1),
    ).toBeNull();
  },
);
test.each([NaN, Infinity, -1, null, undefined, '2030', {}, { toMillis: 4 }])(
  'malformed expiry %s cannot allow access',
  (expiresAt) => {
    expect(activeUntil({ isActive: true, expiresAt }, 1)).toBeNull();
  },
);
