import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import {
  isStrongPassword,
  isValidEmail,
  isValidPhoneNumber,
} from '../../utils/validation';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');
    if (displayName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.trim() && !isValidPhoneNumber(phone)) {
      setError('Please enter a valid phone number.');
      return;
    }
    const pwCheck = isStrongPassword(password);
    if (!pwCheck.valid) {
      setError(pwCheck.message || 'Invalid password.');
      return;
    }

    setLoading(true);
    try {
      await signUp({ email, password, displayName, phone });
      router.replace('/(tabs)/home');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setError(msg);
      Alert.alert('Registration Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Create AEGIS Account</Text>
        <Text style={styles.subtitle}>
          Set up your personal security profile to connect trusted contacts and SOS tracking.
        </Text>
      </View>

      <GlassCard style={styles.card}>
        <AegisInput
          label="Full Name"
          placeholder="e.g., Ananya Sharma"
          value={displayName}
          onChangeText={setDisplayName}
          icon="person-outline"
        />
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
          label="Phone Number (Optional)"
          placeholder="+91 98765 43210"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          icon="call-outline"
        />
        <AegisInput
          label="Password"
          placeholder="Min 8 chars, 1 uppercase, 1 number"
          value={password}
          onChangeText={setPassword}
          isPassword
          icon="lock-closed-outline"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <AegisButton
          title="Create Account"
          onPress={handleRegister}
          loading={loading}
          icon="shield-checkmark-outline"
        />
      </GlassCard>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Link href="/(auth)/login" style={styles.link}>
          Sign In
        </Link>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  header: {
    gap: Spacing.xs,
  },
  title: {
    ...Typography.h1,
  },
  subtitle: {
    ...Typography.body,
  },
  card: {
    gap: Spacing.md,
  },
  error: {
    color: Colors.sosRed,
    fontSize: 13,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    ...Typography.body,
  },
  link: {
    color: Colors.aiBlue,
    fontWeight: '700',
    fontSize: 14,
  },
});
