import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { Brand } from '../../components/brand';
import { GlassCard } from '../../components/GlassCard';
import { SOSButton } from '../../components/SOSButton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import {
  Colors,
  Fonts,
  Radii,
  Spacing,
  Typography,
} from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import {
  formatAlertStatus,
  formatCoordinates,
  formatRelativeTime,
} from '../../utils/format';

export default function HomeDashboardScreen() {
  const { profile, settings, user, loading } = useAuth();
  const {
    contacts,
    incidents,
    currentLocation,
    liveSession,
    activeSOS,
    sosLoading,
    refreshLocation,
    activateSOS,
  } = useSafety();
  const { width, fontScale } = useWindowDimensions();
  const wide = width / fontScale >= 860;
  const [error, setError] = useState('');
  useEffect(() => {
    if (user) void refreshLocation();
  }, [refreshLocation, user]);

  const name = (profile?.displayName || user?.displayName)?.split(' ')[0];
  const handleSOSTrigger = async () => {
    setError('');
    try {
      await activateSOS('sos_button');
      router.push('/sos');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to trigger SOS.');
    }
  };

  const recent = incidents[0];
  const tools = [
    {
      title: 'Simulate a call',
      icon: 'call-outline',
      route: '/sos/fake-call',
      color: Colors.aiCyan,
    },
    {
      title: 'Audio Guard',
      icon: 'mic-outline',
      route: '/ai/audio-guard',
      color: Colors.aiPurple,
    },
    {
      title: 'Plan a route',
      icon: 'navigate-outline',
      route: '/(tabs)/navigate',
      color: Colors.success,
    },
    {
      title: `Contacts (${contacts.length})`,
      icon: 'people-outline',
      route: '/(tabs)/contacts',
      color: Colors.warning,
    },
  ] as const;

  return (
    <ScreenContainer maxWidth={1100} contentContainerStyle={styles.page}>
      <View style={styles.row}>
        <Brand compact />
        <StatusBadge
          label={
            activeSOS
              ? 'SOS active'
              : loading
                ? 'Loading'
                : !user
                  ? 'Signed out'
                  : contacts.length
                    ? 'Standby'
                    : 'No contacts'
          }
          tone={
            activeSOS
              ? 'danger'
              : user && !contacts.length
                ? 'warning'
                : 'neutral'
          }
        />
      </View>
      <Text accessibilityRole="header" style={Typography.h1}>
        {name ? `Hello, ${name}` : 'Safety dashboard'}
      </Text>
      <View style={[styles.panels, wide && styles.columns]}>
        <View style={wide && styles.sosColumn}>
          <GlassCard
            accent={activeSOS ? 'sos' : 'default'}
            style={styles.sosCard}
          >
            <Text style={Typography.h2}>Emergency SOS</Text>
            {user ? (
              <>
                <SOSButton
                  countdownSeconds={settings.sosCountdownSeconds}
                  isActive={Boolean(activeSOS)}
                  loading={sosLoading}
                  onTrigger={handleSOSTrigger}
                  onOpenActive={() => router.push('/sos')}
                />
                <Text style={styles.prompt}>
                  {activeSOS
                    ? 'Tap to manage your active alert.'
                    : `Hold for ${settings.sosCountdownSeconds} seconds to alert your contacts. Release early to cancel.`}
                </Text>
                {settings.gestureTriggerEnabled && (
                  <Text style={Typography.caption}>
                    Shake to trigger SOS is on.
                  </Text>
                )}
                {!contacts.length && (
                  <AegisButton
                    title="Add an emergency contact"
                    variant="secondary"
                    onPress={() => router.push('/(tabs)/contacts')}
                  />
                )}
                {error && (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {error}
                  </Text>
                )}
              </>
            ) : (
              !loading && (
                <>
                  <Text style={styles.prompt}>
                    Sign in to set up emergency contacts and send alerts.
                  </Text>
                  <AegisButton
                    title="Sign in"
                    onPress={() => router.push('/(auth)/login')}
                  />
                </>
              )
            )}
          </GlassCard>
        </View>
        <View style={[styles.tools, wide && styles.toolsColumn]}>
          <View style={styles.grid}>
            <Pressable
              accessibilityRole="link"
              style={styles.tile}
              onPress={() => router.push('/location/live')}
            >
              <GlassCard
                accent={liveSession ? 'success' : 'default'}
                style={styles.summary}
              >
                <Ionicons
                  name="location-outline"
                  size={24}
                  color={liveSession ? Colors.success : Colors.aiBlue}
                />
                <Text style={Typography.h3}>Live location</Text>
                <Text style={Typography.caption} numberOfLines={2}>
                  {liveSession
                    ? 'Link active'
                    : activeSOS?.shareUrl
                      ? 'SOS link active'
                      : currentLocation
                        ? currentLocation.address ||
                          formatCoordinates(
                            currentLocation.latitude,
                            currentLocation.longitude,
                          )
                        : 'Sharing off'}
                </Text>
              </GlassCard>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              style={styles.tile}
              onPress={() => router.push('/(tabs)/ai-shield')}
            >
              <GlassCard accent="ai" style={styles.summary}>
                <Ionicons
                  name="sparkles-outline"
                  size={24}
                  color={Colors.aiPurple}
                />
                <Text style={Typography.h3}>AI Shield</Text>
                <Text style={Typography.caption}>
                  {settings.threatShieldEnabled
                    ? 'View area insights'
                    : 'Paused'}
                </Text>
              </GlassCard>
            </Pressable>
          </View>
          <Text style={Typography.label}>Safety tools</Text>
          <View style={styles.grid}>
            {tools.map((tool) => (
              <Pressable
                accessibilityRole="link"
                key={tool.route}
                onPress={() => router.push(tool.route)}
                style={({ pressed, hovered }) => [
                  styles.tile,
                  styles.action,
                  (pressed || hovered) && styles.selected,
                ]}
              >
                <Ionicons name={tool.icon} size={21} color={tool.color} />
                <Text style={styles.actionTitle}>{tool.title}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.row}>
            <Text style={Typography.label}>Recent activity</Text>
            <Pressable
              accessibilityRole="link"
              hitSlop={10}
              onPress={() => router.push('/sos/history')}
            >
              <Text style={styles.history}>View history</Text>
            </Pressable>
          </View>
          {recent ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push('/sos/history')}
            >
              <GlassCard>
                <Text style={Typography.h3}>SOS · {recent.status}</Text>
                <Text style={Typography.caption}>
                  {formatRelativeTime(recent.createdAt)} ·{' '}
                  {formatAlertStatus(recent.notificationSummary)}
                </Text>
              </GlassCard>
            </Pressable>
          ) : (
            <Text style={Typography.body}>
              {user
                ? 'No recent SOS incidents.'
                : 'Sign in to see your incident history.'}
            </Text>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  page: { gap: Spacing.xxl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  panels: { gap: Spacing.xxl },
  columns: { flexDirection: 'row', gap: Spacing.xxxl },
  sosColumn: { flex: 0.9 },
  toolsColumn: { flex: 1.2 },
  sosCard: {
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
    gap: Spacing.md,
    paddingVertical: Spacing.xxl,
  },
  prompt: { ...Typography.body, textAlign: 'center', maxWidth: 320 },
  error: { ...Typography.body, color: Colors.danger },
  tools: { gap: Spacing.lg },
  grid: { flexDirection: 'row', gap: Spacing.md, flexWrap: 'wrap' },
  tile: { flex: 1, flexBasis: '46%', minWidth: 125 },
  summary: { flexGrow: 1, gap: Spacing.sm },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    minHeight: 56,
  },
  selected: { borderColor: Colors.aiPurple, backgroundColor: Colors.aiSurface },
  actionTitle: {
    fontFamily: Fonts.semiBold,
    color: Colors.textPrimary,
    fontSize: 14,
    flexShrink: 1,
  },
  history: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.aiBlue },
});
