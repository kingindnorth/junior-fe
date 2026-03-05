import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { verifyAgentId, validateEReference } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import {
  trackScreenView,
  trackCTAClick,
  trackVerificationSuccess,
  trackVerificationFailure,
} from "@/services/analytics";
import { useDropOffTracking } from "@/hooks/useDropOffTracking";

type AadhaarError =
  | { type: "dob_mismatch"; message: string }
  | { type: "name_mismatch"; message: string }
  | { type: "already_exists"; message: string }
  | { type: "invalid_agent"; message: string }
  | { type: "invalid_reference"; message: string }
  | null;

export default function AgentVerifyScreen() {
  const insets = useSafeAreaInsets();
  const {
    agentId: savedAgentId,
    setAgentId,
    setAgentVerified,
    eReference: savedEReference,
    setEReference,
    setKycCompleted,
    passportData,
  } = useOnboarding();

  const [agentIdInput, setAgentIdInput] = useState(savedAgentId || "");
  const [agentVerified, setAgentVerifiedLocal] = useState(!!savedAgentId);
  const [agentName, setAgentName] = useState("");
  const [verifyingAgent, setVerifyingAgent] = useState(false);

  const [eReferenceInput, setEReferenceInput] = useState(savedEReference || "");
  const [validatingERef, setValidatingERef] = useState(false);
  const [error, setError] = useState<AadhaarError>(null);
  const [completed, setCompleted] = useState(false);

  // Track drop-off if user leaves without completing (Requirement 12.6)
  useDropOffTracking({
    stepId: "agent_verify",
    stepName: "Agent Verification & KYC",
    isCompleted: completed,
  });

  useEffect(() => {
    trackScreenView("agent_verify");
  }, []);

  // Handle Agent ID verification (Requirements 5.2-5.4)
  const handleVerifyAgent = async () => {
    if (!agentIdInput.trim()) {
      setError({
        type: "invalid_agent",
        message: "Please enter an Agent ID",
      });
      return;
    }

    setVerifyingAgent(true);
    setError(null);

    try {
      const result = await verifyAgentId(agentIdInput.trim());

      if (result.valid) {
        setAgentVerifiedLocal(true);
        setAgentName(result.agentName);
        setAgentId(agentIdInput.trim());
        setAgentVerified(true);
        trackVerificationSuccess("agent_id");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setError({
          type: "invalid_agent",
          message: "Invalid Agent ID. Please check and try again.",
        });
        trackVerificationFailure("agent_id", "invalid_agent");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (err) {
      setError({
        type: "invalid_agent",
        message: "Failed to verify Agent ID. Please try again.",
      });
      trackVerificationFailure("agent_id", "generic_error");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setVerifyingAgent(false);
    }
  };

  // Handle E-Reference validation (Requirements 5.5-5.9)
  const handleValidateEReference = async () => {
    if (!eReferenceInput.trim()) {
      setError({
        type: "invalid_reference",
        message: "Please enter an E-Reference number",
      });
      return;
    }

    setValidatingERef(true);
    setError(null);

    try {
      // Use passport data if available, otherwise use mock data for testing
      const juniorData = passportData 
        ? { name: passportData.name, dob: passportData.dob }
        : { name: "Test User", dob: "2008-01-01" };
      
      const result = await validateEReference(eReferenceInput.trim(), juniorData);

      if (result.success) {
        setEReference(eReferenceInput.trim());
        setKycCompleted(true);
        setCompleted(true); // Mark as completed before navigation
        trackVerificationSuccess("e_reference");
        trackCTAClick("continue_after_kyc", "agent_verify");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        // Navigate to address confirmation (Task 13)
        router.push("/address-confirm");
      } else {
        // Handle specific error types (Requirements 5.6-5.8)
        if (result.error === "dob_mismatch") {
          setError({
            type: "dob_mismatch",
            message: result.message,
          });
          trackVerificationFailure("e_reference", "dob_mismatch");
        } else if (result.error === "name_mismatch") {
          setError({
            type: "name_mismatch",
            message: result.message,
          });
          trackVerificationFailure("e_reference", "name_mismatch");
        } else if (result.error === "already_exists") {
          setError({
            type: "already_exists",
            message: result.message,
          });
          trackVerificationFailure("e_reference", "already_exists");
        } else {
          setError({
            type: "invalid_reference",
            message: result.message,
          });
          trackVerificationFailure("e_reference", "invalid_reference");
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (err) {
      setError({
        type: "invalid_reference",
        message: "Failed to validate E-Reference. Please try again.",
      });
      trackVerificationFailure("e_reference", "generic_error");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setValidatingERef(false);
    }
  };

  return (
    <View style={styles.root}>
      <ProgressHeader
        title="Agent Verification & KYC"
        step={11}
        totalSteps={16}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons
              name="shield-account"
              size={32}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.title}>Verify Agent & Complete KYC</Text>
          <Text style={styles.subtitle}>
            Your agent will help complete the biometric verification process using your Aadhaar.
          </Text>
        </Animated.View>

        {/* Section 1: Agent ID Verification (Requirements 5.2-5.4) */}
        <Animated.View
          entering={FadeInDown.delay(150).springify()}
          style={styles.section}
        >
          <Text style={styles.sectionTitle}>1. Agent Verification</Text>
          <Text style={styles.sectionSubtitle}>
            Enter the Agent ID provided by your abc representative
          </Text>

          <View style={styles.inputGroup}>
            <Input
              label="Agent ID"
              value={agentIdInput}
              onChangeText={setAgentIdInput}
              placeholder="e.g., AG12345"
              disabled={agentVerified}
              testID="agent-id-input"
            />

            {agentVerified && agentName ? (
              <View style={styles.successBox}>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={Colors.accent}
                />
                <Text style={styles.successText}>
                  Agent verified: {agentName}
                </Text>
              </View>
            ) : (
              <Button
                variant="primary"
                onPress={handleVerifyAgent}
                disabled={verifyingAgent || !agentIdInput.trim()}
                loading={verifyingAgent}
                testID="verify-agent-button"
              >
                Verify Agent
              </Button>
            )}
          </View>
        </Animated.View>

        {/* Section 2: Illustrated Steps (Requirement 5.1) */}
        <Animated.View
          entering={FadeInDown.delay(200).springify()}
          style={styles.section}
        >
          <Text style={styles.sectionTitle}>2. Biometric KYC Process</Text>
          <Text style={styles.sectionSubtitle}>
            Here's what happens next with your agent
          </Text>

          <View style={styles.stepsContainer}>
            <StepItem
              icon="finger-print"
              title="Fingerprint Scan"
              description="Your agent will capture your fingerprint using a biometric device"
            />
            <StepItem
              icon="eye"
              title="Iris Scan (Optional)"
              description="An iris scan may be performed for additional verification"
            />
            <StepItem
              icon="document-text"
              title="Aadhaar Verification"
              description="Your biometric data will be matched with Aadhaar records"
            />
            <StepItem
              icon="checkmark-done"
              title="KYC Complete"
              description="Once verified, your account activation will proceed"
            />
          </View>
        </Animated.View>

        {/* Section 3: E-Reference Validation (Requirements 5.5-5.9) */}
        <Animated.View
          entering={FadeInDown.delay(250).springify()}
          style={[styles.section, !agentVerified && styles.sectionDisabled]}
        >
          <Text style={styles.sectionTitle}>3. E-Reference Validation</Text>
          <Text style={styles.sectionSubtitle}>
            Enter the E-Reference number generated during biometric verification
          </Text>

          <View style={styles.inputGroup}>
            <Input
              label="E-Reference Number"
              value={eReferenceInput}
              onChangeText={setEReferenceInput}
              placeholder="e.g., ER123456"
              disabled={!agentVerified}
              testID="e-reference-input"
            />

            <Button
              variant="primary"
              onPress={handleValidateEReference}
              disabled={
                !agentVerified ||
                validatingERef ||
                !eReferenceInput.trim()
              }
              loading={validatingERef}
              testID="validate-e-reference-button"
            >
              Validate & Continue
            </Button>
          </View>

          {!agentVerified && (
            <View style={styles.infoBox}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={Colors.textMuted}
              />
              <Text style={styles.infoText}>
                Please verify the Agent ID first to proceed with E-Reference validation
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Error Display */}
        {error && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={20} color={Colors.error} />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorTitle}>
                {error.type === "invalid_agent" && "Agent Verification Failed"}
                {error.type === "dob_mismatch" && "Date of Birth Mismatch"}
                {error.type === "name_mismatch" && "Name Mismatch"}
                {error.type === "already_exists" && "Account Already Exists"}
                {error.type === "invalid_reference" && "Invalid E-Reference"}
              </Text>
              <Text style={styles.errorMessage}>{error.message}</Text>
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

// StepItem Component for illustrated steps
function StepItem({
  icon,
  title,
  description,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.stepItem}>
      <View style={styles.stepIconWrap}>
        <Ionicons name={icon} size={24} color={Colors.primary} />
      </View>
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepDescription}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingTop: 28 },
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
    marginBottom: 24,
  },
  section: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  sectionDisabled: {
    opacity: 0.6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    marginBottom: 16,
  },
  inputGroup: {
    gap: 16,
  },
  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.accentLight,
    borderRadius: 12,
    padding: 14,
  },
  successText: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.accent,
  },
  stepsContainer: {
    gap: 16,
  },
  stepItem: {
    flexDirection: "row",
    gap: 14,
  },
  stepIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.error,
    marginBottom: 4,
  },
  errorMessage: {
    fontSize: 13,
    color: Colors.error,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});
