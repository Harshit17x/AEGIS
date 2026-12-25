export interface AlertLocation {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  address: string | null;
}

export function alertLocation(data: {
  latitude?: unknown;
  longitude?: unknown;
  accuracy?: unknown;
  address?: unknown;
  locationAvailable?: unknown;
}): AlertLocation | null {
  const { latitude, longitude, accuracy, address, locationAvailable } = data;
  // Older clients used an unmarked (0, 0) as a missing position.
  if (
    locationAvailable === false ||
    (locationAvailable !== true && latitude === 0 && longitude === 0)
  )
    return null;
  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  )
    return null;
  return {
    latitude,
    longitude,
    accuracy:
      typeof accuracy === 'number' && Number.isFinite(accuracy)
        ? accuracy
        : null,
    address: typeof address === 'string' ? address : null,
  };
}

export function alertMessage(
  name: string,
  location: AlertLocation | null,
  shareUrl: string,
  shareLiveLocation: unknown,
) {
  if (shareLiveLocation !== true) {
    const body = `${name} triggered an Aegis SOS. Please contact them immediately.`;
    return { body, data: {} as Record<string, string>, sms: body };
  }
  const coordinates = location
    ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
    : null;
  const body = `${name} triggered an Aegis SOS. ${coordinates ? 'Location: ' + coordinates : 'Location unavailable.'}`;
  const data: Record<string, string> = {};
  if (location) {
    data.latitude = String(location.latitude);
    data.longitude = String(location.longitude);
    if (shareUrl) data.shareUrl = shareUrl;
  }
  const sms = data.shareUrl ? `${body} Live location: ${data.shareUrl}` : body;
  return { body, data, sms };
}
