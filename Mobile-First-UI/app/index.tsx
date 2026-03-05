import React, { useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";
import Colors from "@/constants/colors";

const STEPS = [
  {
    icon: "card-account-details-outline" as const,
    title: "Fill Details",
    desc: "Enter your personal information",
  },
  {
    icon: "shield-check-outline" as const,
    title: "Verify Identity",
    desc: "Upload required documents",
  },
  {
    icon: "bank-outline" as const,
    title: "Choose Journey",
    desc: "Agent or Digital onboarding",
  },
  {
    icon: "check-decagram-outline" as const,
    title: "Account Ready",
    desc: "Start banking smartly",
  },
];

const DOCUMENTS = [
  {
    id: "aadhaar",
    label: "Aadhaar Card",
    required: true,
    icon: "id-card" as const,
    tooltip:
      "Your 12-digit Aadhaar number is required for identity verification as per RBI guidelines.",
  },
  {
    id: "passport",
    label: "Passport",
    required: true,
    icon: "book-outline" as const,
    tooltip:
      "A valid Indian passport is required for address verification. Should be valid for at least 6 months.",
  },
  {
    id: "pan",
    label: "PAN Card",
    required: false,
    icon: "card-outline" as const,
    tooltip:
      "PAN is optional but required for transactions above ₹50,000. Helps unlock higher limits.",
  },
];

const TC_TEXT = `1. Eligibility: abc Junior Account is available to Indian residents between the ages of 14 and 18 years. Parent or guardian consent is mandatory.

2. Account Features: The account offers a zero-balance savings account with a co-branded debit card, access to abc Global features, and educational financial tools.

3. Parental Oversight: The parent/guardian will have supervisory access to the minor's account. Monthly spending limits may be set by the parent.

4. KYC Requirements: Full KYC is mandatory. Aadhaar and Passport must be submitted. PAN is required for higher transaction limits.

5. Usage: The account may not be used for illegal activities, gambling, or any purpose prohibited under Indian law.

6. Data Privacy: Your data is encrypted and stored securely. abc does not sell your data to third parties. Refer to our Privacy Policy for full details.

7. Dormancy: Accounts with no transactions for 12 months may be marked dormant. A fee may apply to reactivate dormant accounts.

8. Closure: The account will be converted to a regular savings account upon the account holder turning 18. The account holder will be notified 30 days in advance.

9. Fees: Currently zero fees for account maintenance. Fees may change with 30 days prior notice.

10. Dispute Resolution: Any disputes will be resolved as per the Banking Ombudsman Scheme, 2006 and applicable RBI guidelines.`;

function StepCard({
  step,
  index,
}: {
  step: (typeof STEPS)[0];
  index: number;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 100).springify()}
      style={styles.stepCard}
    >
      <View style={styles.stepIconWrap}>
        <MaterialCommunityIcons
          name={step.icon}
          size={28}
          color={Colors.primary}
        />
      </View>
      <View style={styles.stepConnector} />
      <Text style={styles.stepTitle}>{step.title}</Text>
      <Text style={styles.stepDesc}>{step.desc}</Text>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{index + 1}</Text>
      </View>
    </Animated.View>
  );
}

function DocItem({
  doc,
}: {
  doc: (typeof DOCUMENTS)[0];
}) {
  const [showTooltip, setShowTooltip] = useState(false);
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.97, {}, () => {
      scale.value = withSpring(1);
    });
    setShowTooltip((v) => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <Animated.View style={animStyle}>
      <Pressable onPress={handlePress} style={styles.docItem}>
        <View
          style={[
            styles.docIconWrap,
            { backgroundColor: doc.required ? Colors.primaryLight : Colors.accentLight },
          ]}
        >
          <Ionicons
            name={doc.icon}
            size={20}
            color={doc.required ? Colors.primary : Colors.accent}
          />
        </View>
        <View style={styles.docInfo}>
          <Text style={styles.docLabel}>{doc.label}</Text>
          <View
            style={[
              styles.docBadge,
              {
                backgroundColor: doc.required
                  ? Colors.primaryLight
                  : Colors.accentLight,
              },
            ]}
          >
            <Text
              style={[
                styles.docBadgeText,
                { color: doc.required ? Colors.primary : Colors.accent },
              ]}
            >
              {doc.required ? "Required" : "Optional"}
            </Text>
          </View>
        </View>
        <Feather name="info" size={16} color={Colors.textMuted} />
      </Pressable>
      {showTooltip && (
        <Animated.View
          entering={FadeInDown.duration(200)}
          style={styles.tooltip}
        >
          <Text style={styles.tooltipText}>{doc.tooltip}</Text>
        </Animated.View>
      )}
    </Animated.View>
  );
}

