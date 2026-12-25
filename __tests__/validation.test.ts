import {
  isStrongPassword,
  isValidCoordinates,
  isValidEmail,
  isValidPhoneNumber,
  normalizePhoneNumber,
} from '../utils/validation';
import { formatAlertStatus, formatCallTimer, formatCoordinates, formatDurationSeconds } from '../utils/format';

describe('AEGIS Validation & Formatting Utilities', () => {
  test('validates emails accurately', () => {
    expect(isValidEmail('ananya@aegis.app')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('user@domain')).toBe(false);
  });

  test('normalizes and validates phone numbers', () => {
    expect(normalizePhoneNumber('+91 98765-43210')).toBe('+919876543210');
    expect(isValidPhoneNumber('+91 98765 43210')).toBe(true);
    expect(isValidPhoneNumber('123')).toBe(false);
  });

  test('enforces strong password rules', () => {
    expect(isStrongPassword('short').valid).toBe(false);
    expect(isStrongPassword('alllowercase1').valid).toBe(false);
    expect(isStrongPassword('NoNumbersHere').valid).toBe(false);
    expect(isStrongPassword('AegisSafe2026').valid).toBe(true);
  });

  test('validates GPS coordinates', () => {
    expect(isValidCoordinates(19.076, 72.8777)).toBe(true);
    expect(isValidCoordinates(95, 72)).toBe(false);
    expect(isValidCoordinates(19, 190)).toBe(false);
    expect(isValidCoordinates(null, 72)).toBe(false);
  });

  test('distinguishes an unconfirmed dispatch from an empty contact list', () => {
    const empty = { total: 0, sent: 0, delivered: 0, failed: 0, pending: 0 };
    expect(formatAlertStatus(empty)).toBe('No contacts to notify');
    expect(formatAlertStatus({ ...empty, pending: 1 })).toBe('Dispatch unconfirmed');
  });

  test('reports provider acceptance and failures without claiming receipt', () => {
    const partial = { total: 3, sent: 1, delivered: 1, failed: 1, pending: 1 };
    expect(formatAlertStatus({ ...partial, accepted: 1, delivered: 0 })).toBe(formatAlertStatus(partial));
    expect(formatAlertStatus(partial)).toBe('1 of 3 accepted by provider · 1 failed · 1 pending');
  });

  test('formats coordinates, durations, and call timers', () => {
    expect(formatCoordinates(19.07609, 72.877426)).toBe('19.07609, 72.87743');
    expect(formatDurationSeconds(900)).toBe('15 min');
    expect(formatDurationSeconds(5400)).toBe('1h 30m');
    expect(formatCallTimer(65)).toBe('01:05');
  });
});
