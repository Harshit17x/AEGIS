import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import {
  Colors,
  Fonts,
  Radii,
  Spacing,
  Typography,
} from '../../constants/theme';
import { usePageLayout } from './chrome';

const features = [
  {
    title: 'Live location',
    subtitle: 'Share your journey',
    ink: Colors.aiPurple,
    tint: Colors.aiSurface,
    path: 'M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    headline: 'Let someone walk with you.',
    details:
      'Start a live session, then send the link to someone you trust. They can follow your route until you stop sharing or the link expires.',
    preview: 'Walk home',
    status: 'Location link expires in 1 hour',
  },
  {
    title: 'Emergency SOS',
    subtitle: 'Alert your circle',
    ink: Colors.sosRed,
    tint: Colors.sosRedSurface,
    path: 'M5 17v-5a7 7 0 1 1 14 0v5M4 17h16c1 0 1 1 1 2v2H3v-2c0-1 0-2 1-2Zm5-5c0-1.5 1-3 2.5-3M12 1v1m-8 2-1.5-1.5M20 4l1.5-1.5M2 10H1m22 0h-1',
    headline: 'Send an alert with a hold.',
    details:
      'Press and hold SOS through the countdown. Release early to stop. After an alert, check delivery status for each emergency contact and retry failed notifications.',
    preview: 'SOS countdown',
    status: 'Release before zero to cancel',
  },
  {
    title: 'Trusted contacts',
    subtitle: 'Keep your people close',
    ink: Colors.success,
    tint: Colors.successSurface,
    path: 'M13.5 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20.5v-1.2c0-3.1 3.2-5.1 7.5-5.1s7.5 2 7.5 5.1v1.2M17 4a3.8 3.8 0 0 1 0 7.3m1.6 3.4c2.3.6 3.4 2.2 3.4 4.4v1.4',
    headline: 'Choose your circle.',
    details:
      'Add a friend or family member, pick a primary contact, and choose their alert preferences. You can update your list whenever you need to.',
    preview: 'Maya',
    status: 'Primary contact · Sister',
  },
  {
    title: 'AI Shield',
    subtitle: 'Local area insights',
    ink: Colors.aiCyan,
    tint: Colors.infoSurface,
    path: 'M12 2 3.8 5.3v6.1c0 4.6 3.3 8.7 8.2 10.6 4.9-1.9 8.2-6 8.2-10.6V5.3L12 2Zm0 5.5c.5 2.5 1.5 3.9 4 4.5-2.5.5-3.5 2-4 4.5-.5-2.5-1.5-4-4-4.5 2.5-.6 3.5-2 4-4.5Z',
    headline: 'See the context behind a route.',
    details:
      'Check what local information is available, where it came from, and how confident the assessment is. When a verified dataset is missing, Aegis tells you.',
    preview: 'Area assessment',
    status: 'No verified local data available',
  },
] as const;
type Feature = (typeof features)[number];

function Glyph({ feature }: { feature: Feature }) {
  return (
    <View style={[styles.icon, { backgroundColor: feature.tint }]}>
      <Svg width={26} height={26} viewBox="0 0 24 24">
        <Path
          d={feature.path}
          stroke={feature.ink}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          fill="none"
        />
      </Svg>
    </View>
  );
}

