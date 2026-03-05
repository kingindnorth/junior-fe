import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import ConfettiCannon from "react-native-confetti-cannon";
import Colors from "@/constants/colors";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useOnboarding, type AccountSummary } from "@/context/OnboardingContext";
import { getAccountSummary } from "@/services/api";
import {
  trackScreenView,
  trackCTAClick,
} from "@/services/analytics";

const { width, height } = Dimensions.get("window");

export default function SuccessScreen() {
  const insets = useSafeAreaInsets();
  const {
    accountSummary,
    setAccountSummary,
    clearSensitiveData,
  } = useOnboarding();

  const [localSummary, setLocalSummary] = useState<AccountSummary | null>(
    accountSummary
  );
  const [loading, setLoading] = useState(!accountSummary);
  const [downloadingKit, setDownloadingKit] = useState(false);
  
  // Ref for confetti cannon (Requirement 9.1)
  const confettiRef = useRef<ConfettiCannon | null>(null);

  useEffect(() => {
    trackScreenView("success");
    
    // Trigger haptic feedback for success
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    // Trigger confetti animation on mount (Requirement 9.1)
    setTimeout(() => {
      confettiRef.current?.start();
    }, 300);
    
    // Clear sensitive data on completion (Requirement 11.5)
    // This removes Aadhaar E-Reference and PAN details from storage
    clearSensitiveData();
  }, [clearSensitiveData]);

  // Fetch account summary if not already in context (Requirement 9.2)
  useEffect(() => {
    if (!accountSummary) {
      fetchAccountSummary();
    }
  }, [accountSummary]);

  const fetchAccountSummary = async () => {
    try {
      setLoading(true);
      const summary = await getAccountSummary();
      setLocalSummary(summary);
      setAccountSummary(summary);
    } catch (error) {
      console.error("Failed to fetch account summary:", error);
      // Show error state or retry option
    } finally {
      setLoading(false);
    }
  };

  // Mask account number to show only last 4 digits (Requirement 9.3)
  const maskAccountNumber = (accountNumber: string): string => {
    if (!accountNumber || accountNumber.length < 4) return accountNumber;
    
    const lastFour = accountNumber.slice(-4);
    const maskedPart = "XXXX XXXX ";
    return `${maskedPart}${lastFour}`;
  };

  // Handle download welcome kit (Requirement 9.4, 9.5)
  const handleDownloadKit = async () => {
    trackCTAClick("download_welcome_kit", "success");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    setDownloadingKit(true);
    
    try {
      // Generate welcome kit content
      const welcomeKitContent = generateWelcomeKitHTML(localSummary);
      
      // Create file path
      const fileName = `abc_Junior_Welcome_Kit_${Date.now()}.html`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Write HTML content to file
      await FileSystem.writeAsStringAsync(fileUri, welcomeKitContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      
      if (isAvailable) {
        // Share/download the file
        await Sharing.shareAsync(fileUri, {
          mimeType: "text/html",
          dialogTitle: "Download Welcome Kit",
          UTI: "public.html",
        });
        
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        // Fallback for platforms where sharing is not available
        console.log("Welcome kit saved to:", fileUri);
        alert(`Welcome kit saved successfully!\n\nLocation: ${fileUri}`);
      }
    } catch (error) {
      console.error("Failed to download welcome kit:", error);
      alert("Failed to download welcome kit. Please try again.");
    } finally {
      setDownloadingKit(false);
    }
  };

  // Generate HTML content for welcome kit (Requirement 9.4, 9.5)
  const generateWelcomeKitHTML = (summary: AccountSummary | null): string => {
    if (!summary) {
      return "<html><body><h1>Welcome to abc Junior!</h1></body></html>";
    }

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>abc Junior Welcome Kit</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #333;
    }
    .container {
      background: white;
      border-radius: 16px;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .header {
      text-align: center;
      margin-bottom: 40px;
      border-bottom: 3px solid #667eea;
      padding-bottom: 20px;
    }
    .logo {
      font-size: 48px;
      font-weight: bold;
      color: #667eea;
      margin-bottom: 10px;
    }
    h1 {
      color: #667eea;
      font-size: 32px;
      margin: 0 0 10px 0;
    }
    .subtitle {
      color: #666;
      font-size: 18px;
    }
    .section {
      margin: 30px 0;
    }
    .section-title {
      font-size: 20px;
      font-weight: 600;
      color: #667eea;
      margin-bottom: 15px;
      border-left: 4px solid #667eea;
      padding-left: 12px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #eee;
    }
    .detail-label {
      color: #666;
      font-weight: 500;
    }
    .detail-value {
      color: #333;
      font-weight: 600;
    }
    .info-box {
      background: #f0f4ff;
      border-left: 4px solid #667eea;
      padding: 20px;
      margin: 20px 0;
      border-radius: 8px;
    }
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 2px solid #eee;
      color: #666;
      font-size: 14px;
    }
    .success-badge {
      display: inline-block;
      background: #10b981;
      color: white;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">🎉</div>
      <h1>Welcome to abc Junior!</h1>
      <div class="subtitle">Your account has been successfully activated</div>
      <div class="success-badge">✓ Account Active</div>
    </div>

    <div class="section">
      <div class="section-title">Account Details</div>
      <div class="detail-row">
        <span class="detail-label">Account Number</span>
        <span class="detail-value">${maskAccountNumber(summary.accountNumber)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">IFSC Code</span>
        <span class="detail-value">${summary.ifscCode}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Account Type</span>
        <span class="detail-value">${summary.accountType}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Branch</span>
        <span class="detail-value">${summary.branchName}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Activation Date</span>
        <span class="detail-value">${new Date(summary.activationDate).toLocaleDateString()}</span>
      </div>
    </div>

    <div class="info-box">
      <strong>📦 Debit Card Delivery</strong><br>
      Your personalized debit card will be delivered to your registered address within 6-8 business days.
    </div>

    <div class="section">
      <div class="section-title">Next Steps</div>
      <ul style="line-height: 1.8; color: #666;">
        <li>Wait for your debit card to arrive at your registered address</li>
        <li>Activate your card using the abc app once received</li>
        <li>Set up your PIN for secure transactions</li>
        <li>Start exploring the features of your abc Junior account</li>
        <li>Track your spending and savings goals in the app</li>
      </ul>
    </div>

    <div class="section">
      <div class="section-title">Important Information</div>
      <ul style="line-height: 1.8; color: #666;">
        <li>Keep your account details secure and confidential</li>
        <li>Never share your PIN or OTP with anyone</li>
        <li>Monitor your account regularly through the abc app</li>
        <li>Contact customer support for any queries or concerns</li>
      </ul>
    </div>

    <div class="footer">
      <p><strong>Need Help?</strong></p>
      <p>Contact us at support@abc.com or call 1800-XXX-XXXX</p>
      <p style="margin-top: 20px; font-size: 12px;">
        This is an auto-generated document. Please do not reply to this.
      </p>
    </div>
  </div>
</body>
</html>
    `.trim();
  };

  // Handle navigation to dashboard (Requirement 9.6)
  const handleGoToDashboard = () => {
    trackCTAClick("go_to_dashboard", "success");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Navigate to main app dashboard
    // In production, this would navigate to the actual dashboard
    router.push("/(tabs)");
  };

  return (
    <View style={styles.container}>
      {/* Confetti Animation (Requirement 9.1) */}
      <ConfettiCannon
        ref={confettiRef}
        count={200}
        origin={{ x: width / 2, y: -10 }}
        autoStart={false}
        fadeOut={true}
        fallSpeed={3000}
        explosionSpeed={350}
        colors={[Colors.primary, Colors.success, "#FFD700", "#FF6B6B", "#4ECDC4"]}
      />
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Success Icon/Illustration */}
        <Animated.View 
          entering={FadeIn.delay(100).springify()}
          style={styles.iconContainer}
        >
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✓</Text>
          </View>
        </Animated.View>

        {/* Success Message */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text style={styles.title}>Congratulations!</Text>
          <Text style={styles.subtitle}>
            Your abc Junior account has been successfully activated
          </Text>
        </Animated.View>

        {/* Account Summary Card (Requirement 9.2, 9.3) */}
        {loading ? (
          <Animated.View 
            entering={FadeInDown.delay(300).springify()}
            style={styles.loadingCard}
          >
            <Text style={styles.loadingText}>Loading account details...</Text>
          </Animated.View>
        ) : localSummary ? (
          <Animated.View entering={FadeInDown.delay(300).springify()}>
            <Card variant="elevated" style={styles.summaryCard}>
              <Text style={styles.cardTitle}>Account Details</Text>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Account Number</Text>
                <Text style={styles.detailValue}>
                  {maskAccountNumber(localSummary.accountNumber)}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>IFSC Code</Text>
                <Text style={styles.detailValue}>{localSummary.ifscCode}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Account Type</Text>
                <Text style={styles.detailValue}>{localSummary.accountType}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Branch</Text>
                <Text style={styles.detailValue}>{localSummary.branchName}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Activation Date</Text>
                <Text style={styles.detailValue}>
                  {new Date(localSummary.activationDate).toLocaleDateString()}
                </Text>
              </View>
            </Card>
          </Animated.View>
        ) : null}

        {/* Info Message */}
        <Animated.View 
          entering={FadeInDown.delay(400).springify()}
          style={styles.infoContainer}
        >
          <Text style={styles.infoText}>
            Your debit card will be delivered to your registered address within 6-8 business days.
          </Text>
        </Animated.View>
      </ScrollView>

      {/* Fixed Bottom Buttons */}
      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom || 20 },
        ]}
      >
        <Animated.View entering={FadeInDown.delay(500).springify()}>
          <Button
            variant="outline"
            onPress={handleDownloadKit}
            loading={downloadingKit}
            disabled={downloadingKit}
            testID="download-kit-button"
            style={styles.downloadButton}
          >
            Download Welcome Kit
          </Button>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(600).springify()}>
          <Button
            variant="primary"
            onPress={handleGoToDashboard}
            testID="go-to-dashboard-button"
          >
            Go to Dashboard
          </Button>
        </Animated.View>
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
    alignItems: "center",
  },
  iconContainer: {
    marginBottom: 24,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.success,
    alignItems: "center",
    justifyContent: "center",
  },
  successIconText: {
    fontSize: 48,
    color: Colors.white,
    fontFamily: "Inter_700Bold",
  },
  title: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 24,
    marginBottom: 32,
    textAlign: "center",
  },
  loadingCard: {
    width: "100%",
    backgroundColor: Colors.white,
    padding: 24,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 24,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  summaryCard: {
    width: "100%",
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    textAlign: "right",
    flex: 1,
    marginLeft: 16,
  },
  infoContainer: {
    width: "100%",
    backgroundColor: Colors.primaryMuted,
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  infoText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.primary,
    lineHeight: 20,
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
  downloadButton: {
    marginBottom: 12,
  },
});
