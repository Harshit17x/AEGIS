import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from '../../components/MapView';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { PageHeading } from '../../components/page-heading';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { AppConfig } from '../../constants/config';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import { formatCoordinates } from '../../utils/format';

export default function LiveLocationScreen() {
  const { settings, user } = useAuth();
  const {
    currentLocation,
    liveSession,
    activeSOS,
    sharingError,
    refreshLocation,
    startLiveSharing,
    stopLiveSharing,
  } = useSafety();
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');
  useEffect(() => {
    if (user) void refreshLocation();
  }, [refreshLocation, user]);

  const shareUrl = liveSession && AppConfig.shareBaseUrl
    ? `${AppConfig.shareBaseUrl}?session=${liveSession.id}&token=${liveSession.shareToken}`
    : liveSession?.shareUrl;

  const handleToggleSharing = async () => {
    setLoading(true);
    setError('');
    try {
      if (liveSession) {
        await stopLiveSharing();
      } else {
        await startLiveSharing(settings.locationSharingDefaultHours);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to update live sharing.';
      setError(liveSession ? 'Unable to confirm that sharing stopped. Please retry.' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <PageHeading title="Live Location" />

      <GlassCard accent={liveSession ? 'success' : 'default'} style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Trip and manual sharing</Text>
          <StatusBadge
            label={liveSession ? 'Link active' : 'Off'}
            tone={liveSession ? 'safe' : 'neutral'}
          />
        </View>
        <Text style={styles.meta}>
          {currentLocation
            ? currentLocation.address ||
              formatCoordinates(currentLocation.latitude, currentLocation.longitude)
            : user ? 'No current position' : 'Sign in to share your location.'}
        </Text>
        {activeSOS?.shareUrl ? (
          <Text style={styles.meta}>An SOS link is also active. Manage it on the SOS screen.</Text>
        ) : null}
        {error || sharingError ? (
          <Text accessibilityRole="alert" style={styles.warning}>{error || sharingError}</Text>
        ) : null}
        <Text style={styles.meta}>Keep Aegis open for updates. Anyone with the link can see your last shared position until you stop sharing or it expires.</Text>
        {liveSession ? (
          <Text style={styles.meta}>
            Session expires at {new Date(liveSession.expiresAt).toLocaleTimeString()}
          </Text>
        ) : null}

        <AegisButton
          title={liveSession ? 'Stop Live Sharing' : 'Start Expiring Live Share'}
          disabled={!user}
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
  card: {
    gap: Spacing.md,
  },
  rowBetween: {
    flexWrap: 'wrap',
    gap: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    ...Typography.h3,
  },
  warning: { ...Typography.body, color: Colors.warning },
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
