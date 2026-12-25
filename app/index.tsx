import { Redirect, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Brand } from '../components/brand';
import { Landing } from '../components/public/landing';
import { Colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';

export default function EntryScreen() {
  const { user, loading, onboardingCompleted } = useAuth();
  const { section } = useLocalSearchParams<{ section?: string }>();
  if (loading) {
    return (
      <View style={styles.loading}>
        <Brand animate />
      </View>
    );
  }
  if (user) return <Redirect href="/(tabs)/home" />;
  if (process.env.EXPO_OS === 'web')
    return <Landing key={section} section={section} />;
  return (
    <Redirect
      href={onboardingCompleted ? '/(auth)/login' : '/(auth)/onboarding'}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
