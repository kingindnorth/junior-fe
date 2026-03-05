import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { useOnboarding } from "@/context/OnboardingContext";
import type { JourneyType } from "@/context/OnboardingContext";

const JOURNEYS = [
  {
    type: "agent" as JourneyType,
    icon: "people-outline" as const,
    title: "Get Personal Assistance",
    badge: "FREE",
    badgeColor: Colors.accent,
    description: "A dedicated agent will guide you through the entire process",
    bullets: [
      "One-on-one video call with an expert",
      "Assisted document upload & verification",
      "Real-time support for any queries",
      "Flexible appointment scheduling",
    ],
    tag: "Most Popular",
  },
  {
    type: "digital" as JourneyType,
    icon: "phone-portrait-outline" as const,
    title: "Digital First",
    badge: null,
    badgeColor: Colors.primary,
    description: "Complete your onboarding entirely online at your own pace",
    bullets: [
      "100% paperless & fully digital",
      "Complete anytime, anywhere",
      "Instant verification via Aadhaar OTP",
      "Account opened in under 10 minutes",
    ],
    tag: "Fastest",
  },
] as const;

function JourneyCard({
  journey,
  selected,
  onSelect,
}: {
  journey: (typeof JOURNEYS)[0];
  selected: boolean;
  onSelect: () => void;
}) {
  const scale = useSharedValue(1);
  const borderOpacity = useSharedValue(selected ? 1 : 0);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    borderColor: selected ? Colors.primary : Colors.border,
    borderWidth: selected ? 2 : 1.5,
  }));

  const handlePress = () => {
    scale.value = withSpring(0.97, { damping: 15 }, () => {
      scale.value = withSpring(1);
    });
    onSelect();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <Pressable onPress={handlePress} testID={`journey-${journey.type}`}>
      <Animated.View style={[styles.card, cardStyle]}>
        {journey.tag && (
          <View
            style={[
              styles.tagBadge,
              {
                backgroundColor:
                  journey.type === "agent"
                    ? Colors.accentLight
                    : Colors.primaryLight,
              },
            ]}
          >
            <Text
              style={[
                styles.tagBadgeText,
                {
                  color:
                    journey.type === "agent" ? Colors.accent : Colors.primary,
                },
              ]}
            >
              {journey.tag}
            </Text>
          </View>
        )}

        <View style={styles.cardHeader}>
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: selected
                  ? Colors.primaryLight
                  : Colors.borderLight,
              },
            ]}
          >
            <Ionicons
              name={journey.icon}
              size={28}
              color={selected ? Colors.primary : Colors.textSecondary}
            />
          </View>

          <View style={styles.radioOuter}>
            {selected && <View style={styles.radioInner} />}
          </View>
        </View>

        <View style={styles.cardTitleRow}>
          <Text style={styles.cardTitle}>{journey.title}</Text>
          {journey.badge && (
            <View
              style={[
                styles.freeBadge,
                { backgroundColor: journey.badgeColor },
              ]}
            >
              <Text style={styles.freeBadgeText}>{journey.badge}</Text>
            </View>
          )}
        </View>

        <Text style={styles.cardDesc}>{journey.description}</Text>

        <View style={styles.bulletList}>
          {journey.bullets.map((b) => (
            <View key={b} style={styles.bulletRow}>
              <View
                style={[
                  styles.bulletDot,
                  { backgroundColor: selected ? Colors.primary : Colors.border },
                ]}
              />
              <Text style={styles.bulletText}>{b}</Text>
            </View>
          ))}
        </View>
      </Animated.View>
    </Pressable>
  );
}

export default function JourneyScreen() {
  const insets = useSafeAreaInsets();
  const { selectedJourney, setSelectedJourney } = useOnboarding();
  const [local, setLocal] = useState<JourneyType>(selectedJourney);

  const handleSelect = (type: JourneyType) => {
    setLocal(type);
    setSelectedJourney(type);
  };

  const handleContinue = () => {
    if (!local) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (local === "agent") {
      router.push("/booking");
    } else {
      router.push("/mobile-verify");
    }
  };

  return (
    <View style={styles.root}>
      <ProgressHeader title="Choose Journey" step={2} totalSteps={7} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={styles.title}>How would you like{"\n"}to proceed?</Text>
          <Text style={styles.subtitle}>
            Choose an onboarding style that works best for you
          </Text>
        </Animated.View>

        <View style={styles.cards}>
          {JOURNEYS.map((j, i) => (
            <Animated.View
              key={j.type}
              entering={FadeInDown.delay(200 + i * 100).springify()}
            >
              <JourneyCard
                journey={j}
                selected={local === j.type}
                onSelect={() => handleSelect(j.type)}
              />
            </Animated.View>
          ))}
        </View>
      </ScrollView>

      <Animated.View
        entering={FadeIn.duration(300)}
        style={[
          styles.ctaContainer,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 16) },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.continueBtn,
            !local && styles.continueBtnDisabled,
            pressed && local && { opacity: 0.9 },
          ]}
          onPress={handleContinue}
          disabled={!local}
          testID="journey-continue"
        >
          <Text style={styles.continueBtnText}>
            {local === "agent" ? "Book Appointment" : "Continue Digitally"}
          </Text>
          <Ionicons name="arrow-forward" size={20} color={Colors.white} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingTop: 32 },
  title: {
    fontSize: 26,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 8,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    marginBottom: 32,
  },
  cards: { gap: 16 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 22,
    gap: 12,
    position: "relative",
    overflow: "hidden",
  },
  tagBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  tagBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    flex: 1,
  },
  freeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  freeBadgeText: {
    color: Colors.white,
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  cardDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  bulletList: { gap: 8 },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  bulletText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    flex: 1,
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