export default function LandingScreen() {
  const insets = useSafeAreaInsets();
  const [tcChecked, setTcChecked] = useState(false);
  const [tcScrolled, setTcScrolled] = useState(false);
  const tcScrollRef = useRef<ScrollView>(null);

  const checkScale = useSharedValue(1);
  const btnOpacity = useSharedValue(0.4);

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const btnStyle = useAnimatedStyle(() => ({
    opacity: btnOpacity.value,
  }));

  const handleCheck = () => {
    const next = !tcChecked;
    setTcChecked(next);
    checkScale.value = withSpring(1.3, {}, () => {
      checkScale.value = withSpring(1);
    });
    btnOpacity.value = withTiming(next ? 1 : 0.4, { duration: 300 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleContinue = () => {
    if (!tcChecked) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/pincode");
  };

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
            paddingBottom: insets.bottom + 120,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO */}
        <LinearGradient
          colors={["#5C3EEB", "#7B5EFF"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Animated.View entering={FadeInDown.delay(100).springify()}>
            <View style={styles.ageBadge}>
              <Ionicons name="person-outline" size={14} color={Colors.white} />
              <Text style={styles.ageBadgeText}>Ages 14–18 years</Text>
            </View>
            <Text style={styles.heroTitle}>abc Junior{"\n"}Account</Text>
            <Text style={styles.heroSubtitle}>
              Your first step to financial freedom.{"\n"}Banking made smart,
              safe & simple.
            </Text>
            <View style={styles.heroStats}>
              {[
                { val: "0₹", label: "Zero Balance" },
                { val: "Free", label: "Debit Card" },
                { val: "100%", label: "Digital" },
              ].map((s) => (
                <View key={s.label} style={styles.heroStat}>
                  <Text style={styles.heroStatVal}>{s.val}</Text>
                  <Text style={styles.heroStatLabel}>{s.label}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        </LinearGradient>

        {/* HOW IT WORKS */}
        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>How It Works</Text>
          <Text style={styles.sectionSubtitle}>
            Open your account in 4 simple steps
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stepsRow}
          >
            {STEPS.map((step, i) => (
              <StepCard key={step.title} step={step} index={i} />
            ))}
          </ScrollView>
        </Animated.View>

        {/* DOCUMENTS */}
        <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>Required Documents</Text>
          <Text style={styles.sectionSubtitle}>
            Tap any document to learn more
          </Text>
          <View style={styles.docsCard}>
            {DOCUMENTS.map((doc, i) => (
              <React.Fragment key={doc.id}>
                <DocItem doc={doc} />
                {i < DOCUMENTS.length - 1 && <View style={styles.divider} />}
              </React.Fragment>
            ))}
          </View>
        </Animated.View>

        {/* T&C */}
        <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>Terms & Conditions</Text>
          <Text style={styles.sectionSubtitle}>
            Please read and accept before continuing
          </Text>
          <View style={styles.tcCard}>
            <ScrollView
              ref={tcScrollRef}
              style={styles.tcScroll}
              showsVerticalScrollIndicator
              onScrollEndDrag={() => setTcScrolled(true)}
              onMomentumScrollEnd={() => setTcScrolled(true)}
              scrollEventThrottle={100}
            >
              <Text style={styles.tcText}>{TC_TEXT}</Text>
            </ScrollView>
            {!tcScrolled && (
              <View style={styles.tcOverlay}>
                <Feather name="chevrons-down" size={20} color={Colors.textMuted} />
                <Text style={styles.tcOverlayText}>Scroll to read</Text>
              </View>
            )}
          </View>

          <Pressable onPress={handleCheck} style={styles.checkRow} testID="tc-checkbox">
            <Animated.View
              style={[
                styles.checkbox,
                tcChecked && styles.checkboxChecked,
                checkStyle,
              ]}
            >
              {tcChecked && (
                <Ionicons name="checkmark" size={16} color={Colors.white} />
              )}
            </Animated.View>
            <Text style={styles.checkLabel}>
              I have read and agree to the Terms & Conditions
            </Text>
          </Pressable>
        </Animated.View>
      </ScrollView>

      {/* CTA */}
      <View
        style={[
          styles.ctaContainer,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 16) },
        ]}
      >
        <Animated.View style={[styles.ctaWrap, btnStyle]}>
          <Pressable
            style={({ pressed }) => [
              styles.continueBtn,
              !tcChecked && styles.continueBtnDisabled,
              pressed && tcChecked && { opacity: 0.9 },
            ]}
            onPress={handleContinue}
            disabled={!tcChecked}
            testID="continue-button"
          >
            <Text style={styles.continueBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.white} />
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20 },
  hero: {
    borderRadius: 24,
    padding: 28,
    marginBottom: 32,
    overflow: "hidden",
  },
  ageBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 16,
  },
  ageBadgeText: {
    color: Colors.white,
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  heroTitle: {
    color: Colors.white,
    fontSize: 36,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
    lineHeight: 42,
    marginBottom: 12,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    marginBottom: 28,
  },
  heroStats: {
    flexDirection: "row",
    gap: 0,
  },
  heroStat: {
    flex: 1,
    alignItems: "center",
    borderLeftWidth: 1,
    borderLeftColor: "rgba(255,255,255,0.3)",
    paddingVertical: 4,
  },
  heroStatVal: {
    color: Colors.white,
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  heroStatLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  section: { marginBottom: 32 },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    marginBottom: 16,
  },
  stepsRow: {
    gap: 12,
    paddingRight: 8,
  },
  stepCard: {
    width: 140,
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    position: "relative",
    overflow: "hidden",
  },
  stepIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  stepConnector: { display: "none" },
  stepTitle: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 4,
  },
  stepDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  stepNumber: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  docsCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  docItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  docIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  docInfo: { flex: 1, gap: 4 },
  docLabel: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  docBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  docBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginHorizontal: 16,
  },
  tooltip: {
    backgroundColor: Colors.text,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
  },
  tooltipText: {
    color: Colors.white,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  tcCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    height: 200,
    position: "relative",
    marginBottom: 16,
  },
  tcScroll: { flex: 1, padding: 16 },
  tcText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  tcOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 12,
    gap: 2,
    backgroundColor: "transparent",
  },
  tcOverlayText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkLabel: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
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
  ctaWrap: {},
  continueBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  continueBtnDisabled: {
    backgroundColor: Colors.border,
  },
  continueBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
