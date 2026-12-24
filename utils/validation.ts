export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function normalizePhoneNumber(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function isValidPhoneNumber(phone: string): boolean {
  const normalized = normalizePhoneNumber(phone);
  const digitsOnly = normalized.replace(/\+/g, '');
  return digitsOnly.length >= 7 && digitsOnly.length <= 15;
}

export function isStrongPassword(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      message: 'Include at least one uppercase letter and one number.',
    };
  }
  return { valid: true };
}

export function isValidCoordinates(lat?: number | null, lng?: number | null): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}
