import React, { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { checkPincode } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import type { PincodeResult } from "@/services/api";

type PincodeState = "idle" | "loading" | "success" | "error";

export default function PincodeScreen() {
  const insets = useSafeAreaInsets();
  const { setPincodeResult, setPincodeValue } = useOnboarding();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [state, setState] = useState<PincodeState>("idle");
  const [result, setResult] = useState<PincodeResult | null>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cardOpacity = useSharedValue(0);
  const cardSlide = useSharedValue(20);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardSlide.value }],
  }));

  const doCheck = useCallback(
    async (code: string) => {
      if (code.length < 6) return;
      setState("loading");
      try {
        const res = await checkPincode(code);
        setResult(res);
        setPincodeResult(res);
        setPincodeValue(code);
        setState(res.available ? "success" : "error");
        cardOpacity.value = withTiming(1, { duration: 300 });
        cardSlide.value = withSpring(0, { damping: 20 });
        Haptics.notificationAsync(
          res.available
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        );
      } catch {
        setState("error");
      }
    },
    [setPincodeResult, setPincodeValue]
  );

  const handleDigit = (text: string, index: number) => {
    const digit = text.replace(/[^0-9]/g, "").slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);
    setState("idle");
    setResult(null);
    cardOpacity.value = 0;
    cardSlide.value = 20;

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const code = newDigits.join("");
    if (code.length === 6) {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => doCheck(code), 400);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
      const newDigits = [...digits];
      newDigits[index - 1] = "";
      setDigits(newDigits);
      setState("idle");
      setResult(null);
      cardOpacity.value = 0;
    }
  };

  const handleContinue = () => {
    if (state !== "success") return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/journey");
  };

  const handleBranchKYC = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/journey");
  };

  return (
    <View style={styles.root}>
      <ProgressHeader title="Pincode Check" step={1} totalSteps={7} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.iconWrap}>
            <Ionicons
              name="location-outline"
              size={32}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.title}>Check Serviceability</Text>
          <Text style={styles.subtitle}>
            Enter your 6-digit pincode to check if abc Junior Account is
            available in your area
          </Text>
        </Animated.View>

        {/* Digit input row */}
        <Animated.View
          entering={FadeInDown.delay(200).springify()}
          style={styles.inputRow}
        >
          {digits.map((digit, i) => (
            <TextInput
              key={i}
              ref={(r) => {
                inputRefs.current[i] = r;
              }}
              style={[
                styles.digitBox,
                digit ? styles.digitBoxFilled : null,
                state === "error" && digit ? styles.digitBoxError : null,
                state === "success" && digit ? styles.digitBoxSuccess : null,
              ]}
              value={digit}
              onChangeText={(t) => handleDigit(t, i)}
              onKeyPress={({ nativeEvent }) =>
                handleKeyPress(nativeEvent.key, i)
              }
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              testID={`pincode-digit-${i}`}
            />
          ))}
          <View style={styles.statusIcon}>
            {state === "loading" && (
              <ActivityIndicator color={Colors.primary} size="small" />
            )}
            {state === "success" && (
              <Ionicons
                name="checkmark-circle"
                size={24}
                color={Colors.accent}
              />
            )}
            {state === "error" && (
              <Ionicons
                name="warning-outline"
                size={24}
                color={Colors.warning}
              />
            )}
          </View>
        </Animated.View>

        {/* Hint text */}
        <Text style={styles.hintText}>
          Try: 400001 (available) or 999999 (unavailable)
        </Text>

        {/* Result card */}
        {result && (
          <Animated.View style={[styles.resultCard, cardStyle]}>
            {state === "success" ? (
              <View style={styles.successResult}>
                <View style={styles.resultIconWrap}>
                  <Ionicons
                    name="checkmark-circle"
                    size={36}
                    color={Colors.accent}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle}>Service Available!</Text>
                  <Text style={styles.resultMessage}>{result.message}</Text>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.errorResult}>
                  <View
                    style={[
                      styles.resultIconWrap,
                      { backgroundColor: Colors.warningLight },
                    ]}
                  >
                    <Ionicons
                      name="warning-outline"
                      size={32}
                      color={Colors.warning}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultTitle}>Not Available Yet</Text>
                    <Text style={styles.resultMessage}>{result.message}</Text>
                  </View>
                </View>

                <View style={styles.altCard}>
                  <Text style={styles.altTitle}>Alternative Options</Text>
                  <Pressable
                    style={({ pressed }) => [
                      styles.altBtn,
                      pressed && { opacity: 0.8 },
                    ]}
                    onPress={handleBranchKYC}
                  >
                    <Ionicons
                      name="business-outline"
                      size={18}
                      color={Colors.primary}
                    />
                    <Text style={styles.altBtnText}>
                      Continue with Branch KYC
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={Colors.primary}
                    />
                  </Pressable>

                  {result.branches && result.branches.length > 0 && (
                    <>
                      <Text style={styles.branchListTitle}>
                        Nearest Branches
                      </Text>
                      {result.branches.map((b) => (
                        <View key={b.id} style={styles.branchItem}>
                          <View style={styles.branchDot} />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.branchName}>{b.name}</Text>
                            <Text style={styles.branchAddr}>{b.address}</Text>
                            <View style={styles.branchMeta}>
                              <Ionicons
                                name="navigate-outline"
                                size={12}
                                color={Colors.textMuted}
                              />
                              <Text style={styles.branchMetaText}>
                                {b.distance}
                              </Text>
                              <Feather
                                name="clock"
                                size={12}
                                color={Colors.textMuted}
                              />
                              <Text style={styles.branchMetaText}>
                                {b.timings}
                              </Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </>
                  )}
                </View>
              </>
            )}
          </Animated.View>
        )}
      </ScrollView>

      {state === "success" && (
        <Animated.View
          entering={FadeIn.duration(300)}
          style={[
            styles.ctaContainer,
            {
              paddingBottom:
                insets.bottom + (Platform.OS === "web" ? 34 : 16),
            },
          ]}
        >
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              pressed && { opacity: 0.9 },
            ]}
            onPress={handleContinue}
            testID="pincode-continue"
          >
            <Text style={styles.continueBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.white} />
          </Pressable>
        </Animated.View>
      )}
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
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  digitBox: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: Colors.text,
    fontFamily: "Inter_700Bold",
  },
  digitBoxFilled: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  digitBoxError: {
    borderColor: Colors.warning,
    backgroundColor: Colors.warningLight,
  },
  digitBoxSuccess: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentLight,
  },
  statusIcon: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  hintText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
    marginBottom: 24,
    textAlign: "center",
  },
  resultCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    gap: 16,
  },
  successResult: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  errorResult: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  resultIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.accentLight,
    alignItems: "center",
    justifyContent: "center",
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 4,
  },
  resultMessage: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  altCard: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  altTitle: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  altBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.white,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  altBtnText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  branchListTitle: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginTop: 4,
  },
  branchItem: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  branchDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    marginTop: 5,
  },
  branchName: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 2,
  },
  branchAddr: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
    marginBottom: 4,
  },
  branchMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  branchMetaText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
    marginRight: 8,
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
  continueBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
