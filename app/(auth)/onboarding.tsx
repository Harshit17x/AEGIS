import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

const SLIDES = [
  {
    icon: 'alert-circle' as const,
    color: Colors.sosRed,
    title: 'One-Tap Emergency SOS',
    description:
      'Press and hold the SOS button to start a configurable countdown, capture your GPS coordinates, and dispatch verified alerts with live location links to trusted contacts.',
  },
  {
    icon: 'sparkles' as const,
    color: Colors.aiPurple,
    title: 'Transparent AI Safety Shield',
    description:
      'AI Threat Shield and Audio Guard assist with situational awareness and distress keyword prompts—always under your explicit permission and without fabricated crime scores.',
  },
  {
    icon: 'lock-closed' as const,
    color: Colors.aiCyan,
    title: 'Privacy & User Control First',
    description:
      'You control when location or microphone monitoring runs. Sharing sessions expire automatically and false alarms can be cancelled anytime.',
  },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const router = useRouter();
  const { completeOnboarding, user } = useAuth();
  const slide = SLIDES[step];

  const handleNext = async () => {
    if (step < SLIDES.length - 1) {
      setStep(step + 1);
      return;
    }
    await completeOnboarding();
    router.replace(user ? '/(tabs)/home' : '/(auth)/login');
  };

  return (
    <ScreenContainer scroll={false} contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>AEGIS</Text>
        <Text style={styles.stepIndicator}>
          {step + 1} / {SLIDES.length}
        </Text>
      </View>

      <View style={styles.center}>
        <View style={[styles.iconHalo, { borderColor: slide.color }]}>
          <Ionicons name={slide.icon} size={64} color={slide.color} />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <GlassCard style={styles.card}>
          <Text style={styles.desc}>{slide.description}</Text>
        </GlassCard>
      </View>

      <View style={styles.dots}>
        {SLIDES.map((_, idx) => (
          <View
            key={idx}
            style={[
              styles.dot,
              idx === step ? styles.dotActive : null,
            ]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <AegisButton
          title={step === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          variant="primary"
          icon="arrow-forward"
        />
        {step < SLIDES.length - 1 ? (
          <AegisButton
            title="Skip"
            onPress={async () => {
              await completeOnboarding();
              router.replace(user ? '/(tabs)/home' : '/(auth)/login');
            }}
            variant="ghost"
          />
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
    paddingBottom: Spacing.xxl,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 3,
    color: Colors.textPrimary,
  },
  stepIndicator: {
    ...Typography.caption,
    color: Colors.aiCyan,
  },
  center: {
    alignItems: 'center',
    gap: Spacing.lg,
  },
  iconHalo: {
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 2,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...Typography.h1,
    textAlign: 'center',
  },
  card: {
    width: '100%',
  },
  desc: {
    ...Typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceElevated,
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.aiBlue,
  },
  actions: {
    gap: Spacing.sm,
  },
});
