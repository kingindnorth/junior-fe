import React, { useEffect } from 'react';
import {
  View,
  Text,
  Modal as RNModal,
  Pressable,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/colors';

export interface ModalAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
}

export interface ModalProps {
  visible: boolean;
  title: string;
  message: string;
  primaryAction?: ModalAction;
  secondaryAction?: ModalAction;
  onClose: () => void;
  showCloseButton?: boolean;
  testID?: string;
  style?: ViewStyle;
}

export function Modal({
  visible,
  title,
  message,
  primaryAction,
  secondaryAction,
  onClose,
  showCloseButton = true,
  testID,
  style,
}: ModalProps) {
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 200 });
      scale.value = withSpring(1, {
        damping: 15,
        stiffness: 300,
      });
    } else {
      opacity.value = withTiming(0, { duration: 150 });
      scale.value = withTiming(0.9, { duration: 150 });
    }
  }, [visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const modalStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!visible) {
    return null;
  }

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            testID={`${testID}-backdrop`}
          />
        </Animated.View>

        <Animated.View
          style={[styles.modal, modalStyle, style]}
          testID={testID}
        >
          {showCloseButton && (
            <Pressable
              style={styles.closeButton}
              onPress={onClose}
              testID={`${testID}-close`}
            >
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </Pressable>
          )}

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.actions}>
            {secondaryAction && (
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  styles.buttonSecondary,
                  pressed && styles.buttonPressed,
                ]}
                onPress={secondaryAction.onPress}
                testID={`${testID}-secondary-action`}
              >
                <Text style={styles.buttonTextSecondary}>
                  {secondaryAction.label}
                </Text>
              </Pressable>
            )}

            {primaryAction && (
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  styles.buttonPrimary,
                  pressed && styles.buttonPressed,
                ]}
                onPress={primaryAction.onPress}
                testID={`${testID}-primary-action`}
              >
                <Text style={styles.buttonTextPrimary}>
                  {primaryAction.label}
                </Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
  },
  modal: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: Colors.black,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 4,
    zIndex: 1,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    marginBottom: 12,
    paddingRight: 32,
  },
  message: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 24,
    marginBottom: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonPrimary: {
    backgroundColor: Colors.primary,
  },
  buttonSecondary: {
    backgroundColor: Colors.primaryLight,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonTextPrimary: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.white,
  },
  buttonTextSecondary: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
});
