import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Spacing } from '../constants/theme';

type BadgeTone = 'safe' | 'warning' | 'danger' | 'ai' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const palette = {
    safe: { bg: Colors.successSurface, fg: Colors.success },
    warning: { bg: Colors.warningSurface, fg: Colors.warning },
    danger: { bg: Colors.dangerSurface, fg: Colors.sosRed },
    ai: { bg: Colors.aiSurface, fg: Colors.aiPurple },
    neutral: { bg: Colors.surfaceElevated, fg: Colors.textSecondary },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      <Text style={[styles.text, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
