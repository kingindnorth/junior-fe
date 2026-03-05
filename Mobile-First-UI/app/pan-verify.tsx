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
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { verifyPAN } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import {
  trackScreenView,
  trackCTAClick,
  trackVerificationSuccess,
  trackVerificationFailure,
} from "@/services/analytics";

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

export default function PANVerifyScreen() {
  const insets = useSafeAreaInsets();
  const { setPanVerified, panVerified, panVerifiedName } = useOnboarding();

  const [pan, setPan] = useState("");
  const [dob, setDob] = useState("");
  const [fullName, setFullName] = useState("");
  const [errors, setErrors] = useState({ pan: "", dob: "", fullName: "", api: "" });
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(panVerified);
  const [verifiedName, setVerifiedName] = useState(panVerifiedName);

  React.useEffect(() => {
    trackScreenView("pan_verify");
  }, []);

  const handlePanChange = (text: string) => {
    const upper = text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
    setPan(upper);
    setErrors((e) => ({ ...e, pan: "", api: "" }));
  };

  const handleDobChange = (text: string) => {
    let cleaned = text.replace(/[^0-9]/g, "");
    if (cleaned.length > 2 && cleaned.length <= 4) {
      cleaned = cleaned.slice(0, 2) + "/" + cleaned.slice(2);
    } else if (cleaned.length > 4) {
      cleaned = cleaned.slice(0, 2) + "/" + cleaned.slice(2, 4) + "/" + cleaned.slice(4, 8);
    }
    setDob(cleaned);
    setErrors((e) => ({ ...e, dob: "", api: "" }));
  };

  const validate = (): boolean => {
    const errs = { pan: "", dob: "", fullName: "", api: "" };
    if (!PAN_REGEX.test(pan)) errs.pan = "Invalid PAN format (e.g. ABCDE1234F)";
    if (!dob || dob.length < 10) errs.dob = "Enter valid date (DD/MM/YYYY)";
    else {
      const parts = dob.split("/");
      const d = parseInt(parts[0]);
      const m = parseInt(parts[1]) - 1;
      const y = parseInt(parts[2]);
      const dobDate = new Date(y, m, d);
      const today = new Date();
      const age = today.getFullYear() - dobDate.getFullYear();
      if (age < 14 || age > 18) errs.dob = "Account holder must be 14–18 years old";
    }
    if (!fullName.trim() || fullName.trim().length < 3)
      errs.fullName = "Please enter full name (min 3 characters)";
    setErrors(errs);
    return !errs.pan && !errs.dob && !errs.fullName;
  };

  const parseDob = (dobStr: string): string => {
    const parts = dobStr.split("/");
    return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  };

  const handleVerify = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await verifyPAN({
        pan,
        dob: parseDob(dob),
        fullName,
      });
      if (res.success && res.verifiedName) {
        setVerified(true);
        setVerifiedName(res.verifiedName);
        setPanVerified(true, res.verifiedName);
        trackVerificationSuccess("pan");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        const errorType = res.error === "age_error" ? "age_error" : 
                         res.error === "already_exists" ? "already_exists" : 
                         "verification_failed";
        trackVerificationFailure("pan", errorType);
        const msg =
          res.error === "age_error"
            ? "Account holder must be between 14–18 years old"
            : res.error === "already_exists"
            ? "This PAN is already registered with another account"
            : res.message || "Verification failed. Please try again.";
        setErrors((e) => ({ ...e, api: msg }));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace("/");
  };

  const handleFinish = () => {
    trackCTAClick("finish", "pan_verify");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/");
  };

  const isFormFilled =
    PAN_REGEX.test(pan) && dob.length === 10 && fullName.trim().length >= 3;

  return (
    <View style={styles.root}>
      <ProgressHeader
        title="PAN Verification"
        step={6}
        totalSteps={7}
        rightAction={
          !verified ? (
            <Pressable onPress={handleSkip} testID="skip-pan">
              <Text style={styles.skipBtn}>Skip</Text>
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {verified ? (
          <Animated.View entering={FadeIn.duration(400)} style={styles.verifiedWrap}>
            <View style={styles.verifiedIcon}>
              <Ionicons name="checkmark" size={44} color={Colors.white} />
            </View>
            <Text style={styles.verifiedTitle}>PAN Verified!</Text>
            <Text style={styles.verifiedNameLabel}>Verified as</Text>
            <Text style={styles.verifiedNameValue}>{verifiedName}</Text>
            <View style={styles.panDisplay}>
              <Text style={styles.panDisplayText}>{pan}</Text>
            </View>
            <View style={styles.benefitsCard}>
              <Text style={styles.benefitsTitle}>Unlocked Benefits</Text>
              {[
                "Transactions up to ₹2 lakh per day",
                "Higher FD interest rates",
                "Income tax benefits",
                "Priority customer support",
              ].map((b) => (
                <View key={b} style={styles.benefitRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={Colors.accent}
                  />
                  <Text style={styles.benefitText}>{b}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        ) : (
          <>
            <Animated.View entering={FadeInDown.delay(100).springify()}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons
                  name="card-account-details-outline"
                  size={32}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.title}>PAN Verification</Text>
              <Text style={styles.subtitle}>
                Optional but recommended. PAN verification unlocks higher
                transaction limits and additional benefits.
              </Text>
            </Animated.View>

            {/* Benefits Card */}
            <Animated.View
              entering={FadeInDown.delay(150).springify()}
              style={styles.benefitsPreview}
            >
              <Text style={styles.benefitsPreviewTitle}>Why verify PAN?</Text>
              <View style={styles.benefitsRow}>
                {[
                  { icon: "trending-up", label: "Higher Limits" },
                  { icon: "shield-checkmark-outline", label: "More Secure" },
                  { icon: "gift-outline", label: "More Benefits" },
                ].map((b) => (
                  <View key={b.label} style={styles.benefitPreviewItem}>
                    <View style={styles.benefitPreviewIcon}>
                      <Ionicons
                        name={b.icon as any}
                        size={20}
                        color={Colors.primary}
                      />
                    </View>
                    <Text style={styles.benefitPreviewLabel}>{b.label}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>

            {/* Form */}
            <Animated.View entering={FadeInDown.delay(200).springify()}>
              <Text style={styles.fieldLabel}>PAN Number</Text>
              <View
                style={[
                  styles.inputWrap,
                  errors.pan ? styles.inputError : null,
                ]}
              >
                <TextInput
                  style={styles.textInput}
                  value={pan}
                  onChangeText={handlePanChange}
                  placeholder="ABCDE1234F"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="characters"
                  maxLength={10}
                  autoCorrect={false}
                  testID="pan-input"
                />
                {PAN_REGEX.test(pan) && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={Colors.accent}
                    style={{ marginRight: 14 }}
                  />
                )}
              </View>
              {errors.pan ? (
                <Text style={styles.errorText}>{errors.pan}</Text>
              ) : null}

              <Text style={styles.fieldLabel}>Date of Birth</Text>
              <View
                style={[
                  styles.inputWrap,
                  errors.dob ? styles.inputError : null,
                ]}
              >
                <TextInput
                  style={styles.textInput}
                  value={dob}
                  onChangeText={handleDobChange}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={10}
                  testID="dob-input"
                />
              </View>
              {errors.dob ? (
                <Text style={styles.errorText}>{errors.dob}</Text>
              ) : (
                <Text style={styles.fieldHint}>
                  Must be between 14–18 years old
                </Text>
              )}

              <Text style={styles.fieldLabel}>Full Name (as on PAN)</Text>
              <View
                style={[
                  styles.inputWrap,
                  errors.fullName ? styles.inputError : null,
                ]}
              >
                <TextInput
                  style={styles.textInput}
                  value={fullName}
                  onChangeText={(t) => {
                    setFullName(t);
                    setErrors((e) => ({ ...e, fullName: "" }));
                  }}
                  placeholder="Enter full name"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="words"
                  testID="fullname-input"
                />
              </View>
              {errors.fullName ? (
                <Text style={styles.errorText}>{errors.fullName}</Text>
              ) : null}

              {errors.api ? (
                <View style={styles.apiErrorBox}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={Colors.error}
                  />
                  <Text style={styles.apiErrorText}>{errors.api}</Text>
                </View>
              ) : null}
            </Animated.View>
          </>
        )}
      </ScrollView>

      <Animated.View
        entering={FadeIn.duration(300)}
        style={[
          styles.ctaContainer,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 16) },
        ]}
      >
        {verified ? (
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              pressed && { opacity: 0.9 },
            ]}
            onPress={handleFinish}
            testID="pan-finish"
          >
            <Text style={styles.continueBtnText}>Complete Onboarding</Text>
            <Ionicons name="checkmark" size={20} color={Colors.white} />
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              !isFormFilled && styles.continueBtnDisabled,
              pressed && isFormFilled && { opacity: 0.9 },
            ]}
            onPress={handleVerify}
            disabled={!isFormFilled || loading}
            testID="verify-pan"
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <>
                <Text style={styles.continueBtnText}>Verify PAN</Text>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color={Colors.white}
                />
              </>
            )}
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingTop: 28 },
  skipBtn: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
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
    marginBottom: 24,
  },
  benefitsPreview: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  benefitsPreviewTitle: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 16,
  },
  benefitsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  benefitPreviewItem: {
    alignItems: "center",
    gap: 8,
  },
  benefitPreviewIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitPreviewLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 8,
    marginTop: 16,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 4,
  },
  inputError: { borderColor: Colors.error },
  textInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  fieldHint: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  apiErrorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: Colors.errorLight,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },
  apiErrorText: {
    flex: 1,
    fontSize: 13,
    color: Colors.error,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  verifiedWrap: {
    alignItems: "center",
    paddingTop: 20,
    gap: 12,
  },
  verifiedIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  verifiedTitle: {
    fontSize: 26,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  verifiedNameLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
  },
  verifiedNameValue: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    letterSpacing: 0.5,
  },
  panDisplay: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  panDisplayText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
    letterSpacing: 3,
  },
  benefitsCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 20,
    width: "100%",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
  },
  benefitsTitle: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 4,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  benefitText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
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
