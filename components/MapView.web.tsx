import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppConfig } from '../constants/config';
import { Colors, Radii, Spacing } from '../constants/theme';
import { formatCoordinates } from '../utils/format';
import {
  AegisMapViewProps,
  AegisMarkerProps,
  AegisPolylineProps,
} from './MapView.types';

export const PROVIDER_GOOGLE = 'google';

export function Marker(_props: AegisMarkerProps) {
  // Rendered via parent MapView on web
  return null;
}

export function Polyline(_props: AegisPolylineProps) {
  // Rendered via parent MapView on web
  return null;
}

function deltaToZoom(latitudeDelta?: number): number {
  if (!latitudeDelta || latitudeDelta <= 0) return 15;
  const zoom = Math.round(Math.log2(360 / latitudeDelta));
  return Math.max(4, Math.min(18, zoom));
}

export default function MapView(props: AegisMapViewProps) {
  const activeRegion = props.region || props.initialRegion;
  const markers: AegisMarkerProps[] = [];
  const polylines: AegisPolylineProps[] = [];

  React.Children.forEach(props.children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === Marker) {
      markers.push(child.props as AegisMarkerProps);
    } else if (child.type === Polyline) {
      polylines.push(child.props as AegisPolylineProps);
    }
  });

  const center = activeRegion || markers[0]?.coordinate;
  const originMarker = markers[0];
  const destMarker = markers.length > 1 ? markers[markers.length - 1] : null;
  const zoom = deltaToZoom(activeRegion?.latitudeDelta);

  const openExternalMaps = () => {
    if (!center) return;
    const url = destMarker
      ? `https://www.google.com/maps/dir/?api=1&origin=${originMarker.coordinate.latitude},${originMarker.coordinate.longitude}&destination=${destMarker.coordinate.latitude},${destMarker.coordinate.longitude}&travelmode=walking`
      : `https://www.google.com/maps/search/?api=1&query=${center.latitude},${center.longitude}`;
    Linking.openURL(url).catch(() => null);
  };

  let iframeSrc = '';
  if (center) {
    if (destMarker && AppConfig.googleMapsApiKey) {
      iframeSrc = `https://www.google.com/maps/embed/v1/directions?key=${AppConfig.googleMapsApiKey}&origin=${originMarker.coordinate.latitude},${originMarker.coordinate.longitude}&destination=${destMarker.coordinate.latitude},${destMarker.coordinate.longitude}&mode=walking`;
    } else {
      iframeSrc = `https://maps.google.com/maps?q=${center.latitude},${center.longitude}&z=${zoom}&output=embed`;
    }
  }

  return (
    <View style={[styles.container, props.style]}>
      {center ? (
        <>
          <View style={styles.iframeWrap}>
            {React.createElement('iframe', {
              title: 'AEGIS Interactive Web Map',
              src: iframeSrc,
              style: {
                border: 0,
                width: '100%',
                height: '100%',
                backgroundColor: Colors.surface,
              },
              loading: 'lazy',
              referrerPolicy: 'no-referrer-when-downgrade',
            })}
          </View>

          <View style={styles.overlayBar}>
            <View style={styles.overlayInfo}>
              <Ionicons name="location" size={14} color={Colors.aiCyan} />
              <Text style={styles.coordText} numberOfLines={1}>
                {formatCoordinates(center.latitude, center.longitude)}
                {markers.length > 0 ? ` • ${markers.length} marker(s)` : ''}
                {polylines.length > 0
                  ? ` • Route (${polylines[0].coordinates.length} pts)`
                  : ''}
              </Text>
            </View>
            <Pressable
              onPress={openExternalMaps}
              style={styles.externalBtn}
              accessibilityRole="button"
              accessibilityLabel="Open in Google Maps"
            >
              <Text style={styles.externalText}>Open Map</Text>
              <Ionicons name="open-outline" size={12} color={Colors.onAccent} />
            </Pressable>
          </View>
        </>
      ) : (
        <View style={styles.empty}>
          <Ionicons name="map-outline" size={32} color={Colors.textMuted} />
          <Text style={styles.emptyText}>Waiting for GPS coordinates...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    position: 'relative',
  },
  iframeWrap: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlayBar: {
    position: 'absolute',
    left: Spacing.sm,
    right: Spacing.sm,
    bottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 6,
  },
  overlayInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  coordText: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  externalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.aiBlue,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  externalText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
});
