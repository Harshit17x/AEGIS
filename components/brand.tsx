import React, { useEffect, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Colors, Fonts } from '../constants/theme';

export function Shield({
  size = 40,
  animate = false,
}: {
  size?: number;
  animate?: boolean;
}) {
  const id = 'shield' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!animate || reduced) return;
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) }),
          withTiming(0, { duration: 850 }),
          withDelay(2900, withTiming(0, { duration: 1 })),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(pulse);
  }, [animate, pulse, reduced]);
  const motion = useAnimatedStyle(
    () => ({
      transform: [
        { translateY: -pulse.get() * size * 0.045 },
        { scale: 1 + pulse.get() * 0.08 },
      ],
    }),
    [size],
  );
  return (
    <View style={{ width: size, height: size }} accessible={false}>
      <Svg width={size} height={size} viewBox="0 0 44 44">
        <Defs>
          <LinearGradient id={id} x1="12%" y1="0%" x2="85%" y2="90%">
            <Stop stopColor="#AA7BFF" />
            <Stop offset=".48" stopColor={Colors.violet} />
            <Stop offset="1" stopColor="#4030BE" />
          </LinearGradient>
        </Defs>
        <Path
          fill={`url(#${id})`}
          d="M20 1.8a5 5 0 0 1 4 0l14.7 6.1c1.5.6 2.3 1.9 2.2 3.6C40.3 26.8 34 36 23.7 41.8a3.6 3.6 0 0 1-3.4 0C10 36 3.7 26.8 3.1 11.5 3 9.8 3.8 8.5 5.3 7.9Z"
        />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, motion]}>
        <Svg width={size} height={size} viewBox="0 0 44 44">
          <Path
            fill="white"
            d="M20.6 10.7c.57-1.1 2.23-1.1 2.8 0l9.2 18.2c.44.89-.5 1.8-1.37 1.34L22 25.1l-9.23 5.14c-.87.46-1.81-.45-1.37-1.34Z"
          />
          <Path
            fill="#DBCCFF"
            d="M22 10v15.1l9.23 5.14c.87.46 1.81-.45 1.37-1.34Z"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function Brand({
  compact = false,
  animate = false,
}: {
  compact?: boolean;
  animate?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Shield size={compact ? 32 : 42} animate={animate} />
      <Text style={[styles.name, compact && styles.compact]}>Aegis</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  name: {
    fontFamily: Fonts.display,
    fontSize: 29,
    letterSpacing: -1.4,
    color: Colors.textPrimary,
    paddingBottom: 4,
  },
  compact: { fontSize: 23, letterSpacing: -1, paddingBottom: 3 },
});
