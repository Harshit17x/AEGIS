import { Link } from 'expo-router';
import React, { useState } from 'react';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { Account, accountLink } from '../../components/public/account';
import { useAuth } from '../../context/AuthContext';
import { requestPasswordReset } from '../../services/firebase/auth';
import { isValidEmail } from '../../utils/validation';

export default function ForgotPasswordScreen() {
  const { firebaseReady } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    if (loading) return;
    if (!isValidEmail(email)) return setError('Enter a valid email address.');
    if (!firebaseReady)
      return setError('Password reset is unavailable in this preview.');
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to send reset email.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Account
      title={sent ? 'Check your inbox' : 'Reset password'}
      description={
        sent
          ? 'If this email is registered, you’ll receive a link to set a new password.'
          : 'Enter your account email and we’ll send you a reset link.'
      }
      error={error}
      action={
        sent ? (
          <AegisButton
            variant="secondary"
            title="Try another email"
            onPress={() => setSent(false)}
          />
        ) : (
          <AegisButton
            title="Send reset link"
            onPress={handleReset}
            loading={loading}
          />
        )
      }
      footer={
        <Link href="/(auth)/login" replace style={accountLink}>
          Back to sign in
        </Link>
      }
    >
      {!sent && (
        <AegisInput
          label="Email address"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          autoComplete="email"
          autoCapitalize="none"
          keyboardType="email-address"
          icon="mail-outline"
          onSubmitEditing={handleReset}
        />
      )}
    </Account>
  );
}
