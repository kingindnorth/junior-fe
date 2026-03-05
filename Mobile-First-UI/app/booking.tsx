import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getAvailableSlots, type TimeSlot } from "@/services/api";
import { useOnboarding, type BookingOption } from "@/context/OnboardingContext";
import {
  trackScreenView,
  trackCTAClick,
} from "@/services/analytics";

type BookingType = "agent" | "scheduled" | null;

export default function BookingOptionsScreen() {
  const insets = useSafeAreaInsets();
  const { passportData, setBookingOption } = useOnboarding();

  const [selectedType, setSelectedType] = useState<BookingType>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [visitAddress, setVisitAddress] = useState<string>("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    trackScreenView("booking_options");
    
    // Auto-fill address from passport data (Requirement 4.4)
    if (passportData?.address) {
      setVisitAddress(passportData.address);
    }
  }, [passportData]);

  // Load available slots when date changes (Requirement 4.5)
  useEffect(() => {
    if (selectedType === "scheduled" && selectedDate) {
      loadAvailableSlots();
    }
  }, [selectedDate, selectedType]);

  const loadAvailableSlots = async () => {
    try {
      setLoadingSlots(true);
      setError("");
      const dateStr = selectedDate.toISOString().split("T")[0];
      const slots = await getAvailableSlots(dateStr);
      setAvailableSlots(slots);
      setSelectedSlot(null); // Reset slot selection when date changes
    } catch (err) {
      console.error("Failed to load available slots:", err);
      setError("Failed to load available time slots. Please try again.");
    } finally {
      setLoadingSlots(false);
    }
  };

  // Handle booking type selection
  const handleTypeSelection = (type: BookingType) => {
    setSelectedType(type);
    setError("");
    trackCTAClick(`select_${type}_booking`, "booking_options");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Handle date change
  const handleDateChange = (_event: any, date?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (date) {
      setSelectedDate(date);
    }
  };

  // Handle slot selection
  const handleSlotSelection = (slot: TimeSlot) => {
    if (!slot.available) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setSelectedSlot(slot);
    setError("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Validate and submit booking
  const handleContinue = async () => {
    // Requirement 4.2: Already with agent - immediate navigation
    if (selectedType === "agent") {
      try {
        setSubmitting(true);
        
        const bookingData: BookingOption = {
          type: "agent",
        };
        
        setBookingOption(bookingData);
        trackCTAClick("continue_with_agent", "booking_options");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // Navigate to agent verification (Requirement 4.2)
        router.push("/agent-verify");
      } catch (err) {
        console.error("Failed to save booking:", err);
        setError("Failed to save booking. Please try again.");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Requirement 4.3-4.6: Schedule visit validation
    if (selectedType === "scheduled") {
      // Validate slot selection (Requirement 4.5)
      if (!selectedSlot) {
        setError("Please select a time slot");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      // Validate address
      if (!visitAddress.trim()) {
        setError("Please enter a visit address");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      try {
        setSubmitting(true);
        
        // Persist booking data (Requirement 4.6)
        const bookingData: BookingOption = {
          type: "scheduled",
          scheduledDate: selectedDate.toISOString(),
          scheduledSlot: selectedSlot,
          visitAddress: visitAddress.trim(),
        };
        
        setBookingOption(bookingData);
        trackCTAClick("continue_scheduled", "booking_options");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // Navigate to next screen (agent verification)
        router.push("/agent-verify");
      } catch (err) {
        console.error("Failed to save booking:", err);
        setError("Failed to save booking. Please try again.");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // No type selected
    setError("Please select a booking option");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const canContinue = selectedType === "agent" || 
    (selectedType === "scheduled" && selectedSlot && visitAddress.trim());

  return (
    <View style={styles.container}>
      <ProgressHeader step={10} totalSteps={16} />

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
          <Text style={styles.title}>Complete Biometric Verification</Text>
          <Text style={styles.subtitle}>
            Choose how you'd like to complete your Aadhaar biometric verification
          </Text>
        </Animated.View>

        {/* Booking Option Cards (Requirements 4.1-4.2) */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text style={styles.sectionLabel}>Select an option</Text>
          
          {/* Already with Agent Option */}
          <Card
            variant={selectedType === "agent" ? "elevated" : "outlined"}
            selected={selectedType === "agent"}
            onPress={() => handleTypeSelection("agent")}
            style={styles.optionCard}
            testID="agent-option-card"
          >
            <View style={styles.cardContent}>
              <View style={styles.iconContainer}>
                <Ionicons name="person" size={28} color={Colors.primary} />
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>Already with Agent</Text>
                <Text style={styles.cardDescription}>
                  Complete verification immediately with our agent
                </Text>
              </View>
              {selectedType === "agent" && (
                <View style={styles.checkmark}>
                  <Ionicons name="checkmark-circle" size={24} color={Colors.accent} />
                </View>
              )}
            </View>
          </Card>

          {/* Schedule Visit Option */}
          <Card
            variant={selectedType === "scheduled" ? "elevated" : "outlined"}
            selected={selectedType === "scheduled"}
            onPress={() => handleTypeSelection("scheduled")}
            style={styles.optionCard}
            testID="scheduled-option-card"
          >
            <View style={styles.cardContent}>
              <View style={styles.iconContainer}>
                <Ionicons name="calendar" size={28} color={Colors.primary} />
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>Schedule a Visit</Text>
                <Text style={styles.cardDescription}>
                  Book a convenient time for agent to visit you
                </Text>
              </View>
              {selectedType === "scheduled" && (
                <View style={styles.checkmark}>
                  <Ionicons name="checkmark-circle" size={24} color={Colors.accent} />
                </View>
              )}
            </View>
          </Card>
        </Animated.View>

        {/* Scheduled Visit Details (Requirements 4.3-4.4) */}
        {selectedType === "scheduled" && (
          <>
            {/* Date Picker */}
            <Animated.View entering={FadeInDown.delay(300).springify()}>
              <Text style={styles.sectionLabel}>Select Date</Text>
              <Pressable
                style={styles.datePickerButton}
                onPress={() => setShowDatePicker(true)}
                testID="date-picker-button"
              >
                <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                <Text style={styles.datePickerText}>{formatDate(selectedDate)}</Text>
                <Ionicons name="chevron-down" size={20} color={Colors.textSecondary} />
              </Pressable>
            </Animated.View>

            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleDateChange}
                minimumDate={new Date()}
                maximumDate={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)} // 30 days from now
              />
            )}

            {/* Time Slot Grid (Requirement 4.3) */}
            <Animated.View entering={FadeInDown.delay(400).springify()}>
              <Text style={styles.sectionLabel}>Select Time Slot</Text>
              {loadingSlots ? (
                <View style={styles.loadingContainer}>
                  <Text style={styles.loadingText}>Loading available slots...</Text>
                </View>
              ) : (
                <View style={styles.slotsGrid}>
                  {availableSlots.map((slot) => (
                    <Pressable
                      key={slot.id}
                      style={[
                        styles.slotButton,
                        !slot.available && styles.slotButtonDisabled,
                        selectedSlot?.id === slot.id && styles.slotButtonSelected,
                      ]}
                      onPress={() => handleSlotSelection(slot)}
                      disabled={!slot.available}
                      testID={`slot-${slot.id}`}
                    >
                      <Text
                        style={[
                          styles.slotText,
                          !slot.available && styles.slotTextDisabled,
                          selectedSlot?.id === slot.id && styles.slotTextSelected,
                        ]}
                      >
                        {slot.time}
                      </Text>
                      {!slot.available && (
                        <Text style={styles.slotUnavailable}>Full</Text>
                      )}
                    </Pressable>
                  ))}
                </View>
              )}
            </Animated.View>

            {/* Visit Address (Requirement 4.4 - Auto-filled from passport) */}
            <Animated.View entering={FadeInDown.delay(500).springify()}>
              <Input
                label="Visit Address"
                value={visitAddress}
                onChangeText={setVisitAddress}
                placeholder="Enter your address"
                multiline
                numberOfLines={3}
                testID="visit-address-input"
              />
              <Text style={styles.helperText}>
                Agent will visit this address for biometric verification
              </Text>
            </Animated.View>
          </>
        )}

        {/* Error Message */}
        {error ? (
          <Animated.View entering={FadeInDown.springify()} style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={20} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </Animated.View>
        ) : null}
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
          disabled={!canContinue || submitting}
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
  sectionLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 12,
    marginTop: 8,
  },
  optionCard: {
    marginBottom: 16,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  checkmark: {
    marginLeft: 8,
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  datePickerText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
    marginLeft: 12,
  },
  slotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -6,
    marginBottom: 24,
  },
  slotButton: {
    width: "31%",
    margin: "1%",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  slotButtonDisabled: {
    backgroundColor: Colors.background,
    borderColor: Colors.borderLight,
  },
  slotButtonSelected: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  slotText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  slotTextDisabled: {
    color: Colors.textMuted,
  },
  slotTextSelected: {
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  slotUnavailable: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 2,
  },
  loadingContainer: {
    paddingVertical: 32,
    alignItems: "center",
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  helperText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginTop: 8,
    lineHeight: 18,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.errorLight,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.error,
    marginLeft: 12,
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
