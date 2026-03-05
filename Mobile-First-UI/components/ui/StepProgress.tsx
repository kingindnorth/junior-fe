import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/colors';

export type StepStatus = 'pending' | 'active' | 'completed' | 'error';

export interface Step {
  label: string;
  status: StepStatus;
}

export interface StepProgressProps {
  steps: Step[];
  currentStep: number;
  testID?: string;
  style?: ViewStyle;
}

export function StepProgress({
  steps,
  currentStep,
  testID,
  style,
}: StepProgressProps) {
  return (
    <View style={[styles.container, style]} testID={testID}>
      {steps.map((step, index) => (
        <View key={index} style={styles.stepContainer}>
          <StepIndicator
            step={step}
            index={index}
            isLast={index === steps.length - 1}
            isCurrent={index === currentStep}
          />
        </View>
      ))}
    </View>
  );
}

interface StepIndicatorProps {
  step: Step;
  index: number;
  isLast: boolean;
  isCurrent: boolean;
}

function StepIndicator({ step, index, isLast, isCurrent }: StepIndicatorProps) {
  const scale = useSharedValue(isCurrent ? 1 : 0.9);
  const opacity = useSharedValue(1);

  useEffect(() => {
    scale.value = withTiming(isCurrent ? 1.1 : 1, {
      duration: 300,
      easing: Easing.out(Easing.ease),
    });

    if (isCurrent) {
      // Pulse animation for current step
      const pulse = () => {
        opacity.value = withTiming(0.7, { duration: 800 }, () => {
          opacity.value = withTiming(1, { duration: 800 });
        });
      };
      pulse();
      const interval = setInterval(pulse, 1600);
      return () => clearInterval(interval);
    } else {
      opacity.value = withTiming(1, { duration: 300 });
    }
  }, [isCurrent]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const getIndicatorContent = () => {
    switch (step.status) {
      case 'completed':
        return (
          <Ionicons name="checkmark" size={16} color={Colors.white} />
        );
      case 'error':
        return (
          <Ionicons name="close" size={16} color={Colors.white} />
        );
      case 'active':
        return (
          <View style={styles.activeIndicator} />
        );
      default:
        return null;
    }
  };

  const getIndicatorStyle = () => {
    switch (step.status) {
      case 'completed':
        return styles.indicatorCompleted;
      case 'active':
        return styles.indicatorActive;
      case 'error':
        return styles.indicatorError;
      default:
        return styles.indicatorPending;
    }
  };

  const getLineStyle = () => {
    if (step.status === 'completed') {
      return styles.lineCompleted;
    }
    return styles.linePending;
  };

  return (
    <View style={styles.stepWrapper}>
      <View style={styles.indicatorRow}>
        <Animated.View
          style={[styles.indicator, getIndicatorStyle(), animatedStyle]}
        >
          {getIndicatorContent()}
        </Animated.View>
        {!isLast && <View style={[styles.line, getLineStyle()]} />}
      </View>
      <Text
        style={[
          styles.label,
          step.status === 'active' && styles.labelActive,
          step.status === 'completed' && styles.labelCompleted,
        ]}
      >
        {step.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
  },
  stepContainer: {
    flex: 1,
  },
  stepWrapper: {
    alignItems: 'center',
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 8,
  },
  indicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  indicatorPending: {
    backgroundColor: Colors.white,
    borderColor: Colors.border,
  },
  indicatorActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  indicatorCompleted: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  indicatorError: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  activeIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.white,
  },
  line: {
    flex: 1,
    height: 2,
    marginLeft: 8,
  },
  linePending: {
    backgroundColor: Colors.border,
  },
  lineCompleted: {
    backgroundColor: Colors.accent,
  },
  label: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  labelActive: {
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  labelCompleted: {
    color: Colors.accent,
  },
});
