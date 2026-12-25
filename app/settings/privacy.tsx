import { Audio } from 'expo-av';
import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { PageHeading } from '../../components/page-heading';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { configureNotifications } from '../../services/notifications/notificationService';

export default function PrivacyPermissionsScreen() {
  const { settings, updateSettings } = useAuth();
  const [fgLoc, setFgLoc] = useState(false);
  const [mic, setMic] = useState(false);
  const [notif, setNotif] = useState(false);

  useEffect(() => {
    let active = true;
    const unavailable = () => ({ status: 'denied' });
    void Promise.all([
      Location.getForegroundPermissionsAsync().catch(unavailable),
      Audio.getPermissionsAsync().catch(unavailable),
    ]).then(([foreground, audio]) => {
      if (!active) return;
      setFgLoc(foreground.status === 'granted');
      setMic(audio.status === 'granted');
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <ScreenContainer>
      <PageHeading title="Privacy & Permissions" />

      <GlassCard style={styles.card}>
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permTitle}>Foreground GPS Location</Text>
            <Text style={styles.permSub}>Used for SOS alerts and route navigation</Text>
          </View>
          <StatusBadge label={fgLoc ? 'Granted' : 'Denied'} tone={fgLoc ? 'safe' : 'warning'} />
        </View>

        <Text style={styles.permSub}>
          Live location updates run while Aegis is open. A shared link can
          still show the last recorded position until it expires or you stop it.
        </Text>
        <AegisButton
          title="Request location while using Aegis"
          onPress={async () => {
            const res = await Location.requestForegroundPermissionsAsync().catch(() => null);
            setFgLoc(res?.status === 'granted');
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
