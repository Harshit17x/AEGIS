import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '../../components/GlassCard';
import { SOSButton } from '../../components/SOSButton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Radii, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import { formatCoordinates, formatRelativeTime } from '../../utils/format';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const { profile, settings, user } = useAuth();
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

  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  const greetingName =
    profile?.displayName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    'Protected User';

  const handleSOSTrigger = async () => {
    try {
      await activateSOS('sos_button');
      router.push('/sos');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to trigger SOS.';
      Alert.alert('SOS Error', msg);
    }
  };

  const recentIncident = incidents[0];

  return (
    <ScreenContainer>
      {/* Top Personalized Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>Hello, {greetingName}</Text>
          <Text style={styles.subGreeting}>AEGIS Personal Security</Text>
        </View>
        <StatusBadge
          label={activeSOS ? 'SOS Active' : 'Protected'}
          tone={activeSOS ? 'danger' : 'safe'}
        />
      </View>

      {/* Prominent Animated SOS Button */}
      <GlassCard accent={activeSOS ? 'sos' : 'default'} style={styles.sosCard}>
        <Text style={styles.sosPrompt}>
          {activeSOS
            ? 'Emergency SOS is currently active'
            : `Press & hold for ${settings.sosCountdownSeconds}s to send Emergency SOS`}
        </Text>
        <SOSButton
          countdownSeconds={settings.sosCountdownSeconds}
          isActive={Boolean(activeSOS)}
          loading={sosLoading}
          onTrigger={handleSOSTrigger}
          onOpenActive={() => router.push('/sos')}
        />
        {settings.gestureTriggerEnabled ? (
          <Text style={styles.gestureNote}>
            Shake gesture SOS trigger is enabled
          </Text>
        ) : null}
      </GlassCard>

      {/* Status Row: Live Location & AI Threat Shield */}
      <View style={styles.gridRow}>
        <Pressable
          style={styles.gridItem}
          onPress={() => router.push('/location/live')}
        >
          <GlassCard accent={liveSession ? 'success' : 'default'} style={styles.tileCard}>
            <Ionicons
              name="location"
              size={22}
              color={liveSession ? Colors.success : Colors.aiCyan}
            />
            <Text style={styles.tileTitle}>Live Location</Text>
            <Text style={styles.tileSub} numberOfLines={2}>
              {liveSession
                ? 'Sharing active'
                : currentLocation
                ? currentLocation.address ||
                  formatCoordinates(currentLocation.latitude, currentLocation.longitude)
                : 'Tap to enable GPS'}
            </Text>
          </GlassCard>
        </Pressable>

        <Pressable
          style={styles.gridItem}
          onPress={() => router.push('/(tabs)/ai-shield')}
        >
          <GlassCard accent="ai" style={styles.tileCard}>
            <Ionicons name="sparkles" size={22} color={Colors.aiPurple} />
            <Text style={styles.tileTitle}>AI Threat Shield</Text>
            <Text style={styles.tileSub}>
              {settings.threatShieldEnabled ? 'Monitoring context' : 'Paused'}
            </Text>
          </GlassCard>
        </Pressable>
      </View>

      {/* Quick Actions Grid */}
      <Text style={styles.sectionLabel}>Quick Safety Tools</Text>
      <View style={styles.quickGrid}>
        <Pressable
          style={styles.quickBtn}
          onPress={() => router.push('/sos/fake-call')}
        >
          <Ionicons name="call" size={20} color={Colors.aiCyan} />
          <Text style={styles.quickText}>Fake Call</Text>
        </Pressable>

        <Pressable
          style={styles.quickBtn}
          onPress={() => router.push('/ai/audio-guard')}
        >
          <Ionicons name="mic" size={20} color={Colors.aiPurple} />
          <Text style={styles.quickText}>Audio Guard</Text>
        </Pressable>

        <Pressable
          style={styles.quickBtn}
          onPress={() => router.push('/(tabs)/navigate')}
        >
          <Ionicons name="navigate" size={20} color={Colors.success} />
          <Text style={styles.quickText}>Safe Route</Text>
        </Pressable>

        <Pressable
          style={styles.quickBtn}
          onPress={() => router.push('/(tabs)/contacts')}
        >
          <Ionicons name="people" size={20} color={Colors.warning} />
          <Text style={styles.quickText}>Contacts ({contacts.length})</Text>
        </Pressable>
      </View>

      {/* Recent Safety Activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>Recent Safety Activity</Text>
        <Pressable onPress={() => router.push('/sos/history')}>
          <Text style={styles.seeAll}>View History</Text>
        </Pressable>
      </View>

      <GlassCard>
        {recentIncident ? (
          <Pressable
            onPress={() => router.push('/sos/history')}
            style={styles.activityRow}
          >
            <View style={styles.activityLeft}>
              <Text style={styles.activityTitle}>
                SOS ({recentIncident.status.toUpperCase()})
              </Text>
              <Text style={styles.activitySub}>
                {formatRelativeTime(recentIncident.createdAt)} •{' '}
                {recentIncident.notificationSummary.delivered}/
                {recentIncident.notificationSummary.total} alerts delivered
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>
        ) : (
          <Text style={styles.emptyActivity}>
            No recent SOS incidents. Add at least one trusted contact before travelling.
          </Text>
        )}
      </GlassCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    ...Typography.h1,
  },
  subGreeting: {
    ...Typography.caption,
    color: Colors.aiCyan,
    marginTop: 2,
  },
  sosCard: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  sosPrompt: {
    ...Typography.body,
    textAlign: 'center',
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  gestureNote: {
    ...Typography.caption,
    color: Colors.aiCyan,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  gridItem: {
    flex: 1,
  },
  tileCard: {
    gap: Spacing.xs,
    minHeight: 110,
  },
  tileTitle: {
    ...Typography.h3,
    marginTop: 4,
  },
  tileSub: {
    ...Typography.caption,
    lineHeight: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionLabel: {
    ...Typography.label,
    marginTop: Spacing.xs,
  },
  seeAll: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.aiBlue,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  quickBtn: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.md,
  },
  quickText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activityLeft: {
    gap: 4,
    flex: 1,
  },
  activityTitle: {
    ...Typography.h3,
  },
  activitySub: {
    ...Typography.caption,
  },
  emptyActivity: {
    ...Typography.body,
    fontSize: 13,
  },
});
