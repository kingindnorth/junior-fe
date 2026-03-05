import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { getParentFinancialProfile } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import type { IncomeRange, FinancialDetails } from "@/services/api";
import {
  trackScreenView,
  trackCTAClick,
} from "@/services/analytics";
import { useDropOffTracking } from "@/hooks/useDropOffTracking";

// Income range options with user-friendly labels
const INCOME_OPTIONS = [
  { label: "Below ₹2.5 Lakhs", value: "below_2_5" },
  { label: "₹2.5 - ₹5 Lakhs", value: "2_5_to_5" },
  { label: "₹5 - ₹10 Lakhs", value: "5_to_10" },
  { label: "₹10 - ₹25 Lakhs", value: "10_to_25" },
  { label: "₹25 - ₹50 Lakhs", value: "25_to_50" },
  { label: "Above ₹50 Lakhs", value: "above_50" },
];

export default function FinancialDetailsScreen() {
  const insets = useSafeAreaInsets();
  const { financialDetails, setFinancialDetails } = useOnboarding();

  const [loading, setLoading] = useState(true);
  const [selectedIncome, setSelectedIncome] = useState<IncomeRange | "">(
    financialDetails?.annualIncome || ""
  );
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Track drop-off if user leaves without completing (Requirement 12.6)
  useDropOffTracking({
    stepId: "financial_details",
    stepName: "Financial Details",
    isCompleted: completed,
  });

  useEffect(() => {
    trackScreenView("financial_details");
    loadParentFinancialProfile();
  }, []);

  // Load parent financial profile and auto-populate (Requirements 2.1-2.2)
  const loadParentFinancialProfile = async () => {
    try {
      setLoading(true);
      const profile = await getParentFinancialProfile();
      
      // Auto-populate income field if not already set (Requirement 2.2)
      if (!financialDetails?.annualIncome && profile.annualIncome) {
        setSelectedIncome(profile.annualIncome);
      }
    } catch (err) {
      console.error("Failed to load parent financial profile:", err);
      // Continue with empty form - not a critical error
    } finally {
      setLoading(false);
    }
  };

  // Handle income selection change (Requirement 2.4)
  const handleIncomeChange = (value: string) => {
    setSelectedIncome(value as IncomeRange);
    setError(""); // Clear error when user makes a selection
  };

  // Validate and submit (Requirements 2.3-2.5)
  const handleContinue = async () => {
    // Validate required field (Requirement 2.5)
    if (!selectedIncome) {
      setError("Please select your annual income range");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    try {
      setSubmitting(true);
      
      // Update context state (Requirement 2.4)
      const details: FinancialDetails = {
        annualIncome: selectedIncome,
      };
      
      setFinancialDetails(details);
      setCompleted(true); // Mark as completed before navigation
      
      // Track CTA click
      trackCTAClick("continue", "financial_details");
      
      // Haptic feedback for success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Navigate to next screen (nominee details)
      router.push("/nominee-details");
    } catch (err) {
      console.error("Failed to save financial details:", err);
      setError("Failed to save details. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ProgressHeader step={8} totalSteps={16} />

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
          <Text style={styles.title}>Financial Details</Text>
          <Text style={styles.subtitle}>
            Help us understand your financial profile to set appropriate account limits
          </Text>
        </Animated.View>

        {/* Info Box - Explaining purpose (Requirement 2.1) */}
        <Animated.View
          entering={FadeInDown.delay(200).springify()}
          style={styles.infoBox}
        >
          <View style={styles.infoIconContainer}>
            <Text style={styles.infoIcon}>ℹ️</Text>
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Why we need this</Text>
            <Text style={styles.infoText}>
              This information helps us set appropriate transaction limits and provide
              personalized financial services for your Junior account.
            </Text>
          </View>
        </Animated.View>

        {/* Loading State */}
        {loading ? (
          <Animated.View
            entering={FadeInDown.delay(300).springify()}
            style={styles.loadingContainer}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading your profile...</Text>
          </Animated.View>
        ) : (
          <>
            {/* Income Selection Dropdown (Requirements 2.2-2.4) */}
            <Animated.View entering={FadeInDown.delay(300).springify()}>
              <Select
                label="Annual Household Income"
                value={selectedIncome}
                options={INCOME_OPTIONS}
                onChange={handleIncomeChange}
                placeholder="Select income range"
                error={error}
                testID="income-select"
              />
            </Animated.View>

            {/* Helper Text */}
            <Animated.View entering={FadeInDown.delay(400).springify()}>
              <Text style={styles.helperText}>
                Select the range that best represents your total annual household income
              </Text>
            </Animated.View>
          </>
        )}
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
          disabled={loading || submitting || !selectedIncome}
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
  infoBox: {
    flexDirection: "row",
    backgroundColor: Colors.primaryMuted,
    borderRadius: 12,
    padding: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: Colors.primary + "20",
  },
  infoIconContainer: {
    marginRight: 12,
  },
  infoIcon: {
    fontSize: 24,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 12,
  },
  helperText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 8,
    lineHeight: 18,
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
