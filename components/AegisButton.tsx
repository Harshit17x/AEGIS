import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { Colors, Fonts, Radii, Spacing } from '../constants/theme';

type ButtonVariant =
  'primary' | 'sos' | 'ai' | 'secondary' | 'ghost' | 'dangerOutline';

interface AegisButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function AegisButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
}: AegisButtonProps) {
  const handlePress = () => {
    if (disabled || loading) return;
    Haptics.impactAsync(
      variant === 'sos'
        ? Haptics.ImpactFeedbackStyle.Heavy
        : Haptics.ImpactFeedbackStyle.Light,
    ).catch(() => null);
    onPress();
  };

  const bgColor =
    variant === 'sos'
      ? Colors.sosRed
      : variant === 'ai'
        ? Colors.aiPurple
        : variant === 'primary'
          ? Colors.aiBlue
          : variant === 'secondary'
            ? Colors.surfaceElevated
            : 'transparent';

  const borderColor =
    variant === 'dangerOutline'
      ? Colors.sosRed
      : variant === 'secondary' || variant === 'ghost'
        ? Colors.borderStrong
        : 'transparent';

  const textColor =
    variant === 'dangerOutline'
      ? Colors.sosRed
      : variant === 'ghost' || variant === 'secondary'
        ? Colors.textPrimary
        : Colors.onAccent;

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bgColor,
          borderColor,
          borderWidth: borderColor === 'transparent' ? 0 : 1,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={textColor} /> : null}
          <Text style={[styles.text, { color: textColor }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.md,
    minHeight: 50,
  },
  text: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    flexShrink: 1,
    textAlign: 'center',
  },
});
