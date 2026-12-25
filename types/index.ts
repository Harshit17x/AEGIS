export type IncidentStatus = 'countdown' | 'active' | 'cancelled' | 'resolved';
export type TriggerMethod = 'sos_button' | 'gesture' | 'audio_guard' | 'manual';
export type NotificationStatus = 'queued' | 'sent' | 'accepted' | 'delivered' | 'failed';
export type RiskLevel = 'low' | 'moderate' | 'high' | 'elevated_caution' | 'unknown';
export type AudioSensitivity = 'low' | 'medium' | 'high';

export interface GeoPoint {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  speed?: number | null;
  heading?: number | null;
  timestamp?: number;
  address?: string | null;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  bloodGroup?: string;
  medicalNotes?: string;
  photoURL?: string;
  fcmToken?: string;
  primaryContactId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserSettings {
  userId: string;
  sosCountdownSeconds: number;
  gestureTriggerEnabled: boolean;
  gestureType: 'shake' | 'triple_tap';
  audioGuardEnabled: boolean;
  audioSensitivity: AudioSensitivity;
  distressKeywords: string[];
  threatShieldEnabled: boolean;
  movementMonitoringConsent: boolean;
  locationSharingDefaultHours: number;
  localEmergencyNumber: string;
  fakeCallDefaultName: string;
  fakeCallDefaultDelaySeconds: number;
  notificationsEnabled: boolean;
  updatedAt: number;
}

export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  phone: string;
  relationship: string;
  email?: string;
  isPrimary: boolean;
  notifySms: boolean;
  notifyPush: boolean;
  shareLiveLocation: boolean;
  fcmToken?: string;
  createdAt: number;
  updatedAt: number;
}

export interface NotificationSummary {
  total: number;
  sent: number;
  accepted?: number;
  delivered: number;
  failed: number;
  pending: number;
}

export interface EmergencyIncident {
  id: string;
  userId: string;
  status: IncidentStatus;
  triggerMethod: TriggerMethod;
  location: GeoPoint | null;
  shareExpiresAt?: number | null;
  liveLocationSessionId?: string;
  shareToken?: string;
  shareUrl?: string;
  notificationSummary: NotificationSummary;
  cancellationReason?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  cancelledAt?: number;
  resolvedAt?: number;
}

export interface LiveLocationSession {
  id: string;
  userId: string;
  incidentId?: string;
  tripId?: string;
  shareToken: string;
  shareUrl?: string;
  isActive: boolean;
  expiresAt: number;
  currentLocation: GeoPoint;
  trail: GeoPoint[];
  createdAt: number;
  updatedAt: number;
}

export interface SafetyAlert {
  id: string;
  userId: string;
  type: 'threat_shield' | 'audio_guard' | 'route_deviation' | 'sos_update';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  confidence: number;
  dataSource: string;
  limitations?: string;
  location?: GeoPoint;
  acknowledged: boolean;
  createdAt: number;
}

export interface RouteSafetyAssessment {
  status: 'assessed' | 'unavailable';
  level?: RiskLevel;
  source: string;
  confidence?: number;
  note: string;
}

export interface RouteOption {
  id: string;
  summary: string;
  distanceText: string;
  distanceMeters: number;
  durationText: string;
  durationSeconds: number;
  coordinates: Array<{ latitude: number; longitude: number }>;
  safety: RouteSafetyAssessment;
}

export interface TripSession {
  id: string;
  userId: string;
  origin: GeoPoint;
  destination: GeoPoint & { name: string };
  routeSummary: string;
  distanceMeters: number;
  durationSeconds: number;
  safetyAssessment: RouteSafetyAssessment;
  status: 'active' | 'arrived' | 'cancelled' | 'sos_escalated';
  shareToken: string;
  liveLocationSessionId?: string;
  sharedContactIds: string[];
  startedAt: number;
  estimatedArrivalAt: number;
  arrivedAt?: number;
  updatedAt: number;
}

export interface NotificationLog {
  id: string;
  incidentId: string;
  userId: string;
  contactId: string;
  contactName: string;
  channel: 'fcm' | 'sms_webhook' | 'email';
  status: NotificationStatus;
  errorMessage?: string | null;
  providerMessageId?: string | null;
  attempts: number;
  createdAt: number;
  updatedAt: number;
}

export interface RiskAnalysisResult {
  riskLevel: RiskLevel;
  dataAvailable: boolean;
  nearbyVerifiedIncidents: number;
  reason: string;
  dataSource: string;
  confidence: number;
  limitations: string;
  lastUpdated: string;
}

export interface AudioAnalysisResult {
  distressDetected: boolean;
  triggerConfirmation: boolean;
  confidence: number;
  matchedKeywords: string[];
  reason: string;
  disclaimer: string;
}

export interface FakeCallProfile {
  id: string;
  name: string;
  label: string;
  phoneNumber: string;
  avatarColor: string;
}
