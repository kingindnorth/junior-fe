import React, { useState, useEffect, useRef } from "react";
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
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { Button } from "@/components/ui/Button";
import ProgressAnimation from "@/components/ProgressAnimation";
import { useOnboarding, type ActivationStatus } from "@/context/OnboardingContext";
import { pollActivationStatus } from "@/services/api";
import {
  trackScreenView,
  trackCTAClick,
} from "@/services/analytics";

export default function ActivationProgressScreen() {
  const insets = useSafeAreaInsets();
  const {
    activationStatus,
    setActivationStatus,
  } = useOnboarding();

  const [localStatus, setLocalStatus] = useState<ActivationStatus>(
    activationStatus || "submitted"
  );
  const [notifyEnabled, setNotifyEnabled] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    trackScreenView("activation_progress");
  }, []);

  // Start polling when component mounts or status is reset (Requirement 8.3)
  useEffect(() => {
    // Only poll if status is not completed or failed
    if (localStatus !== "completed" && localStatus !== "failed" && !isPolling) {
      startPolling();
    }

    return () => {
      stopPolling();
    };
  }, [localStatus]);

  // Start polling activation status (Requirement 8.3)
  const startPolling = () => {
    setIsPolling(true);
    
    // Poll immediately on start
    pollStatus();
    
    // Then poll every 2 seconds (Requirement 8.3)
    pollingIntervalRef.current = setInterval(() => {
      pollStatus();
    }, 2000);
  };

  // Stop polling
  const stopPolling = () => {
    setIsPolling(false);
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  // Poll activation status from API (Requirement 8.3)
  const pollStatus = async () => {
    try {
      const newStatus = await pollActivationStatus();
      
      // Update UI based on status (Requirement 8.3)
      if (newStatus !== localStatus) {
        setLocalStatus(newStatus);
        setActivationStatus(newStatus);
        
        // Provide haptic feedback on status change
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        
        // Stop polling if completed or failed
        if (newStatus === "completed" || newStatus === "failed") {
          stopPolling();
        }
      }
    } catch (error) {
      console.error("Failed to poll activation status:", error);
      // Continue polling even on error - don't stop the process
    }
  };

  // Cleanup polling on unmount (Requirement 8.3)
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, []);

  // Handle navigation on completion (Requirement 8.6)
  useEffect(() => {
    if (localStatus === "completed") {
      // Navigate to success screen after a brief delay
      const timer = setTimeout(() => {
        router.push("/success");
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [localStatus]);

  // Handle retry on failed status (Requirement 8.7)
  const handleRetry = () => {
    trackCTAClick("retry_activation", "activation_progress");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Reset status and restart polling
    setLocalStatus("submitted");
    setActivationStatus("submitted");
    setNotifyEnabled(false);
    // Polling will restart automatically via the polling effect
  };

  // Handle notify me option (Requirement 8.8)
  const handleNotifyMe = () => {
    trackCTAClick("notify_me", "activation_progress");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNotifyEnabled(true);
    
    // In production, this would register for push notifications
    console.log("User opted for notification on completion");
  };

  // Handle done button (Requirement 8.6)
  const handleDone = () => {
    trackCTAClick("done", "activation_progress");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push("/success");
  };

  // Get current step based on status
  const getCurrentStep = (): number => {
    switch (localStatus) {
      case "submitted":
        return 1;
      case "processing":
        return 2;
      case "under_review":
        return 3;
      case "completed":
        return 4;
      case "failed":
        return 1; // Reset to first step on failure
      default:
        return 1;
    }
  };

  // Get status message (Requirement 8.4, 8.5)
  const getStatusMessage = (): string => {
    switch (localStatus) {
      case "submitted":
        return "Your application has been submitted successfully";
      case "processing":
        return "We're processing your application...";
      case "under_review":
        return "Your application is under review";
      case "completed":
        return "Congratulations! Your account is activated";
      case "failed":
        return "Activation failed. Please try again";
      default:
        return "";
    }
  };

  // Determine which CTA to show (Requirement 8.4-8.8)
  const renderCTA = () => {
    if (localStatus === "completed") {
      return (
        <Button
          variant="primary"
          onPress={handleDone}
          testID="done-button"
        >
          Done
        </Button>
      );
    }

    if (localStatus === "failed") {
      return (
        <Button
          variant="primary"
          onPress={handleRetry}
          testID="retry-button"
        >
          Retry
        </Button>
      );
    }

    // For processing/under_review states
    if (!notifyEnabled) {
      return (
        <Button
          variant="outline"
          onPress={handleNotifyMe}
          testID="notify-me-button"
        >
          Notify Me
        </Button>
      );
    }

    return (
      <View style={styles.notifyEnabledContainer}>
        <Text style={styles.notifyEnabledText}>
          ✓ We'll notify you when your account is ready
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* ProgressHeader with step 14 of 16, no back button (Requirement 8.1) */}
      <ProgressHeader 
        step={14} 
        totalSteps={16}
        onBack={() => {}} // Disable back navigation
      />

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
          <Text style={styles.title}>Activating Your Account</Text>
          <Text style={styles.subtitle}>
            Please wait while we set up your abc Junior account
          </Text>
        </Animated.View>

        {/* Multi-step progress bar (Requirement 8.1) */}
        <Animated.View 
          entering={FadeInDown.delay(200).springify()}
          style={styles.progressContainer}
        >
          <View style={styles.stepsContainer}>
            {["Submitted", "Processing", "Review", "Complete"].map((label, index) => {
              const stepNumber = index + 1;
              const isActive = stepNumber === getCurrentStep();
              const isCompleted = stepNumber < getCurrentStep();
              
              return (
                <View key={label} style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      isCompleted && styles.stepCircleCompleted,
                      isActive && styles.stepCircleActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepNumber,
                        (isCompleted || isActive) && styles.stepNumberActive,
                      ]}
                    >
                      {stepNumber}
                    </Text>
                  </View>
                  <Text style={styles.stepLabel}>{label}</Text>
                  {index < 3 && (
                    <View
                      style={[
                        styles.stepConnector,
                        isCompleted && styles.stepConnectorCompleted,
                      ]}
                    />
                  )}
                </View>
              );
            })}
          </View>
        </Animated.View>

        {/* Status message (Requirement 8.4, 8.5) */}
        <Animated.View 
          entering={FadeInDown.delay(300).springify()}
          style={styles.statusContainer}
        >
          <Text style={styles.statusMessage}>{getStatusMessage()}</Text>
        </Animated.View>

        {/* Placeholder for ProgressAnimation component (Task 15.2) */}
        <Animated.View 
          entering={FadeInDown.delay(400).springify()}
          style={styles.animationContainer}
        >
          <ProgressAnimation status={localStatus} />
        </Animated.View>
      </ScrollView>

      {/* Fixed Bottom Button */}
      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom || 20 },
        ]}
      >
        {renderCTA()}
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
    marginBottom: 32,
  },
  progressContainer: {
    marginBottom: 32,
  },
  stepsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    position: "relative",
  },
  stepItem: {
    flex: 1,
    alignItems: "center",
    position: "relative",
  },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    zIndex: 2,
  },
  stepCircleActive: {
    backgroundColor: Colors.primary,
  },
  stepCircleCompleted: {
    backgroundColor: Colors.success,
  },
  stepNumber: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
  },
  stepNumberActive: {
    color: Colors.white,
  },
  stepLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
  stepConnector: {
    position: "absolute",
    top: 20,
    left: "50%",
    right: "-50%",
    height: 2,
    backgroundColor: Colors.borderLight,
    zIndex: 1,
  },
  stepConnectorCompleted: {
    backgroundColor: Colors.success,
  },
  statusContainer: {
    backgroundColor: Colors.white,
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  statusMessage: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
    textAlign: "center",
    lineHeight: 24,
  },
  animationContainer: {
    backgroundColor: Colors.white,
    padding: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  notifyEnabledContainer: {
    backgroundColor: Colors.successMuted,
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  notifyEnabledText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.success,
    textAlign: "center",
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
