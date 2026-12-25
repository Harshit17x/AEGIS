import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import { analyzeAreaRisk } from '../../services/ai/aiService';
import { RiskAnalysisResult } from '../../types';
import { formatCoordinates } from '../../utils/format';

export default function AIThreatShieldScreen() {
  const router = useRouter();
  const { settings, updateSettings, user } = useAuth();
  const { currentLocation, refreshLocation } = useSafety();
  const [analysis, setAnalysis] = useState<RiskAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  const automatic = Boolean(user && settings.threatShieldEnabled);
  useEffect(() => {
    if (!automatic) return;
    if (!currentLocation) {
      void refreshLocation();
      return;
    }
    let active = true;
    void analyzeAreaRisk(currentLocation).then((result) => {
      if (active) setAnalysis(result);
    });
    return () => {
      active = false;
    };
  }, [automatic, currentLocation, refreshLocation]);

  const runAnalysis = async () => {
    setLoading(true);
    try {
      const location = currentLocation || (await refreshLocation());
      // A new location already triggers the automatic assessment above.
      if (location && (currentLocation || !automatic)) {
        setAnalysis(await analyzeAreaRisk(location));
      }
    } finally {
      setLoading(false);
    }
  };

  const riskTone =
    analysis?.riskLevel === 'high'
      ? 'danger'
      : analysis?.riskLevel === 'moderate' ||
          analysis?.riskLevel === 'elevated_caution'
        ? 'warning'
        : analysis?.riskLevel === 'low'
          ? 'safe'
          : 'neutral';

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.toggleInfo}>
          <Text style={styles.title}>AI Shield</Text>
          <Text style={styles.subtitle}>Area insights and movement alerts</Text>
        </View>
        <StatusBadge
          label={automatic ? 'Auto' : 'Paused'}
          tone={automatic ? 'ai' : 'neutral'}
        />
      </View>

      <GlassCard accent="ai" style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Current Area Assessment</Text>
          {analysis ? (
            <StatusBadge
              label={analysis.riskLevel.replace('_', ' ')}
              tone={riskTone}
            />
          ) : null}
        </View>

        {currentLocation ? (
          <Text style={styles.coordText}>
            GPS:{' '}
            {formatCoordinates(
              currentLocation.latitude,
              currentLocation.longitude,
            )}
          </Text>
        ) : (
          <Text style={styles.coordText}>
            {user ? 'Location unavailable' : 'Sign in to assess your location.'}
          </Text>
        )}

        {analysis ? (
          <View style={styles.details}>
            <Text style={styles.reason}>{analysis.reason}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Data Source:</Text>
              <Text style={styles.metaValue}>{analysis.dataSource}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Confidence:</Text>
              <Text style={styles.metaValue}>
                {Math.round(analysis.confidence * 100)}%
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Last Updated:</Text>
              <Text style={styles.metaValue}>
                {new Date(analysis.lastUpdated).toLocaleTimeString()}
              </Text>
            </View>
            <View style={styles.disclaimerBox}>
              <Ionicons
                name="information-circle"
                size={16}
                color={Colors.aiCyan}
              />
              <Text style={styles.disclaimerText}>{analysis.limitations}</Text>
            </View>
          </View>
        ) : null}

        <AegisButton
          title={analysis ? 'Refresh assessment' : 'Check current area'}
          disabled={!user}
          onPress={runAnalysis}
          loading={loading}
          variant="ai"
          icon="refresh"
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={styles.cardTitle}>Movement Anomaly Detection</Text>
            <Text style={styles.toggleSub}>
              Requires your consent to monitor accelerometer spikes for sudden
              impacts or erratic motion.
            </Text>
          </View>
          <Switch
            value={settings.movementMonitoringConsent}
            onValueChange={(val) =>
              updateSettings({ movementMonitoringConsent: val })
            }
            trackColor={{
              false: Colors.surfaceElevated,
              true: Colors.aiPurple,
            }}
          />
        </View>
      </GlassCard>

      <View style={styles.actionsRow}>
        <AegisButton
          title="Audio Guard"
          onPress={() => router.push('/ai/audio-guard')}
          variant="secondary"
          icon="mic"
          style={styles.flexBtn}
        />
        <AegisButton
          title="Routes"
          onPress={() => router.push('/(tabs)/navigate')}
          variant="secondary"
          icon="navigate"
          style={styles.flexBtn}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    ...Typography.h1,
  },
  subtitle: {
    ...Typography.body,
    fontSize: 13,
  },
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
    flexShrink: 1,
    ...Typography.h3,
  },
  coordText: {
    ...Typography.caption,
    color: Colors.aiCyan,
  },
  details: {
    gap: Spacing.xs + 2,
  },
  reason: {
    ...Typography.body,
    color: Colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },
  metaLabel: {
    ...Typography.caption,
    fontWeight: '700',
  },
  metaValue: {
    ...Typography.caption,
    color: Colors.textSecondary,
    flex: 1,
  },
  disclaimerBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    padding: Spacing.sm + 2,
    borderRadius: 10,
    marginTop: Spacing.xs,
    alignItems: 'flex-start',
  },
  disclaimerText: {
    ...Typography.caption,
    flex: 1,
    lineHeight: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  toggleInfo: {
    flex: 1,
    gap: 4,
  },
  toggleSub: {
    ...Typography.caption,
    lineHeight: 16,
  },
  actionsRow: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexBtn: {
    minWidth: 142,
    flex: 1,
  },
});
