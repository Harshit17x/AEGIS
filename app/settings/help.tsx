import React from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { PageHeading } from '../../components/page-heading';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function HelpEmergencyInfoScreen() {
  const { settings } = useAuth();

  return (
    <ScreenContainer>
      <PageHeading title="Help & Emergency Info" />

      <GlassCard accent="sos" style={styles.card}>
        <Text style={styles.cardTitle}>Immediate Emergency Assistance</Text>
        <Text style={styles.body}>
          In an emergency, call local emergency services directly. Aegis can alert trusted contacts. It does not call the police.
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
          Incident history shows the status of each alert. A messaging provider may accept an alert before it reaches the recipient. Call your contact directly if you need to confirm they saw it.
        </Text>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>AI Shield & Audio Guard Limitations</Text>
        <Text style={styles.body}>
          • When local incident data is unavailable, AI Shield can only give general context. It cannot predict crime.{'\n'}
          • AI Audio Guard runs only when you enable it and always asks for confirmation before activating SOS.
        </Text>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>Fake Call Simulation</Text>
        <Text style={styles.body}>
          Simulate an incoming call on this device to help you leave an uncomfortable situation. No real call is made.
        </Text>
      </GlassCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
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
