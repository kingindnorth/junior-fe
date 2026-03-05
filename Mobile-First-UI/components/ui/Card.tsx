import React from 'react';
import { Pressable, View, StyleSheet, ViewStyle } from 'react-native';
import Colors from '@/constants/colors';

export type CardVariant = 'elevated' | 'outlined' | 'filled';

export interface CardProps {
  variant?: CardVariant;
  children: React.ReactNode;
  onPress?: () => void;
  selected?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
}

export function Card({
  variant = 'elevated',
  children,
  onPress,
  selected = false,
  disabled = false,
  testID,
  style,
}: CardProps) {
  const getCardStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      ...styles.base,
    };

    if (disabled) {
      return { ...baseStyle, ...styles.disabled };
    }

    if (selected) {
      return { ...baseStyle, ...styles.selected };
    }

    switch (variant) {
      case 'elevated':
        return { ...baseStyle, ...styles.elevated };
      case 'outlined':
        return { ...baseStyle, ...styles.outlined };
      case 'filled':
        return { ...baseStyle, ...styles.filled };
      default:
        return baseStyle;
    }
  };

  const content = <View style={styles.content}>{children}</View>;

  if (onPress) {
    return (
      <Pressable
        style={({ pressed }) => [
          getCardStyle(),
          pressed && !disabled && styles.pressed,
          style,
        ]}
        onPress={onPress}
        disabled={disabled}
        testID={testID}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[getCardStyle(), style]} testID={testID}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  elevated: {
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  outlined: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filled: {
    backgroundColor: Colors.primaryMuted,
  },
  selected: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  disabled: {
    backgroundColor: Colors.borderLight,
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  content: {
    padding: 16,
  },
});
