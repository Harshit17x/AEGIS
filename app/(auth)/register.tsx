import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { Account, accountLink } from '../../components/public/account';
import { Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import {
  isStrongPassword,
  isValidEmail,
  isValidPhoneNumber,
} from '../../utils/validation';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp, firebaseReady } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (loading) return;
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

    if (!firebaseReady)
      return setError('Registration is unavailable in this preview.');
    setLoading(true);
    try {
      await signUp({ email, password, displayName, phone });
      router.replace('/(tabs)/home');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Account
      title="Create an account"
      description="Set up your profile, then choose who you want to keep close."
      error={error}
      action={
        <AegisButton
          title="Create account"
          onPress={handleRegister}
          loading={loading}
        />
      }
      footer={
        <>
          <Text style={Typography.body}>Already have an account?</Text>
          <Link href="/(auth)/login" style={accountLink}>
            Sign in
          </Link>
        </>
      }
    >
      <AegisInput
        label="Full name"
        autoComplete="name"
        placeholder="Your full name"
        value={displayName}
        onChangeText={setDisplayName}
        icon="person-outline"
      />
      <AegisInput
        label="Email address"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        icon="mail-outline"
      />
      <AegisInput
        label="Phone number (optional)"
        placeholder="+91 98765 43210"
        value={phone}
        onChangeText={setPhone}
        autoComplete="tel"
        keyboardType="phone-pad"
        icon="call-outline"
      />
      <AegisInput
        label="Password"
        placeholder="Min 8 chars, 1 uppercase, 1 number"
        value={password}
        onChangeText={setPassword}
        isPassword
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={handleRegister}
        icon="lock-closed-outline"
      />
    </Account>
  );
}
