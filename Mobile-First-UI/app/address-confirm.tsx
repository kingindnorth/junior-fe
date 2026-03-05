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
import { RadioGroup } from "@/components/ui/RadioGroup";
import AddressForm from "@/components/AddressForm";
import { getAadhaarAddress } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import type { Address } from "@/services/api";
import {
  trackScreenView,
  trackCTAClick,
} from "@/services/analytics";

export default function AddressConfirmScreen() {
  const insets = useSafeAreaInsets();
  const {
    permanentAddress,
    communicationAddress,
    setPermanentAddress,
    setCommunicationAddress,
    eReference,
  } = useOnboarding();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  // Permanent address (read-only from Aadhaar)
  const [permanent, setPermanent] = useState<Address | null>(permanentAddress);
  
  // Communication address selection
  const [addressType, setAddressType] = useState<"same" | "different">(
    communicationAddress && 
    JSON.stringify(communicationAddress) !== JSON.stringify(permanentAddress)
      ? "different"
      : "same"
  );
  
  // Communication address form state
  const [communication, setCommunication] = useState<Partial<Address>>(
    communicationAddress || {}
  );
  
  // Validation errors for communication address
  const [errors, setErrors] = useState<Partial<Record<keyof Address, string>>>({});

  useEffect(() => {
    trackScreenView("address_confirm");
    loadPermanentAddress();
  }, []);

  // Load permanent address from Aadhaar (Requirements 6.1-6.2)
  const loadPermanentAddress = async () => {
    try {
      setLoading(true);
      
      // If we already have permanent address in context, use it
      if (permanentAddress) {
        setPermanent(permanentAddress);
        setLoading(false);
        return;
      }
      
      // Otherwise, fetch from Aadhaar API
      const address = await getAadhaarAddress(eReference);
      setPermanent(address);
      setPermanentAddress(address);
      
    } catch (err) {
      console.error("Failed to load permanent address:", err);
      // Show error but don't block - user can still proceed
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  // Handle address type change (Requirements 6.3-6.5)
  const handleAddressTypeChange = (value: string) => {
    const newType = value as "same" | "different";
    setAddressType(newType);
    
    // If "Same" is selected, copy permanent address (Requirement 6.4)
    if (newType === "same" && permanent) {
      setCommunication(permanent);
      setErrors({});
    } else if (newType === "different") {
      // If "Different" is selected, clear or restore previous communication address
      setCommunication(communicationAddress || {});
    }
  };

  // Handle communication address field changes
  const handleCommunicationChange = (field: keyof Address, value: string) => {
    setCommunication((prev) => ({ ...prev, [field]: value }));
    
    // Clear error for this field
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  // Validate communication address form (Requirement 6.6)
  const validateCommunicationAddress = (): boolean => {
    if (addressType === "same") {
      // No validation needed if using same address
      return true;
    }
    
    const newErrors: Partial<Record<keyof Address, string>> = {};
    
    if (!communication.line1?.trim()) {
      newErrors.line1 = "Address line 1 is required";
    }
    
    if (!communication.city?.trim()) {
      newErrors.city = "City is required";
    }
    
    if (!communication.state?.trim()) {
      newErrors.state = "State is required";
    }
    
    if (!communication.pincode?.trim()) {
      newErrors.pincode = "Pincode is required";
    } else if (!/^\d{6}$/.test(communication.pincode)) {
      newErrors.pincode = "Pincode must be 6 digits";
    }
    
    if (!communication.country?.trim()) {
      newErrors.country = "Country is required";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission (Requirements 6.6-6.7)
  const handleContinue = async () => {
    // Validate communication address
    if (!validateCommunicationAddress()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    
    // Ensure we have permanent address
    if (!permanent) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    try {
      setSubmitting(true);
      
      // Determine final communication address
      const finalCommunicationAddress: Address = 
        addressType === "same" 
          ? permanent 
          : communication as Address;
      
      // Persist both addresses to context (Requirement 6.7)
      setPermanentAddress(permanent);
      setCommunicationAddress(finalCommunicationAddress);
      
      // Track CTA click
      trackCTAClick("continue", "address_confirm");
      
      // Haptic feedback for success
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Navigate to next screen (kit selection)
      router.push("/kit-selection");
    } catch (err) {
      console.error("Failed to save addresses:", err);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  // Format address for display
  const formatAddress = (addr: Address): string => {
    const parts = [
      addr.line1,
      addr.line2,
      addr.city,
      addr.state,
      addr.pincode,
      addr.country,
    ].filter(Boolean);
    return parts.join(", ");
  };

  return (
    <View style={styles.container}>
      <ProgressHeader step={12} totalSteps={16} />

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
          <Text style={styles.title}>Address Confirmation</Text>
          <Text style={styles.subtitle}>
            Confirm your permanent and communication addresses
          </Text>
        </Animated.View>

        {/* Loading State */}
        {loading ? (
          <Animated.View
            entering={FadeInDown.delay(200).springify()}
            style={styles.loadingContainer}
          >
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading address information...</Text>
          </Animated.View>
        ) : (
          <>
            {/* Permanent Address Section (Read-only) - Requirements 6.1-6.2 */}
            <Animated.View entering={FadeInDown.delay(200).springify()}>
              <Text style={styles.sectionTitle}>Permanent Address</Text>
              <Text style={styles.sectionSubtitle}>
                As per Aadhaar records
              </Text>
              
              {permanent && (
                <View style={styles.readOnlyCard}>
                  <Text style={styles.addressText}>
                    {formatAddress(permanent)}
                  </Text>
                </View>
              )}
            </Animated.View>

            {/* Communication Address Section - Requirements 6.3-6.5 */}
            <Animated.View entering={FadeInDown.delay(300).springify()}>
              <Text style={styles.sectionTitle}>Communication Address</Text>
              <Text style={styles.sectionSubtitle}>
                Where should we send your account statements?
              </Text>
              
              {/* Radio Group: Same/Different */}
              <RadioGroup
                value={addressType}
                options={[
                  {
                    label: "Same as permanent address",
                    value: "same",
                    description: "Use the address from your Aadhaar",
                  },
                  {
                    label: "Different address",
                    value: "different",
                    description: "Provide a different communication address",
                  },
                ]}
                onChange={handleAddressTypeChange}
                testID="address-type-radio"
              />
            </Animated.View>

            {/* Communication Address Form - Shown when "Different" is selected */}
            {addressType === "different" && (
              <Animated.View entering={FadeInDown.delay(400).springify()}>
                <View style={styles.formContainer}>
                  <AddressForm
                    address={communication}
                    onChange={handleCommunicationChange}
                    errors={errors}
                    testID="communication-address-form"
                  />
                </View>
              </Animated.View>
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
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 4,
    marginTop: 24,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  readOnlyCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: 8,
  },
  addressText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    lineHeight: 22,
  },
  formContainer: {
    marginTop: 16,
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
