import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
  ScrollView,
  Image,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import Colors from "@/constants/colors";
import ProgressHeader from "@/components/ProgressHeader";
import { extractPassportData } from "@/services/api";
import { useOnboarding } from "@/context/OnboardingContext";
import type { PassportData } from "@/services/api";
import { trackScreenView, trackCTAClick, trackVerificationSuccess, trackVerificationFailure } from "@/services/analytics";
import { useNavigationGuard } from "@/utils/navigationGuards";
import { useDropOffTracking } from "@/hooks/useDropOffTracking";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes

type PassportError =
  | { type: "file_size"; message: string }
  | { type: "unreadable"; message: string }
  | { type: "name_mismatch"; expected: string; received: string }
  | { type: "dob_mismatch"; message: string }
  | { type: "parent_name_invalid"; message: string }
  | null;

export default function PassportVerifyScreen() {
  const insets = useSafeAreaInsets();
  const onboardingContext = useOnboarding();
  const {
    passportData,
    setPassportData,
    setPassportVerified,
    panVerifiedName,
  } = onboardingContext;
  
  // Navigation guard - redirect if user shouldn't be on this screen (Requirement 11.6)
  useNavigationGuard("/passport-verify", onboardingContext);

  const [frontImage, setFrontImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [backImage, setBackImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [processing, setProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<PassportData | null>(passportData);
  const [error, setError] = useState<PassportError>(null);
  const [completed, setCompleted] = useState(false);

  // Track drop-off if user leaves without completing (Requirement 12.6)
  useDropOffTracking({
    stepId: "passport_verify",
    stepName: "Passport Verification",
    isCompleted: completed,
  });

  useEffect(() => {
    trackScreenView("passport_verify");
  }, []);

  // Calculate age from DOB
  const calculateAge = (dobString: string): number => {
    const dob = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  // Validate file size (Requirement 1.5)
  const validateFileSize = (asset: ImagePicker.ImagePickerAsset): boolean => {
    if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE) {
      setError({
        type: "file_size",
        message: `File size exceeds 5MB limit. Please select a smaller image.`,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return false;
    }
    return true;
  };

  // Pick image from camera or gallery
  const pickImage = async (side: "front" | "back") => {
    try {
      // Request permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        alert("Sorry, we need camera roll permissions to upload passport images.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        // Validate file size (Requirement 1.5)
        if (!validateFileSize(asset)) {
          return;
        }

        if (side === "front") {
          setFrontImage(asset);
        } else {
          setBackImage(asset);
        }
        setError(null);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (err) {
      console.error("Error picking image:", err);
    }
  };

  // Launch camera
  const launchCamera = async (side: "front" | "back") => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        alert("Sorry, we need camera permissions to take passport photos.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        // Validate file size (Requirement 1.5)
        if (!validateFileSize(asset)) {
          return;
        }

        if (side === "front") {
          setFrontImage(asset);
        } else {
          setBackImage(asset);
        }
        setError(null);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (err) {
      console.error("Error launching camera:", err);
    }
  };

  // Retake image
  const retakeImage = (side: "front" | "back") => {
    if (side === "front") {
      setFrontImage(null);
    } else {
      setBackImage(null);
    }
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Process OCR extraction (Requirements 1.6-1.11)
  const handleExtractData = async () => {
    if (!frontImage || !backImage) return;

    setProcessing(true);
    setError(null);

    try {
      // Call OCR API (Requirement 1.6)
      const data = await extractPassportData(frontImage.uri, backImage.uri);

      // Validate extracted data (Requirements 1.9-1.11)
      
      // Check name mismatch with PAN (Requirement 1.9)
      if (panVerifiedName && data.name.toUpperCase() !== panVerifiedName.toUpperCase()) {
        setError({
          type: "name_mismatch",
          expected: panVerifiedName,
          received: data.name,
        });
        trackVerificationFailure("passport_ocr", "name_mismatch");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setProcessing(false);
        return;
      }

      // Check age range (Requirement 1.10)
      const age = calculateAge(data.dob);
      if (age < 14 || age > 18) {
        setError({
          type: "dob_mismatch",
          message: `Age must be between 14-18 years. Calculated age: ${age} years.`,
        });
        trackVerificationFailure("passport_ocr", "dob_mismatch");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setProcessing(false);
        return;
      }

      // Check parent name (Requirement 1.11)
      if (!data.parentName || data.parentName.trim().length === 0) {
        setError({
          type: "parent_name_invalid",
          message: "Parent name is missing or invalid in passport data.",
        });
        trackVerificationFailure("passport_ocr", "parent_name_invalid");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setProcessing(false);
        return;
      }

      // All validations passed (Requirement 1.12)
      setExtractedData(data);
      trackVerificationSuccess("passport_ocr");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      // Handle OCR failure (Requirement 1.8)
      if (err.message === "OCR_UNREADABLE") {
        setError({
          type: "unreadable",
          message: "Unable to read passport. Please ensure images are clear and well-lit.",
        });
        trackVerificationFailure("passport_ocr", "unreadable");
      } else {
        setError({
          type: "unreadable",
          message: "Failed to extract passport data. Please try again.",
        });
        trackVerificationFailure("passport_ocr", "generic_error");
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setProcessing(false);
    }
  };

  // Confirm and proceed
  const handleConfirm = () => {
    if (extractedData) {
      setPassportData(extractedData);
      setPassportVerified(true);
      setCompleted(true); // Mark as completed before navigation
      trackCTAClick("confirm_passport", "passport_verify");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Navigate to financial details screen (Task 8)
      router.push("/financial-details");
    }
  };

  // Auto-trigger extraction when both images are uploaded
  useEffect(() => {
    if (frontImage && backImage && !processing && !extractedData && !error) {
      handleExtractData();
    }
  }, [frontImage, backImage]);

  const canProceed = extractedData !== null;

  return (
    <View style={styles.root}>
      <ProgressHeader title="Passport Verification" step={7} totalSteps={16} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons
              name="passport"
              size={32}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.title}>Upload Passport</Text>
          <Text style={styles.subtitle}>
            Upload clear photos of your passport's front and back pages for identity verification.
          </Text>
        </Animated.View>

        {/* Upload Zones */}
        <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.uploadSection}>
          {/* Front Image Upload */}
          <Text style={styles.uploadLabel}>Front Page</Text>
          {frontImage ? (
            <View style={styles.imagePreview}>
              <Image source={{ uri: frontImage.uri }} style={styles.previewImage} />
              <Pressable
                style={styles.retakeBtn}
                onPress={() => retakeImage("front")}
              >
                <Ionicons name="refresh" size={16} color={Colors.white} />
                <Text style={styles.retakeBtnText}>Retake</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.uploadZone}>
              <Ionicons name="document-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.uploadZoneText}>Drag & drop or</Text>
              <View style={styles.uploadActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.uploadBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => pickImage("front")}
                >
                  <Ionicons name="images-outline" size={18} color={Colors.primary} />
                  <Text style={styles.uploadBtnText}>Choose File</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.uploadBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => launchCamera("front")}
                >
                  <Ionicons name="camera-outline" size={18} color={Colors.primary} />
                  <Text style={styles.uploadBtnText}>Camera</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Back Image Upload */}
          <Text style={[styles.uploadLabel, { marginTop: 20 }]}>Back Page</Text>
          {backImage ? (
            <View style={styles.imagePreview}>
              <Image source={{ uri: backImage.uri }} style={styles.previewImage} />
              <Pressable
                style={styles.retakeBtn}
                onPress={() => retakeImage("back")}
              >
                <Ionicons name="refresh" size={16} color={Colors.white} />
                <Text style={styles.retakeBtnText}>Retake</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.uploadZone}>
              <Ionicons name="document-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.uploadZoneText}>Drag & drop or</Text>
              <View style={styles.uploadActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.uploadBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => pickImage("back")}
                >
                  <Ionicons name="images-outline" size={18} color={Colors.primary} />
                  <Text style={styles.uploadBtnText}>Choose File</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.uploadBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => launchCamera("back")}
                >
                  <Ionicons name="camera-outline" size={18} color={Colors.primary} />
                  <Text style={styles.uploadBtnText}>Camera</Text>
                </Pressable>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Processing State */}
        {processing && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.processingBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.processingText}>Extracting passport data...</Text>
          </Animated.View>
        )}

        {/* Error Display */}
        {error && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={20} color={Colors.error} />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorTitle}>
                {error.type === "file_size" && "File Too Large"}
                {error.type === "unreadable" && "Unable to Read Passport"}
                {error.type === "name_mismatch" && "Name Mismatch"}
                {error.type === "dob_mismatch" && "Age Verification Failed"}
                {error.type === "parent_name_invalid" && "Parent Name Missing"}
              </Text>
              <Text style={styles.errorMessage}>
                {error.type === "name_mismatch"
                  ? `Expected: ${error.expected}\nReceived: ${error.received}`
                  : error.message}
              </Text>
            </View>
          </Animated.View>
        )}

        {/* Extracted Details Card (Requirement 1.12) */}
        {extractedData && !processing && (
          <ExtractedDetailsCard data={extractedData} />
        )}
      </ScrollView>

      {/* CTA Button */}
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
            !canProceed && styles.continueBtnDisabled,
            pressed && canProceed && { opacity: 0.9 },
          ]}
          onPress={handleConfirm}
          disabled={!canProceed}
          testID="confirm-passport"
        >
          <Text style={styles.continueBtnText}>Confirm & Continue</Text>
          <Ionicons name="arrow-forward" size={20} color={Colors.white} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

