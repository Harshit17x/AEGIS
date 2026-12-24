import {
  isStrongPassword,
  isValidCoordinates,
  isValidEmail,
  isValidPhoneNumber,
  normalizePhoneNumber,
} from '../utils/validation';
import { formatCallTimer, formatCoordinates, formatDurationSeconds } from '../utils/format';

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

  test('formats coordinates, durations, and call timers', () => {
    expect(formatCoordinates(19.07609, 72.877426)).toBe('19.07609, 72.87743');
    expect(formatDurationSeconds(900)).toBe('15 min');
    expect(formatDurationSeconds(5400)).toBe('1h 30m');
    expect(formatCallTimer(65)).toBe('01:05');
  });
});
