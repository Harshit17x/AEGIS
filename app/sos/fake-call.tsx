import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { AegisButton } from '../../components/AegisButton';
import { AegisInput } from '../../components/AegisInput';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Colors, Spacing, Typography } from '../../constants/theme';
import { FakeCallProfile } from '../../types';
import { formatCallTimer } from '../../utils/format';

const CALLER_PROFILES: FakeCallProfile[] = [
  {
    id: 'mom',
    name: 'Mom',
    label: 'Family • Mobile',
    phoneNumber: '+91 98201 44210',
    avatarColor: Colors.aiPurple,
  },
  {
    id: 'dad',
    name: 'Dad',
    label: 'Family • Mobile',
    phoneNumber: '+91 98201 44211',
    avatarColor: Colors.aiBlue,
  },
  {
    id: 'cab',
    name: 'Office Security Desk',
    label: 'Work • Verified',
    phoneNumber: '+91 22 4000 1200',
    avatarColor: Colors.success,
  },
];

type CallPhase = 'setup' | 'countdown' | 'ringing' | 'connected';

export default function FakeCallScreen() {
  const router = useRouter();
  const [selectedProfile, setSelectedProfile] = useState<FakeCallProfile>(CALLER_PROFILES[0]);
  const [customName, setCustomName] = useState('Mom');
  const [delaySeconds, setDelaySeconds] = useState(5);
  const [phase, setPhase] = useState<CallPhase>('setup');
  const [countdown, setCountdown] = useState(5);
  const [callSeconds, setCallSeconds] = useState(0);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (phase !== 'ringing') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.15, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    const vib = setInterval(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => null);
    }, 1500);
    return () => {
      loop.stop();
      clearInterval(vib);
    };
  }, [phase, pulse]);

  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdown <= 0) {
      setPhase('ringing');
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, countdown]);

  useEffect(() => {
    if (phase !== 'connected') return;
    const t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  if (phase === 'ringing' || phase === 'connected') {
    return (
      <ScreenContainer scroll={false} contentContainerStyle={styles.callScreen}>
        <View style={styles.simBanner}>
          <Text style={styles.simBannerText}>
            SIMULATED CALL — Does not contact a real person
          </Text>
        </View>

        <View style={styles.callerCenter}>
          <Animated.View
            style={[
              styles.avatar,
              {
                backgroundColor: selectedProfile.avatarColor,
                transform: [{ scale: phase === 'ringing' ? pulse : 1 }],
              },
            ]}
          >
            <Ionicons name="person" size={52} color="#FFFFFF" />
          </Animated.View>
          <Text style={styles.callerName}>{customName || selectedProfile.name}</Text>
          <Text style={styles.callerSub}>
            {phase === 'ringing'
              ? `Incoming call • ${selectedProfile.label}`
              : formatCallTimer(callSeconds)}
          </Text>
        </View>

        <View style={styles.callActions}>
          {phase === 'ringing' ? (
            <>
              <Pressable
                onPress={() => setPhase('setup')}
                style={[styles.circleBtn, { backgroundColor: Colors.sosRed }]}
              >
                <Ionicons name="close" size={30} color="#FFFFFF" />
                <Text style={styles.circleLabel}>Decline</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setCallSeconds(0);
                  setPhase('connected');
                }}
                style={[styles.circleBtn, { backgroundColor: Colors.success }]}
              >
                <Ionicons name="call" size={30} color="#FFFFFF" />
                <Text style={styles.circleLabel}>Answer</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => setPhase('setup')}
              style={[styles.circleBtn, { backgroundColor: Colors.sosRed }]}
            >
              <Ionicons name="call" size={30} color="#FFFFFF" />
              <Text style={styles.circleLabel}>End Call</Text>
            </Pressable>
          )}
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Fake Call Simulator</Text>
        <AegisButton
          title="Back"
          onPress={() => router.back()}
          variant="ghost"
          style={styles.backBtn}
        />
      </View>

      <GlassCard accent="ai" style={styles.card}>
        <Text style={styles.notice}>
          This is a realistic local call simulation to help you exit uncomfortable situations safely. It does not place a real phone call.
        </Text>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Caller Profile</Text>
        <View style={styles.profileRow}>
          {CALLER_PROFILES.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => {
                setSelectedProfile(p);
                setCustomName(p.name);
              }}
              style={[
                styles.profileChip,
                selectedProfile.id === p.id ? styles.profileChipActive : null,
              ]}
            >
              <Text style={styles.profileChipText}>{p.name}</Text>
            </Pressable>
          ))}
        </View>

        <AegisInput
          label="Custom Caller Name"
          value={customName}
          onChangeText={setCustomName}
          placeholder="Caller name"
        />

        <Text style={styles.sectionTitle}>Delay Before Ringing</Text>
        <View style={styles.profileRow}>
          {[0, 5, 15, 30].map((sec) => (
            <Pressable
              key={sec}
              onPress={() => setDelaySeconds(sec)}
              style={[
                styles.profileChip,
                delaySeconds === sec ? styles.profileChipActive : null,
              ]}
            >
              <Text style={styles.profileChipText}>
                {sec === 0 ? 'Now' : `${sec}s`}
              </Text>
            </Pressable>
          ))}
        </View>

        {phase === 'countdown' ? (
          <AegisButton
            title={`Ringing in ${countdown}s (Tap to Cancel)`}
            onPress={() => setPhase('setup')}
            variant="dangerOutline"
          />
        ) : (
          <AegisButton
            title="Schedule Fake Call"
            onPress={() => {
              if (delaySeconds === 0) {
                setPhase('ringing');
              } else {
                setCountdown(delaySeconds);
                setPhase('countdown');
              }
            }}
            icon="call"
          />
        )}
      </GlassCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...Typography.h1,
  },
  backBtn: {
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
  },
  card: {
    gap: Spacing.md,
  },
  notice: {
    ...Typography.body,
    fontSize: 13,
  },
  sectionTitle: {
    ...Typography.label,
    color: Colors.aiCyan,
  },
  profileRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  profileChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  profileChipActive: {
    borderColor: Colors.aiBlue,
    backgroundColor: Colors.aiSurface,
  },
  profileChipText: {
    color: Colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  callScreen: {
    justifyContent: 'space-between',
    paddingVertical: Spacing.xxl,
  },
  simBanner: {
    backgroundColor: Colors.surfaceElevated,
    padding: Spacing.sm,
    borderRadius: 10,
    alignItems: 'center',
  },
  simBannerText: {
    color: Colors.aiCyan,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  callerCenter: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callerName: {
    ...Typography.hero,
  },
  callerSub: {
    ...Typography.body,
  },
  callActions: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingBottom: Spacing.xl,
  },
  circleBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  circleLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
