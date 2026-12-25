import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, View } from 'react-native';
import Animated, {
  FadeInDown,
  useReducedMotion,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Colors, Fonts, Radii, Spacing } from '../../constants/theme';
import { Petals } from './petals';
import { usePageLayout } from './chrome';

export const riverwalk = require('../../assets/riverwalk.webp');
const mist = '#FAF8FF';

export function StartLink({
  title = 'Get started',
  small = false,
}: {
  title?: string;
  small?: boolean;
}) {
  return (
    <Link href="/(auth)/register" asChild>
      <Pressable accessibilityLabel={title}>
        {({ pressed, hovered }) => (
          <View
            style={[
              styles.primary,
              hovered && styles.raised,
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={['#8050F5', '#6039DB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0.5 }}
              style={[
                styles.primaryContent,
                small && { paddingHorizontal: 14, gap: 6 },
              ]}
            >
              <Text style={styles.primaryLabel}>{title}</Text>
              <Ionicons
                name="arrow-forward"
                size={19}
                color={Colors.onAccent}
              />
            </LinearGradient>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

export function Hero({ onTour }: { onTour: () => void }) {
  const { width, compact, column } = usePageLayout();
  const reduced = useReducedMotion();
  const size = compact
    ? Math.min(68, width * 0.109)
    : Math.min(96, width * 0.057);
  const type = {
    fontSize: size,
    lineHeight: Math.ceil(size * 1.14),
    letterSpacing: -size * 0.038,
  };
  const mobileArt = Math.min(width * 0.83, 420);
  return (
    <View
      style={[
        styles.hero,
        !compact && { minHeight: Math.max(525, Math.min(800, width * 0.445)) },
      ]}
    >
      <View
        pointerEvents="none"
        style={
          compact
            ? [styles.mobileArt, { height: mobileArt }]
            : StyleSheet.absoluteFill
        }
      >
        <Image
          source={riverwalk}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={{ left: compact ? '85%' : '68%', top: '50%' }}
        />
        {compact ? (
          <LinearGradient
            colors={[mist, 'rgba(250,248,255,0)']}
            style={styles.veil}
          />
        ) : (
          <LinearGradient
            colors={[
              mist,
              'rgba(250,248,255,0.96)',
              'rgba(250,248,255,0.63)',
              'rgba(250,248,255,0)',
            ]}
            locations={[0, 0.23, 0.39, 0.61]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        {!reduced && <Petals compact={compact} />}
      </View>
      <View style={column}>
        <Animated.View
          entering={reduced ? undefined : FadeInDown.duration(420)}
          style={[
            styles.copy,
            compact && styles.mobileCopy,
            compact && { paddingBottom: mobileArt - 12 },
          ]}
        >
          <View style={styles.kicker}>
            <Svg
              viewBox="0 0 24 24"
              width={19}
              height={19}
              fill="none"
              stroke={Colors.aiPurple}
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M12 2 3.8 5.3v6.1c0 4.6 3.3 8.7 8.2 10.6 4.9-1.9 8.2-6 8.2-10.6V5.3L12 2Zm-3.5 9.8 2.4 2.4 4.9-5" />
            </Svg>
            <Text style={styles.eyebrow}>Personal safety companion</Text>
          </View>
          <View
            accessibilityRole="header"
            style={[styles.title, compact && styles.center]}
          >
            <Text style={[styles.line, type]}>Move freely.</Text>
            <Text style={[styles.line, type, styles.gradient]}>
              Stay connected.
            </Text>
          </View>
          <Text
            style={[
              styles.description,
              { maxWidth: compact ? 470 : Math.min(width * 0.36, 500) },
              compact && styles.mobileBody,
            ]}
          >
            Share your live location, plan your route, and send an SOS to the
            people you trust. All in one app.
          </Text>
          <View style={[styles.actions, compact && styles.centerActions]}>
            <StartLink small={width < 410} />
            <Pressable
              accessibilityRole="button"
              onPress={onTour}
              style={({ pressed, hovered }) => [
                styles.tour,
                width < 410 && { paddingHorizontal: 12, gap: 4 },
                hovered && styles.tourHover,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="play-circle-outline"
                color={Colors.textPrimary}
                size={23}
              />
              <Text style={styles.tourText}>How it works</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

// A solid accent is the native fallback for web's clipped text gradient.
const accent: TextStyle =
  process.env.EXPO_OS === 'web'
    ? ({
        backgroundImage:
          'linear-gradient(98deg, #5C3CDF 2%, #9650DE 76%, #B654BD 105%)',
        backgroundClip: 'text',
        WebkitBackgroundClip: 'text',
        color: 'transparent',
      } as TextStyle)
    : { color: Colors.aiPurple };

const styles = StyleSheet.create({
  hero: { backgroundColor: mist, justifyContent: 'center', overflow: 'hidden' },
  mobileArt: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  veil: { height: '29%' },
  copy: { alignItems: 'flex-start', paddingVertical: 64 },
  mobileCopy: { alignItems: 'center', paddingTop: 40 },
  kicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontFamily: Fonts.bold,
    textTransform: 'uppercase',
    letterSpacing: 1.55,
    color: Colors.aiPurple,
  },
  title: { alignItems: 'flex-start' },
  line: {
    fontFamily: Fonts.display,
    color: Colors.textPrimary,
    paddingRight: 4,
  },
  gradient: { ...accent, paddingBottom: 7 },
  center: { alignItems: 'center' },
  description: {
    fontFamily: Fonts.medium,
    fontSize: 18,
    lineHeight: 30,
    color: Colors.textSecondary,
    marginTop: 18,
  },
  mobileBody: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 25,
    marginTop: 14,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.lg,
    marginTop: 32,
  },
  centerActions: { justifyContent: 'center', marginTop: 24, gap: 10 },
  primary: {
    borderRadius: Radii.full,
    boxShadow: '0 8px 20px rgba(91,51,197,0.21)',
  },
  raised: {
    boxShadow: '0 8px 24px rgba(91,51,197,0.32)',
    transform: [{ translateY: -1 }],
  },
  pressed: { opacity: 0.8 },
  primaryContent: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 25,
    borderRadius: Radii.full,
  },
  primaryLabel: {
    fontFamily: Fonts.bold,
    color: Colors.onAccent,
    fontSize: 15,
  },
  tour: {
    minHeight: 54,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.full,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: 'rgba(255,255,255,0.60)',
  },
  tourHover: { borderColor: Colors.aiPurple, backgroundColor: Colors.surface },
  tourText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.semiBold,
    fontSize: 15,
  },
});
