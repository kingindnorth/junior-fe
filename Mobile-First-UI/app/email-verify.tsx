import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  Platform,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import OTPModal from "@/components/OTPModal";
import { sendEmailOTP, verifyEmailOTP, getMockParentEmail } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import {
  trackScreenView,
  trackCTAClick,
  trackVerificationSuccess,
  trackVerificationFailure,
} from "@/services/analytics";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmailVerifyScreen() {
  const insets = useSafeAreaInsets();
  const { juniorEmail, setJuniorEmail, setEmailVerified, isEmailVerified, parentEmail } =
    useOnboarding();
  const parentEmailMock = getMockParentEmail();

  const [email, setEmail] = useState(juniorEmail);
  const [emailError, setEmailError] = useState("");
  const [sending, setSending] = useState(false);
  const [otpVisible, setOtpVisible] = useState(false);

  React.useEffect(() => {
    trackScreenView("email_verify");
  }, []);

  const validateEmail = (value: string): string => {
    if (!value) return "Email is required";
    if (!EMAIL_REGEX.test(value)) return "Please enter a valid email address";
    if (value.toLowerCase() === parentEmailMock.toLowerCase())
      return "Junior's email cannot be the same as parent's email";
    return "";
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError) setEmailError(validateEmail(text));
  };

  const handleSendOTP = async () => {
    const err = validateEmail(email);
    if (err) {
      setEmailError(err);
      return;
    }
    setSending(true);
    try {
      const res = await sendEmailOTP(email);
      if (res.success) {
        setJuniorEmail(email);
        setOtpVisible(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (otp: string): Promise<boolean> => {
    const res = await verifyEmailOTP(email, otp);
    if (res.success) {
      setEmailVerified(true);
      trackVerificationSuccess("email_otp");
    } else {
      trackVerificationFailure("email_otp", "invalid_otp");
    }
    return res.success;
  };

  const handleResend = async () => {
    await sendEmailOTP(email);
  };

  const handleContinue = () => {
    trackCTAClick("continue", "email_verify");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/pan-verify");
  };

  const isValid = EMAIL_REGEX.test(email) && email.toLowerCase() !== parentEmailMock.toLowerCase();

  return (
    <View style={styles.root}>
      <ProgressHeader title="Email Verification" step={5} totalSteps={7} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.iconWrap}>
            <Ionicons name="mail-outline" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Verify Email Address</Text>
          <Text style={styles.subtitle}>
            Enter the junior account holder's email address. This will be used
            for statements and alerts.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text style={styles.fieldLabel}>Email Address</Text>
          <View
            style={[
              styles.inputWrap,
              emailError ? styles.inputWrapError : null,
              isEmailVerified ? styles.inputWrapSuccess : null,
            ]}
          >
            <Ionicons
              name="mail-outline"
              size={20}
              color={emailError ? Colors.error : isEmailVerified ? Colors.accent : Colors.textMuted}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.emailInput}
              value={email}
              onChangeText={handleEmailChange}
              onBlur={() => setEmailError(validateEmail(email))}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="junior@example.com"
              placeholderTextColor={Colors.textMuted}
              editable={!isEmailVerified}
              testID="email-input"
            />
            {isEmailVerified && (
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={Colors.accent}
                style={{ marginRight: 14 }}
              />
            )}
          </View>

          {emailError ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={14} color={Colors.error} />
              <Text style={styles.errorText}>{emailError}</Text>
            </View>
          ) : null}

          <View style={styles.parentNote}>
            <Ionicons name="shield-outline" size={14} color={Colors.textMuted} />
            <Text style={styles.parentNoteText}>
              Parent email ({parentEmailMock}) cannot be used
            </Text>
          </View>
        </Animated.View>

        {isEmailVerified && (
          <Animated.View
            entering={FadeInDown.duration(300)}
            style={styles.verifiedBanner}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={Colors.accent}
            />
            <Text style={styles.verifiedText}>
              Email address verified successfully
            </Text>
          </Animated.View>
        )}

        <Animated.View
          entering={FadeInDown.delay(300).springify()}
          style={styles.infoBox}
        >
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={Colors.primary}
          />
          <Text style={styles.infoText}>
            A 6-digit OTP will be sent to this email. Check your inbox and spam
            folder if you don't receive it within 2 minutes.
          </Text>
        </Animated.View>
      </ScrollView>

      <Animated.View
        entering={FadeIn.duration(300)}
        style={[
          styles.ctaContainer,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 16) },
        ]}
      >
        {isEmailVerified ? (
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              pressed && { opacity: 0.9 },
            ]}
            onPress={handleContinue}
            testID="email-continue"
          >
            <Text style={styles.continueBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.white} />
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              !isValid && styles.continueBtnDisabled,
              pressed && isValid && { opacity: 0.9 },
            ]}
            onPress={handleSendOTP}
            disabled={!isValid || sending}
            testID="send-email-otp"
          >
            {sending ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <>
                <Text style={styles.continueBtnText}>Send OTP</Text>
                <Ionicons name="send-outline" size={18} color={Colors.white} />
              </>
            )}
          </Pressable>
        )}
      </Animated.View>

      <OTPModal
        visible={otpVisible}
        target={email}
        onVerify={handleVerify}
        onResend={handleResend}
        onClose={() => setOtpVisible(false)}
        title="Email Verification"
        subtitle={`Enter the OTP sent to ${email}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingTop: 32 },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    marginBottom: 32,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 10,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  inputWrapError: { borderColor: Colors.error },
  inputWrapSuccess: { borderColor: Colors.accent },
  inputIcon: { marginLeft: 14 },
  emailInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 16,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
    fontFamily: "Inter_400Regular",
  },
  parentNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 16,
  },
  parentNoteText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
  },
  verifiedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.accentLight,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  verifiedText: {
    fontSize: 14,
    color: Colors.accent,
    fontFamily: "Inter_600SemiBold",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: Colors.primaryMuted,
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: Colors.primary,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  ctaContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    paddingTop: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  continueBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  continueBtnDisabled: { backgroundColor: Colors.border },
  continueBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
