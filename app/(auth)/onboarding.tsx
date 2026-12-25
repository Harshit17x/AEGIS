import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { AegisButton } from '../../components/AegisButton';
import { Brand } from '../../components/brand';
import { riverwalk } from '../../components/public/hero';
import { ScreenContainer } from '../../components/ScreenContainer';
import {
  Colors,
  Fonts,
  Radii,
  Spacing,
  Typography,
} from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

const slides = [
  {
    title: 'Bring your people along.',
    description:
      'Share an expiring location link with someone you trust. Stop sharing whenever you choose.',
  },
  {
    title: 'Hold to send an SOS.',
    description:
      'Choose emergency contacts first. Hold SOS through the countdown to alert them, or release early to cancel.',
  },
  {
    title: 'Choose what you share.',
    description:
      'Review permissions in Settings. Audio Guard and movement monitoring are optional, and AI assessments have limits.',
  },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const { completeOnboarding, user } = useAuth();
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const last = step === slides.length - 1;
  const finish = async () => {
    await completeOnboarding();
    router.replace(user ? '/(tabs)/home' : '/(auth)/login');
  };
  return (
    <ScreenContainer maxWidth={536} contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <Brand animate compact />
        <Pressable
          accessibilityRole="button"
          style={styles.skip}
          onPress={finish}
        >
          <Text style={styles.link}>{last ? 'Sign in' : 'Skip'}</Text>
        </Pressable>
      </View>
      <Image
        source={riverwalk}
        style={[
          styles.art,
          { height: Math.max(175, Math.min(360, height * 0.4)) },
        ]}
        contentFit="cover"
        contentPosition={{ left: '82%', top: '50%' }}
      />
      <Animated.View
        key={step}
        entering={reduced ? undefined : FadeIn.duration(220)}
        style={styles.intro}
        accessibilityLiveRegion="polite"
      >
        <Text style={Typography.label}>
          Step {step + 1} of {slides.length}
        </Text>
        <Text accessibilityRole="header" style={Typography.hero}>
          {slides[step].title}
        </Text>
        <Text style={Typography.body}>{slides[step].description}</Text>
      </Animated.View>
      <View style={styles.buttons}>
        {step > 0 && (
          <AegisButton
            title="Back"
            variant="secondary"
            onPress={() => setStep(step - 1)}
          />
        )}
        <AegisButton
          title={last ? 'Get started' : 'Continue'}
          onPress={last ? finish : () => setStep(step + 1)}
          style={{ flex: 1 }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  art: { width: '100%', borderRadius: Radii.xxl },
  intro: { gap: Spacing.md },
  skip: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  link: { fontFamily: Fonts.bold, color: Colors.aiPurple, fontSize: 15 },
  buttons: { flexDirection: 'row', gap: Spacing.md },
});
