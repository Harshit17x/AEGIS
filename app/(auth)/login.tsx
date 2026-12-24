import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { Account, accountLink } from '../../components/public/account';
import { Typography } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../utils/validation';

export default function LoginScreen() {
  const { signIn, firebaseReady } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (loading) return;
    if (!isValidEmail(email)) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    if (!firebaseReady)
      return setError('Sign-in is unavailable in this preview.');
    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
      router.replace('/(tabs)/home');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sign-in failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Account
      title="Welcome back"
      description="Sign in to manage your contacts, trips and alerts."
      error={error}
      action={
        <AegisButton title="Sign in" onPress={handleLogin} loading={loading} />
      }
      footer={
        <>
          <Text style={Typography.body}>New to Aegis?</Text>
          <Link href="/(auth)/register" style={accountLink}>
            Create an account
          </Link>
        </>
      }
    >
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
        label="Password"
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
        isPassword
        autoComplete="current-password"
        onSubmitEditing={handleLogin}
        returnKeyType="go"
        icon="lock-closed-outline"
      />
      <View style={{ alignItems: 'flex-end' }}>
        <Link href="/(auth)/forgot-password" style={accountLink}>
          Forgot password?
        </Link>
      </View>
    </Account>
  );
}
