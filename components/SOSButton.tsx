import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Gradients } from '../constants/theme';

interface SOSButtonProps {
  countdownSeconds?: number;
  isActive?: boolean;
  loading?: boolean;
  onTrigger: () => void;
  onOpenActive?: () => void;
}

export function SOSButton({
  countdownSeconds = 5,
  isActive = false,
  loading = false,
  onTrigger,
  onOpenActive,
}: SOSButtonProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [holding, setHolding] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(countdownSeconds);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.14,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startHold = () => {
    if (isActive) {
      onOpenActive?.();
      return;
    }
    if (loading) return;

    setHolding(true);
    let remaining = Math.max(1, countdownSeconds);
    setSecondsLeft(remaining);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => null);

    timerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        setHolding(false);
        onTrigger();
      } else {
        setSecondsLeft(remaining);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => null);
      }
    }, 1000);
  };

  const cancelHold = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
    setSecondsLeft(countdownSeconds);
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[
          styles.outerRing,
          {
            transform: [{ scale: pulseAnim }],
            borderColor: isActive ? Colors.sosRed : Colors.sosRedGlow,
          },
        ]}
      />
      <Pressable
        onPressIn={startHold}
        onPressOut={cancelHold}
        accessibilityRole="button"
        accessibilityLabel={
          isActive
            ? 'SOS Active. Tap to view emergency status'
            : `Hold for ${countdownSeconds} seconds to trigger SOS`
        }
        style={({ pressed }) => [
          styles.pressable,
          { transform: [{ scale: pressed ? 0.96 : 1 }] },
        ]}
      >
        <LinearGradient
          colors={[...Gradients.sos]}
          style={styles.core}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {holding ? (
            <>
              <Text style={styles.countdownText}>{secondsLeft}</Text>
              <Text style={styles.subText}>KEEP HOLDING</Text>
            </>
          ) : isActive ? (
            <>
              <Text style={styles.sosText}>ACTIVE</Text>
              <Text style={styles.subText}>TAP TO MANAGE</Text>
            </>
          ) : (
            <>
              <Text style={styles.sosText}>SOS</Text>
              <Text style={styles.subText}>HOLD {countdownSeconds}s</Text>
            </>
          )}
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 210,
  },
  outerRing: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 2,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  pressable: {
    width: 158,
    height: 158,
    borderRadius: 79,
    shadowColor: Colors.sosRed,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius: 20,
    elevation: 12,
  },
  core: {
    flex: 1,
    borderRadius: 79,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  sosText: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 2,
  },
  countdownText: {
    color: '#FFFFFF',
    fontSize: 44,
    fontWeight: '900',
  },
  subText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 4,
  },
});
