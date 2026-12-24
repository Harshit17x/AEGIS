import { useRouter } from 'expo-router';
import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function HelpEmergencyInfoScreen() {
  const router = useRouter();
  const { settings } = useAuth();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Help & Emergency Info</Text>
        <AegisButton
          title="Back"
          onPress={() => router.back()}
          variant="ghost"
          style={styles.backBtn}
        />
      </View>

      <GlassCard accent="sos" style={styles.card}>
        <Text style={styles.cardTitle}>Immediate Emergency Assistance</Text>
        <Text style={styles.body}>
          AEGIS notifies your trusted contacts and shares your live GPS link, but it does not automatically contact police dispatchers. Always call local emergency services directly in life-threatening situations.
        </Text>
        <AegisButton
          title={`Call Local Emergency (${settings.localEmergencyNumber})`}
          onPress={() => Linking.openURL(`tel:${settings.localEmergencyNumber}`)}
          variant="sos"
          icon="call"
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>How SOS Delivery Tracking Works</Text>
        <Text style={styles.body}>
          When you trigger SOS, AEGIS creates an incident in Firestore and dispatches alerts via Firebase Cloud Functions. The app only marks an alert as delivered after the backend confirms receipt. If a contact lacks a push token or SMS gateway, AEGIS reports the failure honestly so you can retry or call directly.
        </Text>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>AI Shield & Audio Guard Limitations</Text>
        <Text style={styles.body}>
          • AI Threat Shield never fabricates crime scores; if no verified local dataset is loaded, it displays "Data Unavailable" with explicit confidence levels.{'\n'}
          • AI Audio Guard runs only when you enable it and always asks for confirmation before activating SOS.
        </Text>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>Fake Call Simulation</Text>
        <Text style={styles.body}>
          The Fake Call feature is a local UI simulation designed to help you exit uncomfortable situations. It does not place or receive real network calls.
        </Text>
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
    gap: Spacing.sm,
  },
  cardTitle: {
    ...Typography.h3,
  },
  body: {
    ...Typography.body,
    lineHeight: 20,
  },
});
