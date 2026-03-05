import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import type { ActivationStatus } from "@/context/OnboardingContext";

interface ProgressAnimationProps {
  status: ActivationStatus;
}

export default function ProgressAnimation({ status }: ProgressAnimationProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const rotation = useSharedValue(0);

  useEffect(() => {
    // Reset animations when status changes
    scale.value = 1;
    opacity.value = 1;
    rotation.value = 0;

    // Different animations for different statuses (Requirement 8.2)
    if (status === "processing" || status === "under_review") {
      // Pulsing animation for processing/review states
      scale.value = withRepeat(
        withSequence(
          withTiming(1.2, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1, // Infinite repeat
        false
      );

      opacity.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );

      // Spinning animation for processing
      if (status === "processing") {
        rotation.value = withRepeat(
          withTiming(360, { duration: 2000, easing: Easing.linear }),
          -1,
          false
        );
      }
    } else if (status === "completed") {
      // Success animation - scale up once
      scale.value = withSequence(
        withTiming(1.3, { duration: 300, easing: Easing.out(Easing.back(1.5)) }),
        withTiming(1, { duration: 200, easing: Easing.inOut(Easing.ease) })
      );
    } else if (status === "failed") {
      // Shake animation for failure
      scale.value = withSequence(
        withTiming(1.1, { duration: 100 }),
        withTiming(0.9, { duration: 100 }),
        withTiming(1.1, { duration: 100 }),
        withTiming(1, { duration: 100 })
      );
    }
  }, [status]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ],
    opacity: opacity.value,
  }));

  // Get icon and color based on status (Requirement 8.2)
  const getStatusIcon = (): {
    name: keyof typeof Ionicons.glyphMap;
    color: string;
    backgroundColor: string;
  } => {
    switch (status) {
      case "submitted":
        return {
          name: "checkmark-circle",
          color: Colors.primary,
          backgroundColor: Colors.primaryMuted,
        };
      case "processing":
        return {
          name: "sync",
          color: Colors.primary,
          backgroundColor: Colors.primaryMuted,
        };
      case "under_review":
        return {
          name: "eye",
          color: Colors.warning,
          backgroundColor: "#FFF4E6",
        };
      case "completed":
        return {
          name: "checkmark-circle",
          color: Colors.success,
          backgroundColor: Colors.successMuted,
        };
      case "failed":
        return {
          name: "close-circle",
          color: Colors.error,
          backgroundColor: Colors.errorMuted,
        };
      default:
        return {
          name: "time",
          color: Colors.textSecondary,
          backgroundColor: Colors.borderLight,
        };
    }
  };

  const { name, color, backgroundColor } = getStatusIcon();

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.iconContainer,
          { backgroundColor },
          animatedStyle,
        ]}
      >
        <Ionicons name={name} size={64} color={color} />
      </Animated.View>

      {/* Status-specific message (Requirement 8.2) */}
      <Text style={styles.statusText}>{getStatusMessage(status)}</Text>
    </View>
  );
}

// Get status-specific message (Requirement 8.2)
function getStatusMessage(status: ActivationStatus): string {
  switch (status) {
    case "submitted":
      return "Application submitted";
    case "processing":
      return "Processing your application...";
    case "under_review":
      return "Under review by our team";
    case "completed":
      return "Account activated successfully!";
    case "failed":
      return "Activation failed";
    default:
      return "";
  }
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  statusText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
    textAlign: "center",
    marginTop: 8,
  },
});
