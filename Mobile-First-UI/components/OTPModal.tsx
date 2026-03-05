import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  Keyboard,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Colors from "@/constants/colors";

interface OTPModalProps {
  visible: boolean;
  target: string;
  onVerify: (otp: string) => Promise<boolean>;
  onResend: () => Promise<void>;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

export default function OTPModal({
  visible,
  target,
  onVerify,
  onResend,
  onClose,
  title = "Enter OTP",
  subtitle,
}: OTPModalProps) {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS);
  const [resending, setResending] = useState(false);

  const inputRefs = useRef<(TextInput | null)[]>([]);
  const shakeValue = useSharedValue(0);
  const slideY = useSharedValue(60);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      slideY.value = withSpring(0, { damping: 20, stiffness: 200 });
      opacity.value = withTiming(1, { duration: 200 });
      setOtp(Array(OTP_LENGTH).fill(""));
      setError("");
      setSuccess(false);
      setResendTimer(RESEND_SECONDS);
      setTimeout(() => inputRefs.current[0]?.focus(), 300);
    } else {
      slideY.value = withTiming(60, { duration: 200 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      setResendTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [visible]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideY.value }],
    opacity: opacity.value,
  }));

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeValue.value }],
  }));

  const triggerShake = () => {
    shakeValue.value = withSpring(10, { damping: 3, stiffness: 800 }, () => {
      shakeValue.value = withSpring(-10, {}, () => {
        shakeValue.value = withSpring(6, {}, () => {
          shakeValue.value = withSpring(0);
        });
      });
    });
  };

  const handleChange = useCallback(
    (text: string, index: number) => {
      const digit = text.replace(/[^0-9]/g, "").slice(-1);
      const newOtp = [...otp];
      newOtp[index] = digit;
      setOtp(newOtp);
      setError("");

      if (digit && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [otp]
  );

  const handleKeyPress = useCallback(
    (key: string, index: number) => {
      if (key === "Backspace" && !otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
      }
    },
    [otp]
  );

  const handleVerify = async () => {
    const otpStr = otp.join("");
    if (otpStr.length < OTP_LENGTH) {
      setError("Please enter all 6 digits");
      triggerShake();
      return;
    }
    setLoading(true);
    setError("");
    try {
      const ok = await onVerify(otpStr);
      if (ok) {
        setSuccess(true);
        Keyboard.dismiss();
        setTimeout(() => onClose(), 1200);
      } else {
        setError("Invalid OTP. Please try again.");
        triggerShake();
        setOtp(Array(OTP_LENGTH).fill(""));
        setTimeout(() => inputRefs.current[0]?.focus(), 100);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0 || resending) return;
    setResending(true);
    try {
      await onResend();
      setResendTimer(RESEND_SECONDS);
      setOtp(Array(OTP_LENGTH).fill(""));
      setError("");
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } finally {
      setResending(false);
    }
  };

  const filled = otp.join("").length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={Keyboard.dismiss}>
        <Animated.View style={[styles.sheet, containerStyle]}>
          <View style={styles.handle} />

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>

          {success ? (
            <View style={styles.successContainer}>
              <View style={styles.successIcon}>
                <Ionicons name="checkmark" size={36} color={Colors.white} />
              </View>
              <Text style={styles.successText}>Verified!</Text>
            </View>
          ) : (
            <>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>
                {subtitle ?? `OTP sent to ${target}`}
              </Text>

              <Animated.View style={[styles.otpRow, shakeStyle]}>
                {otp.map((digit, i) => (
                  <TextInput
                    key={i}
                    ref={(r) => {
                      inputRefs.current[i] = r;
                    }}
                    style={[
                      styles.otpBox,
                      digit ? styles.otpBoxFilled : null,
                      error ? styles.otpBoxError : null,
                    ]}
                    value={digit}
                    onChangeText={(t) => handleChange(t, i)}
                    onKeyPress={({ nativeEvent }) =>
                      handleKeyPress(nativeEvent.key, i)
                    }
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                    testID={`otp-input-${i}`}
                  />
                ))}
              </Animated.View>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable
                style={[
                  styles.verifyBtn,
                  filled < OTP_LENGTH && styles.verifyBtnDisabled,
                ]}
                onPress={handleVerify}
                disabled={filled < OTP_LENGTH || loading}
              >
                {loading ? (
                  <ActivityIndicator color={Colors.white} size="small" />
                ) : (
                  <Text style={styles.verifyBtnText}>Verify OTP</Text>
                )}
              </Pressable>

              <View style={styles.resendRow}>
                <Text style={styles.resendLabel}>Didn't receive OTP? </Text>
                <Pressable onPress={handleResend} disabled={resendTimer > 0 || resending}>
                  {resending ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : resendTimer > 0 ? (
                    <Text style={styles.resendTimer}>
                      Resend in {resendTimer}s
                    </Text>
                  ) : (
                    <Text style={styles.resendLink}>Resend OTP</Text>
                  )}
                </Pressable>
              </View>

              <Text style={styles.hintText}>Hint: use 123456</Text>
            </>
          )}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 28,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 40 : 28,
    alignItems: "center",
    minHeight: 360,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: 24,
  },
  closeBtn: {
    position: "absolute",
    top: 20,
    right: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.text,
    fontFamily: "Inter_700Bold",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 20,
  },
  otpRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  otpBox: {
    width: 46,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.primaryMuted,
    textAlign: "center",
    fontSize: 22,
    fontWeight: "700",
    color: Colors.text,
    fontFamily: "Inter_700Bold",
  },
  otpBoxFilled: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  otpBoxError: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorLight,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 12,
    textAlign: "center",
  },
  verifyBtn: {
    width: "100%",
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  verifyBtnDisabled: {
    backgroundColor: Colors.border,
  },
  verifyBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  resendRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  resendLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
  },
  resendTimer: {
    fontSize: 13,
    color: Colors.textMuted,
    fontFamily: "Inter_500Medium",
  },
  resendLink: {
    fontSize: 13,
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  hintText: {
    marginTop: 12,
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
  },
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingTop: 40,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  successText: {
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
});
