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
import { sendMobileOTP, verifyMobileOTP } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import {
  trackScreenView,
  trackCTAClick,
  trackVerificationSuccess,
  trackVerificationFailure,
} from "@/services/analytics";

const COUNTRY_CODES = [
  { code: "+91", flag: "IN", label: "India" },
  { code: "+1", flag: "US", label: "USA" },
  { code: "+44", flag: "GB", label: "UK" },
  { code: "+971", flag: "AE", label: "UAE" },
];

export default function MobileVerifyScreen() {
  const insets = useSafeAreaInsets();
  const { juniorMobile, setJuniorMobile, setMobileVerified, isMobileVerified } =
    useOnboarding();

  const [countryCode, setCountryCode] = useState("+91");
  const [showCCPicker, setShowCCPicker] = useState(false);
  const [mobile, setMobile] = useState(juniorMobile);
  const [mobileError, setMobileError] = useState("");
  const [sending, setSending] = useState(false);
  const [otpVisible, setOtpVisible] = useState(false);

  React.useEffect(() => {
    trackScreenView("mobile_verify");
  }, []);

  const isValidMobile = mobile.replace(/\D/g, "").length === 10;

  const handleMobileChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, "").slice(0, 10);
    setMobile(cleaned);
    setMobileError("");
    if (cleaned.length > 0 && cleaned.length < 10) {
      setMobileError("Mobile number must be 10 digits");
    }
  };

  const handleSendOTP = async () => {
    if (!isValidMobile) return;
    setSending(true);
    try {
      const res = await sendMobileOTP(`${countryCode}${mobile}`);
      if (res.success) {
        setJuniorMobile(mobile);
        setOtpVisible(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (otp: string): Promise<boolean> => {
    const res = await verifyMobileOTP(`${countryCode}${mobile}`, otp);
    if (res.success) {
      setMobileVerified(true);
      trackVerificationSuccess("mobile_otp");
    } else {
      trackVerificationFailure("mobile_otp", "invalid_otp");
    }
    return res.success;
  };

  const handleResend = async () => {
    await sendMobileOTP(`${countryCode}${mobile}`);
  };

  const handleContinue = () => {
    trackCTAClick("continue", "mobile_verify");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/email-verify");
  };

  return (
    <View style={styles.root}>
      <ProgressHeader title="Mobile Verification" step={4} totalSteps={7} />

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
            <Ionicons
              name="phone-portrait-outline"
              size={32}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.title}>Verify Mobile Number</Text>
          <Text style={styles.subtitle}>
            Enter the junior account holder's mobile number. We'll send a
            one-time verification code.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text style={styles.fieldLabel}>Mobile Number</Text>
          <View
            style={[
              styles.inputRow,
              mobileError ? styles.inputRowError : null,
              isMobileVerified ? styles.inputRowSuccess : null,
            ]}
          >
            <Pressable
              style={styles.ccBtn}
              onPress={() => setShowCCPicker((v) => !v)}
            >
              <Text style={styles.ccText}>{countryCode}</Text>
              <Ionicons
                name={showCCPicker ? "chevron-up" : "chevron-down"}
                size={14}
                color={Colors.textSecondary}
              />
            </Pressable>
            <View style={styles.separator} />
            <TextInput
              style={styles.mobileInput}
              value={mobile}
              onChangeText={handleMobileChange}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={Colors.textMuted}
              editable={!isMobileVerified}
              testID="mobile-input"
            />
            {isMobileVerified && (
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={Colors.accent}
                style={{ marginRight: 12 }}
              />
            )}
          </View>

          {showCCPicker && (
            <Animated.View
              entering={FadeIn.duration(200)}
              style={styles.ccPicker}
            >
              {COUNTRY_CODES.map((c) => (
                <Pressable
                  key={c.code}
                  style={[
                    styles.ccOption,
                    countryCode === c.code && styles.ccOptionSelected,
                  ]}
                  onPress={() => {
                    setCountryCode(c.code);
                    setShowCCPicker(false);
                  }}
                >
                  <Text style={styles.ccOptionLabel}>{c.label}</Text>
                  <Text style={styles.ccOptionCode}>{c.code}</Text>
                </Pressable>
              ))}
            </Animated.View>
          )}

          {mobileError ? (
            <Text style={styles.errorText}>{mobileError}</Text>
          ) : null}
        </Animated.View>

        {isMobileVerified && (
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
              Mobile number verified successfully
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
            A 6-digit OTP will be sent to this number via SMS. Standard
            messaging rates may apply.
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
        {isMobileVerified ? (
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              pressed && { opacity: 0.9 },
            ]}
            onPress={handleContinue}
            testID="mobile-continue"
          >
            <Text style={styles.continueBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.white} />
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              !isValidMobile && styles.continueBtnDisabled,
              pressed && isValidMobile && { opacity: 0.9 },
            ]}
            onPress={handleSendOTP}
            disabled={!isValidMobile || sending}
            testID="send-otp"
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
        target={`${countryCode} ${mobile}`}
        onVerify={handleVerify}
        onResend={handleResend}
        onClose={() => setOtpVisible(false)}
        title="Mobile Verification"
        subtitle={`Enter the OTP sent to ${countryCode} ${mobile}`}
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
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    overflow: "hidden",
    marginBottom: 8,
  },
  inputRowError: { borderColor: Colors.error },
  inputRowSuccess: { borderColor: Colors.accent },
  ccBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 16,
    gap: 6,
  },
  ccText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  separator: {
    width: 1,
    height: 30,
    backgroundColor: Colors.border,
  },
  mobileInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 16,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  ccPicker: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    marginBottom: 8,
  },
  ccOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  ccOptionSelected: { backgroundColor: Colors.primaryMuted },
  ccOptionLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  ccOptionCode: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
    fontFamily: "Inter_400Regular",
    marginBottom: 8,
  },
  verifiedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.accentLight,
    borderRadius: 14,
    padding: 14,
    marginTop: 8,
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
    marginTop: 16,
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
