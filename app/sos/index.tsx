import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, Linking, Share, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useSafety } from '../../context/SafetyContext';
import { formatCoordinates } from '../../utils/format';

export default function EmergencySOSScreen() {
  const router = useRouter();
  const { settings } = useAuth();
  const {
    activeSOS,
    currentLocation,
    contacts,
    sosLoading,
    activateSOS,
    cancelSOS,
    resolveSOS,
    retrySOSNotifications,
  } = useSafety();

  const handleCopyLink = async () => {
    if (!activeSOS?.shareUrl) return;
    await Clipboard.setStringAsync(activeSOS.shareUrl);
    Alert.alert('Copied', 'Live location link copied to clipboard.');
  };

  const handleShareLink = async () => {
    if (!activeSOS?.shareUrl) return;
    await Share.share({
      message: `AEGIS Emergency Alert: Track my live location here: ${activeSOS.shareUrl}`,
    });
  };

  const handleCancelFalseAlarm = () => {
    Alert.alert(
      'Cancel False Alarm?',
      'This will mark the incident as cancelled and stop the active live location session.',
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Confirm Cancel',
          style: 'destructive',
          onPress: async () => {
            await cancelSOS('User confirmed false alarm');
            router.replace('/(tabs)/home');
          },
        },
      ]
    );
  };

  const primaryContact = contacts.find((c) => c.isPrimary) || contacts[0];

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Emergency SOS</Text>
        <StatusBadge
          label={activeSOS ? 'SOS Active' : 'Standby'}
          tone={activeSOS ? 'danger' : 'neutral'}
        />
      </View>

      {activeSOS ? (
        <>
          <GlassCard accent="sos" style={styles.card}>
            <Text style={styles.cardTitle}>Incident Status</Text>
            <Text style={styles.meta}>Incident ID: {activeSOS.incidentId}</Text>
            <Text style={styles.meta}>
              GPS:{' '}
              {currentLocation
                ? formatCoordinates(currentLocation.latitude, currentLocation.longitude)
                : 'Acquiring...'}
            </Text>

            <View style={styles.deliveryBox}>
              <Text style={styles.deliveryTitle}>
                Backend Delivery:{' '}
                {activeSOS.backendConfirmed ? 'Confirmed' : 'Unconfirmed'}
              </Text>
              <Text style={styles.deliverySub}>
                Delivered: {activeSOS.notificationSummary.delivered} /{' '}
                {activeSOS.notificationSummary.total} • Failed:{' '}
                {activeSOS.notificationSummary.failed} • Pending:{' '}
                {activeSOS.notificationSummary.pending}
              </Text>
              {activeSOS.errorMessage ? (
                <Text style={styles.warnText}>{activeSOS.errorMessage}</Text>
              ) : null}
            </View>

            {activeSOS.notificationSummary.failed > 0 || !activeSOS.backendConfirmed ? (
              <AegisButton
                title="Retry Failed Notifications"
                onPress={retrySOSNotifications}
                loading={sosLoading}
                variant="secondary"
                icon="refresh"
              />
            ) : null}
          </GlassCard>

          {activeSOS.shareUrl ? (
            <GlassCard style={styles.card}>
              <Text style={styles.cardTitle}>Live Location Sharing Link</Text>
              <Text style={styles.linkText} selectable>
                {activeSOS.shareUrl}
              </Text>
              <View style={styles.rowBtns}>
                <AegisButton
                  title="Copy Link"
                  onPress={handleCopyLink}
                  variant="secondary"
                  icon="copy-outline"
                  style={styles.flexBtn}
                />
                <AegisButton
                  title="Share"
                  onPress={handleShareLink}
                  variant="primary"
                  icon="share-outline"
                  style={styles.flexBtn}
                />
              </View>
            </GlassCard>
          ) : null}

          <GlassCard style={styles.card}>
            <Text style={styles.cardTitle}>Direct Emergency Calls</Text>
            <AegisButton
              title={`Call Local Emergency (${settings.localEmergencyNumber})`}
              onPress={() => Linking.openURL(`tel:${settings.localEmergencyNumber}`)}
              variant="sos"
              icon="call"
            />
            {primaryContact ? (
              <AegisButton
                title={`Call ${primaryContact.name}`}
                onPress={() => Linking.openURL(`tel:${primaryContact.phone}`)}
                variant="secondary"
                icon="person"
              />
            ) : null}
          </GlassCard>

          <View style={styles.rowBtns}>
            <AegisButton
              title="Cancel False Alarm"
              onPress={handleCancelFalseAlarm}
              variant="dangerOutline"
              style={styles.flexBtn}
            />
            <AegisButton
              title="Mark Safe / Resolve"
              onPress={async () => {
                await resolveSOS();
                router.replace('/(tabs)/home');
              }}
              variant="primary"
              style={styles.flexBtn}
            />
          </View>
        </>
      ) : (
        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>No Active Emergency</Text>
          <Text style={styles.meta}>
            If you need immediate assistance, you can trigger SOS now or return to the Home Dashboard.
          </Text>
          <AegisButton
            title="Trigger Emergency SOS Now"
            onPress={() => activateSOS('manual')}
            loading={sosLoading}
            variant="sos"
            icon="alert-circle"
          />
          <AegisButton
            title="Back to Home"
            onPress={() => router.replace('/(tabs)/home')}
            variant="ghost"
          />
        </GlassCard>
      )}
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
  card: {
    gap: Spacing.md,
  },
  cardTitle: {
    ...Typography.h3,
  },
  meta: {
    ...Typography.body,
    fontSize: 13,
  },
  deliveryBox: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: 12,
    gap: 4,
  },
  deliveryTitle: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  deliverySub: {
    ...Typography.caption,
  },
  warnText: {
    color: Colors.warning,
    fontSize: 12,
    marginTop: 4,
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
