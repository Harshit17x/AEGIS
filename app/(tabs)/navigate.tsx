import { httpsCallable } from 'firebase/functions';
import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
} from '../../components/MapView';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { isGoogleMapsConfigured } from '../../constants/config';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import { getFirebaseServices } from '../../services/firebase/client';
import {
  createTripSession,
  updateTripStatus,
} from '../../services/firebase/firestore';
import { fetchSafeRoutes } from '../../services/location/locationService';
import { sendLocalSafetyNotification } from '../../services/notifications/notificationService';
import { GeoPoint, RouteOption } from '../../types';

export default function SafeRouteNavigationScreen() {
  const { user, settings } = useAuth();
  const {
    currentLocation,
    contacts,
    refreshLocation,
    startLiveSharing,
    stopLiveSharing,
  } = useSafety();

  const [destinationQuery, setDestinationQuery] = useState('');
  const [destination, setDestination] = useState<
    (GeoPoint & { name: string }) | null
  >(null);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const configured = isGoogleMapsConfigured();
  const [searchError, setSearchError] = useState('');

  const handleSearchRoutes = async () => {
    if (!destinationQuery.trim()) {
      setSearchError('Enter a destination address or landmark.');
      return;
    }
    setSearchError('');
    setLoading(true);
    try {
      const origin = currentLocation || (await refreshLocation());
      if (!origin) {
        setSearchError('Enable location access to plan a route.');
        return;
      }
      const res = await fetchSafeRoutes({
        origin,
        destinationQuery,
      });
      setDestination(res.destination);
      setRoutes(res.routes);
      setSelectedRouteId(res.routes[0]?.id || null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Could not fetch routes.';
      setSearchError(msg);
    } finally {
      setLoading(false);
    }
  };

  const selectedRoute =
    routes.find((r) => r.id === selectedRouteId) || routes[0];

  const handleStartTrip = async () => {
    if (!user || !currentLocation || !destination || !selectedRoute) return;
    setLoading(true);
    try {
      const session = await startLiveSharing(
        settings.locationSharingDefaultHours,
      );
      const now = Date.now();
      const tripId = await createTripSession({
        userId: user.uid,
        origin: currentLocation,
        destination,
        routeSummary: selectedRoute.summary,
        distanceMeters: selectedRoute.distanceMeters,
        durationSeconds: selectedRoute.durationSeconds,
        safetyAssessment: selectedRoute.safety,
        status: 'active',
        shareToken: session.shareToken,
        liveLocationSessionId: session.id,
        sharedContactIds: contacts
          .filter((c) => c.shareLiveLocation)
          .map((c) => c.id),
        startedAt: now,
        estimatedArrivalAt: now + selectedRoute.durationSeconds * 1000,
        updatedAt: now,
      });
      setActiveTripId(tripId);
      await sendLocalSafetyNotification(
        'Safe Trip Started',
        `Live tracking active toward ${destination.name}.`,
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start trip.';
      Alert.alert('Trip Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkArrived = async () => {
    if (!activeTripId) return;
    setLoading(true);
    try {
      const { functions } = getFirebaseServices();
      if (functions) {
        await httpsCallable(
          functions,
          'notifyTripArrival',
        )({ tripId: activeTripId }).catch(() =>
          updateTripStatus(activeTripId, 'arrived'),
        );
      } else {
        await updateTripStatus(activeTripId, 'arrived');
      }
      await stopLiveSharing();
      setActiveTripId(null);
      await sendLocalSafetyNotification(
        'Arrived Safely',
        'Your trip has been marked arrived and live sharing stopped.',
      );
      Alert.alert(
        'Arrived Safely',
        'Trip completed and live location sharing stopped.',
      );
    } finally {
      setLoading(false);
    }
  };

  const primaryContact = contacts.find((c) => c.isPrimary) || contacts[0];

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Plan a route</Text>
        <StatusBadge
          label={
            activeTripId ? 'Trip active' : configured ? 'Ready' : 'Unavailable'
          }
          tone={activeTripId ? 'safe' : 'neutral'}
        />
      </View>

      {!configured ? (
        <GlassCard accent="warning">
          <Text style={styles.warnTitle}>Directions unavailable</Text>
          <Text style={styles.warnText}>
            Google Maps is not connected in this preview.
          </Text>
        </GlassCard>
      ) : null}

      <GlassCard style={styles.searchCard}>
        <AegisInput
          label="Destination"
          placeholder="Search for an address or place"
          editable={configured}
          value={destinationQuery}
          onChangeText={setDestinationQuery}
          icon="search"
        />
        {searchError ? (
          <Text accessibilityRole="alert" style={styles.warnTitle}>
            {searchError}
          </Text>
        ) : null}
        <AegisButton
          title="Find routes"
          disabled={!configured}
          onPress={handleSearchRoutes}
          loading={loading}
          icon="navigate"
        />
      </GlassCard>

      {currentLocation ? (
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
              latitudeDelta: 0.02,
              longitudeDelta: 0.02,
            }}
            showsUserLocation
          >
            <Marker
              coordinate={{
                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
              }}
              title="Your Location"
            />
            {destination ? (
              <Marker
                coordinate={{
                  latitude: destination.latitude,
                  longitude: destination.longitude,
                }}
                title={destination.name}
                pinColor={Colors.aiPurple}
              />
            ) : null}
            {selectedRoute ? (
              <Polyline
                coordinates={selectedRoute.coordinates}
                strokeColor={Colors.aiCyan}
                strokeWidth={4}
              />
            ) : null}
          </MapView>
        </View>
      ) : null}

      {routes.map((route) => {
        const isSelected = route.id === selectedRoute?.id;
        return (
          <Pressable
            key={route.id}
            onPress={() => setSelectedRouteId(route.id)}
          >
            <GlassCard
              accent={isSelected ? 'ai' : 'default'}
              style={styles.routeCard}
            >
              <View style={styles.routeHeader}>
                <Text style={styles.routeTitle}>{route.summary}</Text>
                <Text style={styles.routeEta}>{route.durationText}</Text>
              </View>
              <Text style={styles.routeMeta}>
                Distance: {route.distanceText} • Safety Data:{' '}
                {route.safety.status === 'unavailable'
                  ? 'Unavailable (no verified local dataset)'
                  : route.safety.level}
              </Text>
              <Text style={styles.routeNote}>{route.safety.note}</Text>
            </GlassCard>
          </Pressable>
        );
      })}

      {selectedRoute && !activeTripId ? (
        <AegisButton
          title="Start Trip & Share Live Location"
          onPress={handleStartTrip}
          loading={loading}
          variant="ai"
          icon="shield-checkmark"
        />
      ) : null}

      {activeTripId ? (
        <AegisButton
          title="Mark Arrived & Stop Sharing"
          onPress={handleMarkArrived}
          loading={loading}
          variant="primary"
          icon="checkmark-circle"
        />
      ) : null}

      {primaryContact ? (
        <AegisButton
          title={`Call Primary Contact (${primaryContact.name})`}
          onPress={() => Linking.openURL(`tel:${primaryContact.phone}`)}
          variant="secondary"
          icon="call"
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    flexShrink: 1,
    ...Typography.h1,
  },
  warnTitle: {
    ...Typography.h3,
    color: Colors.warning,
    marginBottom: 4,
  },
  warnText: {
    ...Typography.caption,
    lineHeight: 17,
  },
  searchCard: {
    gap: Spacing.sm,
  },
  mapContainer: {
    height: 230,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  map: {
    flex: 1,
  },
  routeCard: {
    gap: 6,
  },
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeTitle: {
    ...Typography.h3,
    flex: 1,
  },
  routeEta: {
    color: Colors.aiCyan,
    fontWeight: '700',
    fontSize: 14,
  },
  routeMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  routeNote: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
});