// ExtractedDetailsCard Component (Requirement 1.12)
function ExtractedDetailsCard({ data }: { data: PassportData }) {
  return (
    <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.detailsCard}>
      <View style={styles.detailsHeader}>
        <Ionicons name="checkmark-circle" size={24} color={Colors.accent} />
        <Text style={styles.detailsTitle}>Passport Details Extracted</Text>
      </View>
      
      <View style={styles.detailsContent}>
        <DetailRow label="Full Name" value={data.name} />
        <DetailRow label="Date of Birth" value={new Date(data.dob).toLocaleDateString()} />
        <DetailRow label="Passport Number" value={data.passportNumber} />
        <DetailRow label="Expiry Date" value={new Date(data.expiryDate).toLocaleDateString()} />
        <DetailRow label="Parent Name" value={data.parentName} />
        <DetailRow label="Address" value={data.address} />
      </View>

      <View style={styles.detailsFooter}>
        <Ionicons name="information-circle-outline" size={16} color={Colors.textMuted} />
        <Text style={styles.detailsFooterText}>
          Please verify all details are correct before continuing
        </Text>
      </View>
    </Animated.View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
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
  uploadSection: {
    marginBottom: 20,
  },
  uploadLabel: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 12,
  },
  uploadZone: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: Colors.border,
    padding: 32,
    alignItems: "center",
    gap: 12,
  },
  uploadZoneText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
  },
  uploadActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  imagePreview: {
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewImage: {
    width: "100%",
    height: 200,
    resizeMode: "cover",
  },
  retakeBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retakeBtnText: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
  },
  processingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.primaryMuted,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  processingText: {
    fontSize: 14,
    color: Colors.primary,
    fontFamily: "Inter_500Medium",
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
  detailsCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginTop: 20,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  detailsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  detailsContent: {
    gap: 12,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  detailLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    flex: 1,
    textAlign: "right",
  },
  detailsFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  detailsFooterText: {
    flex: 1,
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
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
