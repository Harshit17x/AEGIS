import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Colors,
  Fonts,
  Radii,
  Spacing,
  Typography,
} from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { Brand } from '../brand';
import { SiteFooter, usePageLayout } from './chrome';
import { riverwalk } from './hero';

interface AccountProps {
  title: string;
  description: string;
  children: React.ReactNode;
  error?: string;
  action: React.ReactNode;
  footer: React.ReactNode;
}

const web = process.env.EXPO_OS === 'web';

export function Account({
  title,
  description,
  children,
  error,
  action,
  footer,
}: AccountProps) {
  const { compact, column } = usePageLayout();
  const reduced = useReducedMotion();
  const { firebaseReady } = useAuth();
  const back = web ? '/' : '/(auth)/onboarding';
  return (
    <SafeAreaView style={styles.page}>
      <View style={[column, styles.nav]}>
        <Link href={back} asChild>
          <Pressable accessibilityLabel="Aegis home">
            <Brand animate compact={compact} />
          </Pressable>
        </Link>
        <Link href={back} asChild>
          <Pressable>
            <View style={styles.back}>
              <Ionicons name="arrow-back" size={17} color={Colors.aiPurple} />
              <Text style={accountLink}>
                {web ? 'Back to home' : 'Introduction'}
              </Text>
            </View>
          </Pressable>
        </Link>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.scroll}
      >
        <View style={[column, styles.main, compact && styles.smallMain]}>
          <Animated.View
            entering={reduced ? undefined : FadeIn.duration(250)}
            style={[styles.frame, compact && styles.smallFrame]}
          >
            {!compact && (
              <View style={styles.art}>
                <Image
                  source={riverwalk}
                  contentFit="cover"
                  contentPosition={{ left: '77%', top: '50%' }}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  colors={['transparent', 'rgba(28,19,67,0.84)']}
                  style={styles.fade}
                >
                  <Text style={styles.artText}>
                    Move freely.{'\n'}Stay connected.
                  </Text>
                </LinearGradient>
              </View>
            )}
            <View style={[styles.form, compact && styles.smallForm]}>
              <View style={styles.intro}>
                <Text accessibilityRole="header" style={Typography.hero}>
                  {title}
                </Text>
                <Text style={Typography.body}>{description}</Text>
              </View>
              {!firebaseReady && (
                <View style={styles.notice}>
                  <Ionicons
                    name="information-circle-outline"
                    size={19}
                    color={Colors.aiPurple}
                  />
                  <Text style={styles.noticeText}>
                    Account services are offline in this preview. Connect
                    Firebase to enable them.
                  </Text>
                </View>
              )}
              {children}
              {error ? (
                <Text accessibilityRole="alert" selectable style={styles.error}>
                  {error}
                </Text>
              ) : null}
              {action}
              <View style={styles.links}>{footer}</View>
            </View>
          </Animated.View>
        </View>
        {web && <SiteFooter />}
      </ScrollView>
    </SafeAreaView>
  );
}

export const accountLink = {
  fontFamily: Fonts.bold,
  color: Colors.aiPurple,
  fontSize: 14,
  lineHeight: 22,
};
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.surface },
  nav: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 },
  scroll: { flexGrow: 1, backgroundColor: Colors.background },
  main: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.section,
  },
  smallMain: {
    paddingVertical: Spacing.xxxl,
    backgroundColor: Colors.surface,
    justifyContent: 'flex-start',
  },
  frame: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xxl,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 1070,
    boxShadow: '0 12px 48px rgba(46,28,87,0.08)',
  },
  smallFrame: {
    flexDirection: 'column',
    maxWidth: 448,
    boxShadow: 'none',
    borderRadius: 0,
    overflow: 'visible',
  },
  art: { flex: 0.92, justifyContent: 'flex-end' },
  fade: { padding: 38, paddingTop: 145 },
  artText: { ...Typography.hero, fontSize: 38, color: Colors.onAccent },
  form: { flex: 1, padding: '5%', gap: Spacing.lg, justifyContent: 'center' },
  smallForm: { padding: 0, flex: undefined },
  intro: { gap: 8, marginBottom: 8 },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.aiSurface,
    borderRadius: Radii.md,
    padding: 12,
    gap: 10,
  },
  noticeText: { ...Typography.caption, flex: 1, color: Colors.textSecondary },
  error: { ...Typography.body, color: Colors.danger, fontSize: 14 },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    minHeight: 40,
  },
});
