import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { requestPasswordReset } from '../../services/firebase/auth';
import { isValidEmail } from '../../utils/validation';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!isValidEmail(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(email);
      Alert.alert(
        'Reset Email Sent',
        'Check your inbox for instructions to reset your password.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset email.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>
          Enter your registered email address to receive a password reset link.
        </Text>
      </View>

      <GlassCard style={styles.card}>
        <AegisInput
          label="Email Address"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          icon="mail-outline"
        />
        <AegisButton
          title="Send Reset Link"
          onPress={handleReset}
          loading={loading}
          icon="send-outline"
        />
        <AegisButton
          title="Back to Sign In"
          onPress={() => router.back()}
          variant="ghost"
        />
      </GlassCard>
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
});
