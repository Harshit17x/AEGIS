import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

export function usePulse(active: boolean, duration: number) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!active || reduced) {
      scale.set(1);
      return;
    }
    scale.set(
      withRepeat(
        withTiming(1.12, { duration, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(scale);
  }, [active, duration, reduced, scale]);

  return useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
}
