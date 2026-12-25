import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function SettingsScreen() {
  const router = useRouter();
  const { settings, updateSettings } = useAuth();

  const navItems = [
    {
      title: 'User Profile',
      sub: 'Personal info, medical notes & account',
      icon: 'person-circle-outline' as const,
      route: '/settings/profile',
    },
    {
      title: 'Incident History',
      sub: 'SOS logs & notification status',
      icon: 'time-outline' as const,
      route: '/sos/history',
    },
    {
      title: 'Privacy & Permissions',
      sub: 'Location, microphone & data controls',
      icon: 'lock-closed-outline' as const,
      route: '/settings/privacy',
    },
    {
      title: 'Help & Emergency Info',
      sub: 'How SOS, AI Shield & Fake Call work',
      icon: 'help-circle-outline' as const,
      route: '/settings/help',
    },
  ] as const;

  return (
    <ScreenContainer>
      <Text style={styles.title}>Settings</Text>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>SOS Configuration</Text>

        <View style={styles.row}>
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle}>SOS Hold Countdown</Text>
            <Text style={styles.rowSub}>
              Currently {settings.sosCountdownSeconds} seconds before dispatch
            </Text>
          </View>
          <View style={styles.stepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease SOS countdown"
              hitSlop={8}
              onPress={() =>
                updateSettings({
                  sosCountdownSeconds: Math.max(3, settings.sosCountdownSeconds - 1),
                })
              }
              style={styles.stepBtn}
            >
              <Text style={styles.stepText}>-</Text>
            </Pressable>
            <Text style={styles.stepVal}>{settings.sosCountdownSeconds}s</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase SOS countdown"
              hitSlop={8}
              onPress={() =>
                updateSettings({
                  sosCountdownSeconds: Math.min(10, settings.sosCountdownSeconds + 1),
                })
              }
              style={styles.stepBtn}
            >
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle}>Shake Gesture SOS</Text>
            <Text style={styles.rowSub}>
              Trigger SOS on vigorous shake (requires active app)
            </Text>
          </View>
          <Switch
            value={settings.gestureTriggerEnabled}
            onValueChange={(v) => updateSettings({ gestureTriggerEnabled: v })}
            trackColor={{ false: Colors.surfaceElevated, true: Colors.sosRed }}
          />
        </View>

        <View style={styles.row}>
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle}>AI Threat Shield</Text>
            <Text style={styles.rowSub}>Contextual area risk assessment</Text>
          </View>
          <Switch
            value={settings.threatShieldEnabled}
            onValueChange={(v) => updateSettings({ threatShieldEnabled: v })}
            trackColor={{ false: Colors.surfaceElevated, true: Colors.aiPurple }}
          />
        </View>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Account & Safety Resources</Text>
        {navItems.map((item) => (
          <Pressable
            accessibilityRole="link"
            key={item.route}
            onPress={() => router.push(item.route)}
            style={styles.navRow}
          >
            <Ionicons name={item.icon} size={22} color={Colors.aiCyan} />
            <View style={styles.navInfo}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowSub}>{item.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>
        ))}
      </GlassCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    ...Typography.h1,
  },
  card: {
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.label,
    color: Colors.aiCyan,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...Typography.h3,
    fontSize: 15,
  },
  rowSub: {
    ...Typography.caption,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  stepVal: {
    color: Colors.textPrimary,
    fontWeight: '700',
    minWidth: 28,
    textAlign: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 4,
  },
  navInfo: {
    flex: 1,
    gap: 2,
  },
});
