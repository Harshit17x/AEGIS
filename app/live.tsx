import { useLocalSearchParams } from 'expo-router';
import { httpsCallable } from 'firebase/functions';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AegisButton } from '../components/AegisButton';
import { Brand } from '../components/brand';
import { GlassCard } from '../components/GlassCard';
import { ScreenContainer } from '../components/ScreenContainer';
import { Colors, Spacing, Typography } from '../constants/theme';
import { getFirebaseServices } from '../services/firebase/client';
import type { GeoPoint } from '../types';
import { formatCoordinates } from '../utils/format';

type SharedPoint = {
  currentLocation: GeoPoint;
  expiresAt: number;
  updatedAt: number | null;
};
type LinkParams = { session: string; token: string };
type Result =
  SharedPoint | 'expired' | 'invalid' | 'unavailable' | 'offline' | 'loading';

const problems = {
  invalid: 'Open the complete location link from the sender.',
  expired: 'Sharing has stopped or this link has expired.',
  unavailable: 'Live sharing is not configured in this preview.',
  offline:
    'Could not refresh the location. Check your connection and try again.',
};

function Viewer({ session, token }: LinkParams) {
  const [result, setResult] = useState<Result>('loading');
  const [attempt, setAttempt] = useState(0);
  const { functions } = getFirebaseServices();
  useEffect(() => {
    if (!functions) return;
    let active = true;
    let next: ReturnType<typeof setTimeout>;
    let expiry: ReturnType<typeof setTimeout>;
    const read = httpsCallable<LinkParams, SharedPoint>(
      functions,
      'viewLiveShare',
      { timeout: 10000 },
    );
    function stop() {
      active = false;
      clearTimeout(next);
      clearTimeout(expiry);
    }
    function expire() {
      stop();
      setResult('expired');
    }
    async function refresh() {
      try {
        const { data } = await read({ session, token });
        if (!active) return;
        const remaining = data.expiresAt - Date.now();
        if (remaining <= 0) return expire();
        setResult(data);
        clearTimeout(expiry);
        expiry = setTimeout(expire, remaining);
        next = setTimeout(refresh, 10000);
      } catch (error) {
        if (!active) return;
        stop();
        const code = (error as { code?: string }).code;
        if (code === 'functions/failed-precondition') setResult('expired');
        else if (
          code === 'functions/not-found' ||
          code === 'functions/permission-denied' ||
          code === 'functions/invalid-argument'
        )
          setResult('invalid');
        else setResult('offline');
      }
    }
    void refresh();
    return stop;
  }, [functions, session, token, attempt]);

  if (!functions)
    return <Text style={Typography.body}>{problems.unavailable}</Text>;
  if (result === 'loading')
    return (
      <ActivityIndicator
        accessibilityLabel="Checking sharing link"
        color={Colors.aiPurple}
      />
    );
  if (typeof result === 'string') {
    return (
      <>
        <Text accessibilityRole="alert" style={Typography.body}>
          {problems[result]}
        </Text>
        {result === 'offline' && (
          <AegisButton
            title="Try again"
            onPress={() => {
              setResult('loading');
              setAttempt(attempt + 1);
            }}
          />
        )}
      </>
    );
  }

  const { latitude, longitude, timestamp } = result.currentLocation;
  const time = timestamp || result.updatedAt;
  return (
    <>
      <Text style={Typography.label}>Last shared position</Text>
      <Text selectable style={Typography.h2}>
        {formatCoordinates(latitude, longitude)}
      </Text>
      <Text style={Typography.body}>
        {time
          ? 'Recorded ' + new Date(time).toLocaleString()
          : 'Recording time unavailable'}
      </Text>
      <Text style={Typography.body}>
        This page checks for updates every 10 seconds. The position may be older
        if the sender closes Aegis or loses signal.
      </Text>
      <AegisButton
        title="Open in Google Maps"
        icon="map-outline"
        onPress={() =>
          Linking.openURL(
            `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
          )
        }
      />
      <Text style={Typography.caption}>
        The link expires {new Date(result.expiresAt).toLocaleString()}. Please
        keep it private.
      </Text>
    </>
  );
}

export default function SharedLocationPage() {
  const { session, token } = useLocalSearchParams<LinkParams>();
  const valid =
    typeof session === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/.test(session) &&
    typeof token === 'string' &&
    token.length > 0;
  return (
    <ScreenContainer maxWidth={540} contentContainerStyle={styles.page}>
      <View style={styles.brand}>
        <Brand />
      </View>
      <GlassCard style={styles.card}>
        <Text accessibilityRole="header" style={Typography.h1}>
          Shared location
        </Text>
        {valid ? (
          <Viewer key={session + ':' + token} session={session} token={token} />
        ) : (
          <Text style={Typography.body}>{problems.invalid}</Text>
        )}
      </GlassCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', gap: Spacing.xxl },
  brand: { alignSelf: 'center' },
  card: { gap: Spacing.lg, padding: Spacing.xxl },
});
