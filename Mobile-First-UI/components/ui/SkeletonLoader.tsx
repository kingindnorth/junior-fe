import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Colors from '@/constants/colors';

export interface SkeletonLoaderProps {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
  testID?: string;
}

export function SkeletonLoader({
  width,
  height,
  borderRadius = 8,
  style,
  testID,
}: SkeletonLoaderProps) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    // Shimmer animation
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.5, {
          duration: 800,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(1, {
          duration: 800,
          easing: Easing.inOut(Easing.ease),
        })
      ),
      -1, // Infinite repeat
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
        },
        animatedStyle,
        style,
      ]}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: Colors.borderLight,
    overflow: 'hidden',
  },
});
