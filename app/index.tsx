import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Colors, Gradients } from '../constants/theme';
import { useAuth } from '../context/AuthContext';

export default function SplashScreen() {
  const router = useRouter();
  const { user, loading, onboardingCompleted } = useAuth();
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 45,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, opacityAnim]);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      if (!onboardingCompleted) {
        router.replace('/(auth)/onboarding');
      } else if (!user) {
        router.replace('/(auth)/login');
      } else {
        router.replace('/(tabs)/home');
      }
    }, 1100);
    return () => clearTimeout(timer);
  }, [loading, onboardingCompleted, user, router]);

  return (
    <LinearGradient colors={[...Gradients.background]} style={styles.container}>
      <Animated.View
        style={[
          styles.logoWrap,
          { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <LinearGradient colors={[...Gradients.ai]} style={styles.shieldCircle}>
          <Ionicons name="shield-checkmark" size={54} color="#FFFFFF" />
        </LinearGradient>
        <Text style={styles.title}>AEGIS</Text>
        <Text style={styles.subtitle}>AI-POWERED PERSONAL SECURITY</Text>
      </Animated.View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>Privacy-First • Real-Time Protection</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    alignItems: 'center',
    gap: 14,
  },
  shieldCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.aiPurple,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 12,
  },
  title: {
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 6,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    color: Colors.aiCyan,
  },
  footer: {
    position: 'absolute',
    bottom: 48,
  },
  footerText: {
    fontSize: 12,
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
});