export function FeatureList({
  onSelect,
}: {
  onSelect: (index: number) => void;
}) {
  const { column, compact, width } = usePageLayout();
  const narrow = width < 1110;
  return (
    <View style={styles.bar}>
      <View style={[column, styles.grid, compact && styles.compactGrid]}>
        {features.map((item, index) => (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            accessibilityLabel={`Explore ${item.title}`}
            style={[
              styles.cell,
              compact && styles.smallCell,
              !compact && index > 0 && styles.divider,
            ]}
            onPress={() => onSelect(index)}
          >
            {({ pressed, hovered }) => (
              <View
                style={[
                  styles.item,
                  narrow && styles.vertical,
                  { opacity: pressed ? 0.65 : 1 },
                ]}
              >
                <Glyph feature={item} />
                <View style={[styles.caption, narrow && styles.center]}>
                  <Text
                    style={[
                      styles.name,
                      (hovered || pressed) && { color: item.ink },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text style={[styles.sub, narrow && styles.centered]}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// An illustrative map only. No geolocation, sensors, user records or dispatch calls.
function Preview({ item }: { item: Feature }) {
  const reduced = useReducedMotion();
  return (
    <View style={styles.preview}>
      <Svg
        viewBox="0 0 480 340"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Rect width="480" height="340" fill="#EDEAF8" />
        <G transform="rotate(-18 240 170)">
          <Path fill="#D1E7E2" d="M70 42h117v116H70zm226 125h116v100H296z" />
          <Path
            d="M-80 41H620M-80 160H620M0 267H620M68-100V500M189-100V500M297-100V500M410-100V500"
            stroke="white"
            strokeWidth={9}
          />
          <Path
            d="M-80 100H620M-80 212H620M-80 319H620M11-100V500M123-100V500M242-100V500M358-100V500M463-100V500"
            stroke="#FAF9FF"
            strokeWidth={4}
          />
        </G>
        <Path
          d="M-20 71C102 54 72 166 171 180S320 142 352 245Q375 324 508 288"
          stroke="#BBD3F8"
          strokeWidth="33"
          fill="none"
        />
        <Path
          d="M54 251 185 208 166 153 287 113 270 62 382 26"
          stroke="white"
          strokeWidth={13}
          fill="none"
          strokeLinejoin="round"
        />
        <Path
          d="M112 232 185 208 166 153 287 113 270 62 351 36"
          stroke={Colors.aiPurple}
          strokeWidth={6}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Circle
          cx={351}
          cy={36}
          r={9}
          fill={Colors.aiPurple}
          stroke="white"
          strokeWidth={4}
        />
        <Circle cx={112} cy={232} r={23} fill={Colors.aiVioletGlow} />
        <Circle
          cx={112}
          cy={232}
          r={11}
          fill={Colors.aiPurple}
          stroke="white"
          strokeWidth={4}
        />
        <Circle cx={287} cy={113} r={45} fill={item.ink} opacity={0.13} />
        <Circle
          cx={287}
          cy={113}
          r={27}
          fill={item.ink}
          stroke="white"
          strokeWidth="4"
        />
        <Path
          d={item.path}
          transform="translate(274 100) scale(1.08)"
          stroke="white"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
      <View style={styles.example}>
        <Text style={styles.exampleText}>Illustration</Text>
      </View>
      <Animated.View
        key={item.title}
        entering={reduced ? undefined : FadeIn.duration(240)}
        style={styles.notification}
      >
        <Glyph feature={item} />
        <View style={styles.caption}>
          <Text style={styles.name}>{item.preview}</Text>
          <Text style={styles.sub}>{item.status}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

export function Tour({
  index,
  setIndex,
}: {
  index: number;
  setIndex: (step: number) => void;
}) {
  const { column, compact } = usePageLayout();
  const current = features[index];
  const reduced = useReducedMotion();
  return (
    <View style={[column, styles.tour, compact && styles.stack]}>
      <View style={[styles.tourCopy, !compact && styles.col]}>
        <Text style={Typography.label}>How it works</Text>
        <Animated.View
          key={current.title}
          accessibilityLiveRegion="polite"
          entering={reduced ? undefined : FadeIn.duration(220)}
          style={styles.explainer}
        >
          <Text
            accessibilityRole="header"
            style={[styles.headline, compact && styles.smallerHeadline]}
          >
            {current.headline}
          </Text>
          <Text style={styles.details}>{current.details}</Text>
        </Animated.View>
        <View style={styles.controls}>
          {[-1, 1].map((dir) => (
            <Pressable
              key={dir}
              accessibilityRole="button"
              accessibilityLabel={dir < 0 ? 'Previous feature' : 'Next feature'}
              style={({ pressed, hovered }) => [
                styles.arrow,
                (pressed || hovered) && styles.arrowActive,
              ]}
              onPress={() =>
                setIndex((index + dir + features.length) % features.length)
              }
            >
              <Ionicons
                name={dir < 0 ? 'arrow-back' : 'arrow-forward'}
                size={21}
                color={Colors.aiPurple}
              />
            </Pressable>
          ))}
          <Text style={styles.position}>
            0{index + 1} / 0{features.length}
          </Text>
        </View>
      </View>
      <View style={compact ? styles.mobileMap : styles.map}>
        <Preview item={current} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  grid: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: 38 },
  compactGrid: { flexWrap: 'wrap', rowGap: 26, paddingVertical: 30 },
  cell: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  smallCell: { flexBasis: '50%', flexGrow: 0, flexShrink: 0 },
  divider: { borderLeftWidth: 1, borderColor: Colors.border },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    maxWidth: '100%',
    paddingHorizontal: 8,
  },
  vertical: { flexDirection: 'column', gap: 10 },
  center: { alignItems: 'center' },
  centered: { textAlign: 'center' },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  caption: { flexShrink: 1, gap: 4 },
  name: { ...Typography.h3 },
  sub: { ...Typography.caption, fontSize: 13 },
  tour: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: '9%',
    paddingVertical: 96,
  },
  stack: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 32,
    paddingVertical: 52,
  },
  tourCopy: { gap: 20 },
  col: { flex: 1 },
  explainer: { gap: 20 },
  smallerHeadline: { ...Typography.hero, lineHeight: 42 },
  headline: {
    ...Typography.hero,
    fontSize: 44,
    letterSpacing: -1.35,
    lineHeight: 54,
  },
  details: { ...Typography.body, fontSize: 17, lineHeight: 28 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: 8,
  },
  arrow: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
  },
  arrowActive: {
    borderColor: Colors.aiPurple,
    backgroundColor: Colors.aiSurface,
  },
  position: {
    ...Typography.caption,
    marginLeft: 8,
    letterSpacing: 1.1,
    fontFamily: Fonts.bold,
  },
  map: { flex: 1.12 },
  mobileMap: { width: '100%', maxWidth: 550, alignSelf: 'center' },
  preview: {
    width: '100%',
    aspectRatio: 1.38,
    minHeight: 275,
    borderRadius: Radii.xxl,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'space-between',
    padding: Spacing.xl,
  },
  example: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 22,
    backgroundColor: Colors.surface,
  },
  exampleText: { ...Typography.caption, fontSize: 11, fontFamily: Fonts.bold },
  notification: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    boxShadow: '0 8px 22px rgba(38,30,90,0.11)',
  },
});
