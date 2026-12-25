import * as Location from 'expo-location';
import { AppConfig, isGoogleMapsConfigured } from '../../constants/config';
import { isValidCoordinates } from '../../utils/validation';
import { GeoPoint, RouteOption } from '../../types';

export async function requestLocationPermission(): Promise<{
  foreground: boolean;
  background: boolean;
}> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    return { foreground: false, background: false };
  }
  const bg = await Location.requestBackgroundPermissionsAsync().catch(() => ({
    status: 'denied',
  }));
  return {
    foreground: true,
    background: bg.status === 'granted',
  };
}

// A permission prompt, stalled GPS or reverse geocoder must not hold up dispatch.
export async function getSOSLocation(timeoutMs = 5000): Promise<GeoPoint | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const point = await Promise.race([
      getCurrentLocation(false),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
    return point && isValidCoordinates(point.latitude, point.longitude) ? point : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getCurrentLocation(lookupAddress = true): Promise<GeoPoint> {
  const { status } = await Location.getForegroundPermissionsAsync();
  if (status !== 'granted') {
    const req = await Location.requestForegroundPermissionsAsync();
    if (req.status !== 'granted') {
      throw new Error('Location permission denied. Enable GPS in Privacy & Permissions.');
    }
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  let address: string | null = null;
  if (lookupAddress) {
    try {
      const [geo] = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      if (geo) {
        address = [geo.name, geo.street, geo.city, geo.region]
          .filter(Boolean)
          .join(', ');
      }
    } catch {
      address = null;
    }
  }

  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracy: pos.coords.accuracy,
    speed: pos.coords.speed,
    heading: pos.coords.heading,
    timestamp: pos.timestamp,
    address,
  };
}

export async function watchLocationUpdates(
  onUpdate: (point: GeoPoint) => void,
  onError?: () => void
): Promise<Location.LocationSubscription> {
  return Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 5000,
      distanceInterval: 5,
    },
    (pos) => {
      onUpdate({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        speed: pos.coords.speed,
        heading: pos.coords.heading,
        timestamp: pos.timestamp,
      });
    },
    onError
  );
}

// Decodes Google Maps encoded polyline string into lat/lng coordinates
export function decodePolyline(
  encoded: string
): { latitude: number; longitude: number }[] {
  const points: { latitude: number; longitude: number }[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const dLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const dLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dLng;

    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return points;
}

export async function fetchSafeRoutes(params: {
  origin: GeoPoint;
  destinationQuery: string;
}): Promise<{
  destination: GeoPoint & { name: string };
  routes: RouteOption[];
}> {
  if (!isGoogleMapsConfigured()) {
    throw new Error(
      'Google Maps API key is not configured. Add EXPO_PUBLIC_GOOGLE_MAPS_API_KEY to .env.'
    );
  }

  const key = AppConfig.googleMapsApiKey;
  const originParam = `${params.origin.latitude},${params.origin.longitude}`;
  const destParam = encodeURIComponent(params.destinationQuery.trim());

  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${originParam}&destination=${destParam}&alternatives=true&mode=walking&key=${key}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google Directions API error (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (data.status !== 'OK' || !Array.isArray(data.routes) || data.routes.length === 0) {
    throw new Error(data.error_message || `No routes found (${data.status}).`);
  }

  const firstLeg = data.routes[0].legs[0];
  const destination: GeoPoint & { name: string } = {
    latitude: firstLeg.end_location.lat,
    longitude: firstLeg.end_location.lng,
    name: firstLeg.end_address || params.destinationQuery,
  };

  const routes: RouteOption[] = data.routes.map((r: any, idx: number) => {
    const leg = r.legs[0];
    return {
      id: `route-${idx}`,
      summary: r.summary || `Route Option ${idx + 1}`,
      distanceText: leg.distance?.text || '—',
      distanceMeters: leg.distance?.value || 0,
      durationText: leg.duration?.text || '—',
      durationSeconds: leg.duration?.value || 0,
      coordinates: decodePolyline(r.overview_polyline.points),
      safety: {
        status: 'unavailable',
        source: 'No verified local crime dataset configured',
        note: 'Safety score unavailable: no verified municipal incident feed is connected for this corridor.',
      },
    };
  });

  return { destination, routes };
}
