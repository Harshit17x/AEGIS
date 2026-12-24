import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

// Positions relative to the illustrated half of the panorama.
const points = [
  [5, 15, 11],
  [35, 9, 16],
  [64, 4, 12],
  [81, 43, 21],
  [18, 57, 15],
  [91, 28, 12],
] as const;

function Petal({ index }: { index: number }) {
  const [x, y, size] = points[index];
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withRepeat(
        withTiming(1, { duration: 6200 + index * 730, easing: Easing.linear }),
        -1,
      ),
    );
    return () => cancelAnimation(progress);
  }, [index, progress]);

  const drift = useAnimatedStyle(() => {
    const t = (progress.get() + index * 0.37) % 1;
    return {
      opacity: Math.sin(t * Math.PI) * 0.85,
      transform: [
        { translateX: Math.sin(t * Math.PI * 2) * 25 + t * 32 },
        { translateY: t * 150 },
        { rotate: `${t * 260 + index * 65}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ position: 'absolute', left: `${x}%`, top: `${y}%` }, drift]}
    >
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Path d="M1 17C1 8 8 3 18 3 17 13 11 18 1 17" fill="#F897CE" />
        <Path d="M1 17C10 15 13 10 18 3 17 13 11 18 1 17" fill="#FFD1E4" />
      </Svg>
    </Animated.View>
  );
}

export function Petals({ compact }: { compact: boolean }) {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { left: compact ? '0%' : '52%' }]}
    >
      {points.map((_, index) => (
        <Petal key={index} index={index} />
      ))}
    </View>
  );
}
