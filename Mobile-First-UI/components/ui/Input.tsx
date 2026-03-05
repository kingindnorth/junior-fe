import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  ViewStyle,
  TextInputProps,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/colors';

export type InputState = 'default' | 'error' | 'success' | 'disabled';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  success?: boolean;
  disabled?: boolean;
  secureTextEntry?: boolean;
  maxLength?: number;
  testID?: string;
  style?: ViewStyle;
}

export function Input({
  value,
  onChangeText,
  placeholder,
  label,
  error,
  success = false,
  disabled = false,
  secureTextEntry = false,
  maxLength,
  testID,
  style,
  ...rest
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const getInputState = (): InputState => {
    if (disabled) return 'disabled';
    if (error) return 'error';
    if (success) return 'success';
    return 'default';
  };

  const inputState = getInputState();

  const getContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      ...styles.inputContainer,
    };

    if (isFocused && !disabled) {
      return { ...baseStyle, ...styles.inputFocused };
    }

    switch (inputState) {
      case 'error':
        return { ...baseStyle, ...styles.inputError };
      case 'success':
        return { ...baseStyle, ...styles.inputSuccess };
      case 'disabled':
        return { ...baseStyle, ...styles.inputDisabled };
      default:
        return baseStyle;
    }
  };

  const getRightIcon = () => {
    if (secureTextEntry) {
      return (
        <Pressable
          onPress={() => setIsPasswordVisible(!isPasswordVisible)}
          style={styles.iconButton}
          testID={`${testID}-toggle-password`}
        >
          <Ionicons
            name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={Colors.textSecondary}
          />
        </Pressable>
      );
    }

    if (inputState === 'error') {
      return (
        <Ionicons
          name="alert-circle"
          size={20}
          color={Colors.error}
          style={styles.icon}
        />
      );
    }

    if (inputState === 'success') {
      return (
        <Ionicons
          name="checkmark-circle"
          size={20}
          color={Colors.accent}
          style={styles.icon}
        />
      );
    }

    return null;
  };

  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      
      <View style={getContainerStyle()}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          editable={!disabled}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          maxLength={maxLength}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          testID={testID}
          {...rest}
        />
        {getRightIcon()}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
      
      {maxLength && (
        <Text style={styles.charCount}>
          {value.length}/{maxLength}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.white,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  inputFocused: {
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorLight,
  },
  inputSuccess: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentLight,
  },
  inputDisabled: {
    borderColor: Colors.borderLight,
    backgroundColor: Colors.borderLight,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    paddingVertical: 12,
  },
  icon: {
    marginLeft: 8,
  },
  iconButton: {
    marginLeft: 8,
    padding: 4,
  },
  errorText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.error,
    marginTop: 4,
  },
  charCount: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: 'right',
  },
});
