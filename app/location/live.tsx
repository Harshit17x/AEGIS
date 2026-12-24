import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from '../../components/MapView';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { AppConfig } from '../../constants/config';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import { formatCoordinates } from '../../utils/format';

export default function LiveLocationScreen() {
  const router = useRouter();
  const { settings } = useAuth();
  const {
    currentLocation,
    liveSession,
    refreshLocation,
    startLiveSharing,
    stopLiveSharing,
  } = useSafety();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  const shareUrl = liveSession
    ? `${AppConfig.shareBaseUrl}?session=${liveSession.id}&token=${liveSession.shareToken}`
    : '';

  const handleToggleSharing = async () => {
    setLoading(true);
    try {
      if (liveSession) {
        await stopLiveSharing();
      } else {
        await startLiveSharing(settings.locationSharingDefaultHours);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to update live sharing.';
      Alert.alert('Location Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Live Location</Text>
        <AegisButton
          title="Back"
          onPress={() => router.back()}
          variant="ghost"
          style={styles.backBtn}
        />
      </View>

      <GlassCard accent={liveSession ? 'success' : 'default'} style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>GPS Tracking Status</Text>
          <StatusBadge
            label={liveSession ? 'Sharing Live' : 'Private'}
            tone={liveSession ? 'safe' : 'neutral'}
          />
        </View>
        <Text style={styles.meta}>
          {currentLocation
            ? currentLocation.address ||
              formatCoordinates(currentLocation.latitude, currentLocation.longitude)
            : 'Acquiring GPS coordinates...'}
        </Text>
        {liveSession ? (
          <Text style={styles.meta}>
            Session expires at {new Date(liveSession.expiresAt).toLocaleTimeString()}
          </Text>
        ) : null}

        <AegisButton
          title={liveSession ? 'Stop Live Sharing' : 'Start Expiring Live Share'}
          onPress={handleToggleSharing}
          loading={loading}
          variant={liveSession ? 'dangerOutline' : 'primary'}
          icon={liveSession ? 'stop-circle' : 'radio'}
        />
      </GlassCard>

      {currentLocation ? (
        <View style={styles.mapWrap}>
          <MapView
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            region={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
            showsUserLocation
          >
            <Marker
              coordinate={{
                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
              }}
              title="Current Position"
            />
          </MapView>
        </View>
      ) : null}

      {shareUrl ? (
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Secure Share Link</Text>
          <Text style={styles.linkText} selectable>
            {shareUrl}
          </Text>
          <View style={styles.rowBtns}>
            <AegisButton
              title="Copy"
              onPress={async () => {
                await Clipboard.setStringAsync(shareUrl);
                Alert.alert('Copied', 'Live location link copied.');
              }}
              variant="secondary"
              style={styles.flexBtn}
            />
            <AegisButton
              title="Share"
              onPress={() =>
                Share.share({
                  message: `Track my AEGIS live location: ${shareUrl}`,
                })
              }
              style={styles.flexBtn}
            />
          </View>
        </GlassCard>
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
    ...Typography.h1,
  },
  backBtn: {
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
  },
  card: {
    gap: Spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    ...Typography.h3,
  },
  meta: {
    ...Typography.caption,
  },
  mapWrap: {
    height: 260,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  map: {
    flex: 1,
  },
  linkText: {
    color: Colors.aiCyan,
    fontSize: 12,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
});
