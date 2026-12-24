import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../utils/validation';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, firebaseReady } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
      router.replace('/(tabs)/home');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      setError(message);
      Alert.alert('Sign In Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={28} color={Colors.aiCyan} />
        </View>
        <Text style={styles.title}>Welcome back to AEGIS</Text>
        <Text style={styles.subtitle}>
          Sign in to access your emergency network, live GPS sharing, and AI safety tools.
        </Text>
      </View>

      {!firebaseReady ? (
        <GlassCard accent="warning">
          <Text style={styles.warnTitle}>Firebase Configuration Required</Text>
          <Text style={styles.warnText}>
            Copy .env.example to .env and add your EXPO_PUBLIC_FIREBASE_* keys to enable authentication and Firestore sync.
          </Text>
        </GlassCard>
      ) : null}

      <GlassCard style={styles.formCard}>
        <AegisInput
          label="Email Address"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          icon="mail-outline"
        />
        <AegisInput
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          isPassword
          icon="lock-closed-outline"
        />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <AegisButton
          title="Sign In"
          onPress={handleLogin}
          loading={loading}
          icon="log-in-outline"
        />

        <Link href="/(auth)/forgot-password" style={styles.link}>
          Forgot password?
        </Link>
      </GlassCard>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>New to AEGIS? </Text>
        <Link href="/(auth)/register" style={styles.linkBold}>
          Create an account
        </Link>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.sm,
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  title: {
    ...Typography.h1,
  },
  subtitle: {
    ...Typography.body,
  },
  warnTitle: {
    ...Typography.h3,
    color: Colors.warning,
    marginBottom: 4,
  },
  warnText: {
    ...Typography.body,
    fontSize: 13,
  },
  formCard: {
    gap: Spacing.md,
  },
  errorText: {
    color: Colors.sosRed,
    fontSize: 13,
  },
  link: {
    color: Colors.aiCyan,
    fontSize: 13,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    ...Typography.body,
  },
  linkBold: {
    color: Colors.aiBlue,
    fontWeight: '700',
    fontSize: 14,
  },
});
