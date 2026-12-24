import { Audio } from 'expo-av';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { requestLocationPermission } from '../../services/location/locationService';
import { configureNotifications } from '../../services/notifications/notificationService';

export default function PrivacyPermissionsScreen() {
  const router = useRouter();
  const { settings, updateSettings } = useAuth();
  const [fgLoc, setFgLoc] = useState(false);
  const [bgLoc, setBgLoc] = useState(false);
  const [mic, setMic] = useState(false);
  const [notif, setNotif] = useState(false);

  const checkPermissions = useCallback(async () => {
    const fg = await Location.getForegroundPermissionsAsync();
    const bg = await Location.getBackgroundPermissionsAsync().catch(() => ({
      status: 'denied',
    }));
    const audio = await Audio.getPermissionsAsync().catch(() => ({
      status: 'denied',
    }));
    setFgLoc(fg.status === 'granted');
    setBgLoc(bg.status === 'granted');
    setMic(audio.status === 'granted');
  }, []);

  useEffect(() => {
    checkPermissions();
  }, [checkPermissions]);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Privacy & Permissions</Text>
        <AegisButton
          title="Back"
          onPress={() => router.back()}
          variant="ghost"
          style={styles.backBtn}
        />
      </View>

      <GlassCard style={styles.card}>
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permTitle}>Foreground GPS Location</Text>
            <Text style={styles.permSub}>Used for SOS alerts and route navigation</Text>
          </View>
          <StatusBadge label={fgLoc ? 'Granted' : 'Denied'} tone={fgLoc ? 'safe' : 'warning'} />
        </View>

        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permTitle}>Background Location</Text>
            <Text style={styles.permSub}>Used only during active SOS or trip sharing</Text>
          </View>
          <StatusBadge label={bgLoc ? 'Granted' : 'Optional'} tone={bgLoc ? 'safe' : 'neutral'} />
        </View>

        <AegisButton
          title="Request Location Permissions"
          onPress={async () => {
            const res = await requestLocationPermission();
            setFgLoc(res.foreground);
            setBgLoc(res.background);
          }}
          variant="secondary"
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permTitle}>Microphone (Audio Guard)</Text>
            <Text style={styles.permSub}>Only active when you manually start Audio Guard</Text>
          </View>
          <StatusBadge label={mic ? 'Granted' : 'Off'} tone={mic ? 'safe' : 'neutral'} />
        </View>
        <AegisButton
          title="Request Microphone Permission"
          onPress={async () => {
            const res = await Audio.requestPermissionsAsync();
            setMic(res.status === 'granted');
          }}
          variant="secondary"
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permTitle}>Push Notifications</Text>
            <Text style={styles.permSub}>SOS confirmations & safety alerts</Text>
          </View>
          <StatusBadge label={notif ? 'Enabled' : 'Check'} tone={notif ? 'safe' : 'neutral'} />
        </View>
        <AegisButton
          title="Configure Notifications"
          onPress={async () => {
            const res = await configureNotifications();
            setNotif(res.granted);
          }}
          variant="secondary"
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permTitle}>Movement Anomaly Consent</Text>
            <Text style={styles.permSub}>Allow accelerometer checks for sudden spikes</Text>
          </View>
          <Switch
            value={settings.movementMonitoringConsent}
            onValueChange={(v) => updateSettings({ movementMonitoringConsent: v })}
            trackColor={{ false: Colors.surfaceElevated, true: Colors.aiPurple }}
          />
        </View>
        <AegisButton
          title="Open Device App Settings"
          onPress={() => Linking.openSettings()}
          variant="ghost"
        />
      </GlassCard>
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
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  permInfo: {
    flex: 1,
    gap: 2,
  },
  permTitle: {
    ...Typography.h3,
    fontSize: 15,
  },
  permSub: {
    ...Typography.caption,
  },
});
