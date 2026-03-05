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
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { getNomineeDetails } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import type { NomineeDetails, Relationship } from "@/services/api";
import {
  trackScreenView,
  trackCTAClick,
} from "@/services/analytics";

// Relationship options for nominee
const RELATIONSHIP_OPTIONS = [
  { label: "Parent", value: "parent" },
  { label: "Sibling", value: "sibling" },
  { label: "Grandparent", value: "grandparent" },
  { label: "Guardian", value: "guardian" },
  { label: "Other", value: "other" },
];

export default function NomineeDetailsScreen() {
  const insets = useSafeAreaInsets();
  const { nomineeDetails, setNomineeDetails } = useOnboarding();

  const [loading, setLoading] = useState(true);
  const [isJuniorNominee, setIsJuniorNominee] = useState(false);
  
  // Form state
  const [name, setName] = useState(nomineeDetails?.name || "");
  const [relationship, setRelationship] = useState<Relationship | "">(
    nomineeDetails?.relationship || ""
  );
  const [dob, setDob] = useState(nomineeDetails?.dob || "");
  const [address, setAddress] = useState(nomineeDetails?.address || "");
  const [contact, setContact] = useState(nomineeDetails?.contact || "");
  
  // Error states
  const [errors, setErrors] = useState<{
    name?: string;
    relationship?: string;
    dob?: string;
    address?: string;
    contact?: string;
  }>({});
  
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    trackScreenView("nominee_details");
    loadNomineeDetails();
  }, []);

  // Load nominee details and check if junior is already a nominee (Requirements 3.1-3.3)
  const loadNomineeDetails = async () => {
    try {
      setLoading(true);
      const details = await getNomineeDetails();
      
      // Check if junior is already a nominee (Requirement 3.1-3.2)
      setIsJuniorNominee(details.isJuniorNominee);
      
      // Auto-fill form with existing nominee data (Requirement 3.3)
      if (details.name) setName(details.name);
      if (details.relationship) setRelationship(details.relationship);
      if (details.dob) setDob(details.dob);
      if (details.address) setAddress(details.address);
      if (details.contact) setContact(details.contact);
      
    } catch (err) {
      console.error("Failed to load nominee details:", err);
      // Continue with empty form - not a critical error
    } finally {
      setLoading(false);
    }
  };

  // Validate all required fields (Requirement 3.5)
  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};
    
    if (!name.trim()) {
      newErrors.name = "Nominee name is required";
    }
    
    if (!relationship) {
      newErrors.relationship = "Please select a relationship";
    }
    
    if (!dob.trim()) {
      newErrors.dob = "Date of birth is required";
    } else {
      // Basic date format validation (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(dob)) {
        newErrors.dob = "Please enter date in YYYY-MM-DD format";
      }
    }
    
    if (!address.trim()) {
      newErrors.address = "Address is required";
    }
    
    if (!contact.trim()) {
      newErrors.contact = "Contact number is required";
    } else {
      // Basic phone number validation (10 digits with optional +91 prefix)
      const phoneRegex = /^(\+91)?[6-9]\d{9}$/;
      if (!phoneRegex.test(contact.replace(/\s/g, ""))) {
        newErrors.contact = "Please enter a valid 10-digit mobile number";
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission (Requirements 3.5-3.6)
  const handleContinue = async () => {
    // If junior is nominee, skip validation and proceed
    if (isJuniorNominee) {
      trackCTAClick("continue", "nominee_details");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Navigate to next screen (booking options)
      router.push("/booking");
      return;
    }
    
    // Validate form (Requirement 3.5)
    if (!validateForm()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    try {
      setSubmitting(true);
      
      // Persist nominee information to context (Requirement 3.6)
      const details: NomineeDetails = {
        isJuniorNominee: false,
        name: name.trim(),
        relationship: relationship as Relationship,
        dob: dob.trim(),
        address: address.trim(),
        contact: contact.trim(),
      };
      
      setNomineeDetails(details);
      
      // Track CTA click
      trackCTAClick("continue", "nominee_details");
      
      // Haptic feedback for success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Navigate to next screen (booking options)
      router.push("/booking");
    } catch (err) {
      console.error("Failed to save nominee details:", err);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ProgressHeader step={9} totalSteps={16} />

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
          <Text style={styles.title}>Nominee Details</Text>
          <Text style={styles.subtitle}>
            Designate a nominee to receive account benefits
          </Text>
        </Animated.View>

        {/* Loading State */}
        {loading ? (
          <Animated.View
            entering={FadeInDown.delay(200).springify()}
            style={styles.loadingContainer}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading nominee information...</Text>
          </Animated.View>
        ) : (
          <>
            {/* Conditional UI: Junior is already a nominee (Requirements 3.2) */}
            {isJuniorNominee ? (
              <Animated.View
                entering={FadeInDown.delay(200).springify()}
                style={styles.infoBanner}
              >
                <View style={styles.infoIconContainer}>
                  <Text style={styles.infoIcon}>✓</Text>
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>You're already a nominee</Text>
                  <Text style={styles.infoText}>
                    You are already designated as a nominee on another account. Your
                    existing nominee details will be used for this account.
                  </Text>
                </View>
              </Animated.View>
            ) : null}

            {/* Editable Form (Requirements 3.3-3.4) - shown when junior is NOT a nominee */}
            {!isJuniorNominee && (
              <>
                {/* Name Field */}
                <Animated.View entering={FadeInDown.delay(200).springify()}>
                  <Input
                    label="Nominee Name"
                    value={name}
                    onChangeText={(text) => {
                      setName(text);
                      if (errors.name) {
                        setErrors({ ...errors, name: undefined });
                      }
                    }}
                    placeholder="Enter nominee's full name"
                    error={errors.name}
                    testID="nominee-name-input"
                  />
                </Animated.View>

                {/* Relationship Dropdown */}
                <Animated.View entering={FadeInDown.delay(250).springify()}>
                  <Select
                    label="Relationship"
                    value={relationship}
                    options={RELATIONSHIP_OPTIONS}
                    onChange={(value) => {
                      setRelationship(value as Relationship);
                      if (errors.relationship) {
                        setErrors({ ...errors, relationship: undefined });
                      }
                    }}
                    placeholder="Select relationship"
                    error={errors.relationship}
                    testID="nominee-relationship-select"
                  />
                </Animated.View>

                {/* Date of Birth Field */}
                <Animated.View entering={FadeInDown.delay(300).springify()}>
                  <Input
                    label="Date of Birth"
                    value={dob}
                    onChangeText={(text) => {
                      setDob(text);
                      if (errors.dob) {
                        setErrors({ ...errors, dob: undefined });
                      }
                    }}
                    placeholder="YYYY-MM-DD"
                    error={errors.dob}
                    testID="nominee-dob-input"
                  />
                </Animated.View>

                {/* Address Field */}
                <Animated.View entering={FadeInDown.delay(350).springify()}>
                  <Input
                    label="Address"
                    value={address}
                    onChangeText={(text) => {
                      setAddress(text);
                      if (errors.address) {
                        setErrors({ ...errors, address: undefined });
                      }
                    }}
                    placeholder="Enter complete address"
                    error={errors.address}
                    testID="nominee-address-input"
                  />
                </Animated.View>

                {/* Contact Field */}
                <Animated.View entering={FadeInDown.delay(400).springify()}>
                  <Input
                    label="Contact Number"
                    value={contact}
                    onChangeText={(text) => {
                      setContact(text);
                      if (errors.contact) {
                        setErrors({ ...errors, contact: undefined });
                      }
                    }}
                    placeholder="+91 9876543210"
                    keyboardType="phone-pad"
                    error={errors.contact}
                    testID="nominee-contact-input"
                  />
                </Animated.View>
              </>
            )}

            {/* Read-only display when junior is nominee */}
            {isJuniorNominee && (
              <>
                <Animated.View
                  entering={FadeInDown.delay(300).springify()}
                  style={styles.readOnlySection}
                >
                  <Text style={styles.readOnlyLabel}>Nominee Name</Text>
                  <Text style={styles.readOnlyValue}>{name}</Text>
                </Animated.View>

                <Animated.View
                  entering={FadeInDown.delay(350).springify()}
                  style={styles.readOnlySection}
                >
                  <Text style={styles.readOnlyLabel}>Relationship</Text>
                  <Text style={styles.readOnlyValue}>
                    {RELATIONSHIP_OPTIONS.find((opt) => opt.value === relationship)?.label || relationship}
                  </Text>
                </Animated.View>

                <Animated.View
                  entering={FadeInDown.delay(400).springify()}
                  style={styles.readOnlySection}
                >
                  <Text style={styles.readOnlyLabel}>Date of Birth</Text>
                  <Text style={styles.readOnlyValue}>{dob}</Text>
                </Animated.View>

                <Animated.View
                  entering={FadeInDown.delay(450).springify()}
                  style={styles.readOnlySection}
                >
                  <Text style={styles.readOnlyLabel}>Address</Text>
                  <Text style={styles.readOnlyValue}>{address}</Text>
                </Animated.View>

                <Animated.View
                  entering={FadeInDown.delay(500).springify()}
                  style={styles.readOnlySection}
                >
                  <Text style={styles.readOnlyLabel}>Contact</Text>
                  <Text style={styles.readOnlyValue}>{contact}</Text>
                </Animated.View>
              </>
            )}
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
          disabled={loading || submitting}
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
  infoBanner: {
    flexDirection: "row",
    backgroundColor: Colors.accentLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.accent + "30",
  },
  infoIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  infoIcon: {
    fontSize: 18,
    color: Colors.white,
    fontFamily: "Inter_600SemiBold",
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
  readOnlySection: {
    marginBottom: 20,
  },
  readOnlyLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  readOnlyValue: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    lineHeight: 24,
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
