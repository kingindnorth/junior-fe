import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SessionTimeoutModal } from "@/components/SessionTimeoutModal";
import { queryClient } from "@/lib/query-client";
import { OnboardingProvider } from "@/context/OnboardingContext";

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="pincode" />
      <Stack.Screen name="journey" />
      <Stack.Screen name="booking" />
      <Stack.Screen name="mobile-verify" />
      <Stack.Screen name="email-verify" />
      <Stack.Screen name="pan-verify" />
      <Stack.Screen name="passport-verify" />
      <Stack.Screen name="financial-details" />
      <Stack.Screen name="nominee-details" />
      <Stack.Screen name="agent-verify" />
      <Stack.Screen name="address-confirm" />
      <Stack.Screen name="kit-selection" />
      <Stack.Screen name="activation-progress" />
      <Stack.Screen name="success" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardProvider>
            <OnboardingProvider>
              <RootLayoutNav />
              <SessionTimeoutModal />
            </OnboardingProvider>
          </KeyboardProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
