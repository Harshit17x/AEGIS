export const AppConfig = {
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
  },
  googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  functionsUrl: process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_URL || '',
  aiBackendUrl: process.env.EXPO_PUBLIC_AI_BACKEND_URL || 'http://10.0.2.2:8000',
  shareBaseUrl: process.env.EXPO_PUBLIC_SHARE_BASE_URL || 'https://aegis-safety.web.app/live',
  defaultEmergencyNumber: process.env.EXPO_PUBLIC_DEFAULT_EMERGENCY_NUMBER || '112',
} as const;

export function isFirebaseConfigured(): boolean {
  const { apiKey, projectId, appId } = AppConfig.firebase;
  return Boolean(apiKey && projectId && appId);
}

export function isGoogleMapsConfigured(): boolean {
  return Boolean(AppConfig.googleMapsApiKey);
}
