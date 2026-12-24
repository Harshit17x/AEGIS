import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '../../components/GlassCard';
import { PageHeading } from '../../components/page-heading';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useSafety } from '../../context/SafetyContext';
import { fetchIncidentNotificationLogs } from '../../services/firebase/firestore';
import { NotificationLog } from '../../types';
import { formatCoordinates, formatTimestamp } from '../../utils/format';

export default function IncidentHistoryScreen() {
  const { incidents } = useSafety();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logsByIncident, setLogsByIncident] = useState<Record<string, NotificationLog[]>>({});

  const toggleExpand = async (incidentId: string) => {
    if (expandedId === incidentId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(incidentId);
    if (!logsByIncident[incidentId]) {
      const logs = await fetchIncidentNotificationLogs(incidentId).catch(() => []);
      setLogsByIncident((prev) => ({ ...prev, [incidentId]: logs }));
    }
  };

  return (
    <ScreenContainer>
      <PageHeading title="Incident History" />

      {incidents.length === 0 ? (
        <GlassCard>
          <Text style={styles.empty}>
            No SOS incidents recorded yet. All triggered, cancelled, and resolved alerts will appear here.
          </Text>
        </GlassCard>
      ) : (
        incidents.map((inc) => {
          const tone =
            inc.status === 'active'
              ? 'danger'
              : inc.status === 'resolved'
              ? 'safe'
              : 'warning';
          const isOpen = expandedId === inc.id;
          const logs = logsByIncident[inc.id] || [];

          return (
            <Pressable key={inc.id} onPress={() => toggleExpand(inc.id)}>
              <GlassCard
                accent={inc.status === 'active' ? 'sos' : 'default'}
                style={styles.card}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    {formatTimestamp(inc.createdAt)}
                  </Text>
                  <StatusBadge label={inc.status} tone={tone} />
                </View>
                <Text style={styles.meta}>
                  Location:{' '}
                  {inc.location.address ||
                    formatCoordinates(inc.location.latitude, inc.location.longitude)}
                </Text>
                <Text style={styles.meta}>
                  Trigger: {inc.triggerMethod} • Notifications:{' '}
                  {inc.notificationSummary.delivered}/{inc.notificationSummary.total} delivered
                  {inc.notificationSummary.failed > 0
                    ? ` (${inc.notificationSummary.failed} failed)`
                    : ''}
                </Text>
                {inc.cancellationReason ? (
                  <Text style={styles.cancelText}>
                    Cancelled: {inc.cancellationReason}
                  </Text>
                ) : null}

                {isOpen ? (
                  <View style={styles.logsBox}>
                    <Text style={styles.logsTitle}>Notification Delivery Logs</Text>
                    {logs.length === 0 ? (
                      <Text style={styles.meta}>No delivery logs recorded for this incident.</Text>
                    ) : (
                      logs.map((log) => (
                        <View key={log.id} style={styles.logRow}>
                          <Text style={styles.logName}>
                            {log.contactName} ({log.channel})
                          </Text>
                          <Text
                            style={[
                              styles.logStatus,
                              {
                                color:
                                  log.status === 'delivered'
                                    ? Colors.success
                                    : Colors.sosRed,
                              },
                            ]}
                          >
                            {log.status.toUpperCase()}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                ) : null}
              </GlassCard>
            </Pressable>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  empty: {
    ...Typography.body,
  },
  card: {
    gap: 6,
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
  meta: {
    ...Typography.caption,
  },
  cancelText: {
    ...Typography.caption,
    color: Colors.warning,
  },
  logsBox: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 6,
  },
  logsTitle: {
    ...Typography.label,
    color: Colors.aiCyan,
  },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  logName: {
    color: Colors.textPrimary,
    fontSize: 12,
  },
  logStatus: {
    fontSize: 12,
    fontWeight: '700',
  },
});
