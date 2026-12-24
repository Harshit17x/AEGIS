import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Colors, Radii, Spacing } from '../constants/theme';

type AccentType = 'default' | 'sos' | 'ai' | 'success' | 'warning';

interface GlassCardProps {
  children: React.ReactNode;
  accent?: AccentType;
  style?: ViewStyle;
}

export function GlassCard({
  children,
  accent = 'default',
  style,
}: GlassCardProps) {
  const borderColor =
    accent === 'sos'
      ? 'rgba(239, 68, 68, 0.35)'
      : accent === 'ai'
        ? 'rgba(139, 92, 246, 0.35)'
        : accent === 'success'
          ? 'rgba(16, 185, 129, 0.35)'
          : accent === 'warning'
            ? 'rgba(245, 158, 11, 0.35)'
            : Colors.border;

  const backgroundColor = {
    default: Colors.surfaceGlass,
    sos: Colors.sosRedSurface,
    ai: Colors.aiSurface,
    warning: Colors.warningSurface,
    success: Colors.successSurface,
  }[accent];

  return (
    <View style={[styles.card, { borderColor, backgroundColor }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    boxShadow: '0 4px 16px rgba(36,28,83,0.035)',
    padding: Spacing.lg,
  },
});
