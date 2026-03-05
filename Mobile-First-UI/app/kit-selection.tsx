import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { Button } from "@/components/ui/Button";
import { KitCard } from "@/components/KitCard";
import { useOnboarding, type KitType } from "@/context/OnboardingContext";
import {
  trackScreenView,
  trackCTAClick,
} from "@/services/analytics";

export default function KitSelectionScreen() {
  const insets = useSafeAreaInsets();
  const {
    agentVerified,
    permanentAddress,
    communicationAddress,
    selectedKit,
    setSelectedKit,
  } = useOnboarding();

  const [localSelectedKit, setLocalSelectedKit] = useState<KitType | null>(
    selectedKit
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    trackScreenView("kit_selection");
  }, []);

  // Get delivery address (communication address or permanent address)
  const deliveryAddress = communicationAddress || permanentAddress;
  const deliveryAddressString = deliveryAddress
    ? `${deliveryAddress.line1}${deliveryAddress.line2 ? ", " + deliveryAddress.line2 : ""}, ${deliveryAddress.city}, ${deliveryAddress.state} ${deliveryAddress.pincode}`
    : "Address not available";

  // Handle kit selection
  const handleKitSelection = (kit: KitType) => {
    setLocalSelectedKit(kit);
    trackCTAClick(`select_${kit}_kit`, "kit_selection");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Handle continue
  const handleContinue = async () => {
    if (!localSelectedKit) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    try {
      setSubmitting(true);
      
      // Persist selected kit to context (Requirement 7.6)
      setSelectedKit(localSelectedKit);
      
      trackCTAClick(`continue_${localSelectedKit}_kit`, "kit_selection");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Navigate to activation progress (Requirement 7.6)
      router.push("/activation-progress");
    } catch (err) {
      console.error("Failed to save kit selection:", err);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ProgressHeader step={13} totalSteps={16} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={styles.title}>Choose Your Card</Text>
          <Text style={styles.subtitle}>
            Select how you'd like to receive your abc Junior debit card
          </Text>
        </Animated.View>

        {/* Kit Options */}
        <View style={styles.kitsContainer}>
          {/* Instant Kit - Conditional display (Requirements 7.2, 7.4) */}
          {agentVerified && (
            <Animated.View entering={FadeInDown.delay(200).springify()}>
              <KitCard
                type="instant"
                title="Instant Kit"
                description="Get your card immediately from our agent"
                badge="Available now"
                badgeType="instant"
                icon="flash"
                details="Agent location: Bangalore Main Branch, MG Road"
                selected={localSelectedKit === "instant"}
                onPress={() => handleKitSelection("instant")}
                testID="instant-kit-card"
              />
            </Animated.View>
          )}

          {/* Personalized Card - Always displayed (Requirements 7.3, 7.5) */}
          <Animated.View
            entering={FadeInDown.delay(agentVerified ? 300 : 200).springify()}
          >
            <KitCard
              type="personalized"
              title="Personalized Card"
              description="Get a custom-designed card delivered to your doorstep"
              badge="6-8 days delivery"
              badgeType="delivery"
              icon="card"
              details={`Delivery address: ${deliveryAddressString}`}
              selected={localSelectedKit === "personalized"}
              onPress={() => handleKitSelection("personalized")}
              testID="personalized-kit-card"
            />
          </Animated.View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Button */}
      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom || 20 },
        ]}
      >
        <Button
          variant="primary"
          onPress={handleContinue}
          disabled={!localSelectedKit || submitting}
          loading={submitting}
          testID="continue-button"
        >
          Continue
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 24,
    marginBottom: 24,
  },
  kitsContainer: {
    marginTop: 8,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 5,
  },
});
