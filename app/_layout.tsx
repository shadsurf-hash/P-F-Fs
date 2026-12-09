import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, router, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import PremiumGateModal from "@/components/PremiumGateModal";
import VerifiedGateModal from "@/components/VerifiedGateModal";
import PhotosensitiveWarningModal from "@/components/PhotosensitiveWarningModal";
import OnboardingModal from "@/components/OnboardingModal";
import { queryClient } from "@/lib/query-client";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { FindPassProvider } from "@/contexts/FindPassContext";
import { SignalLimitProvider } from "@/contexts/SignalLimitContext";
import { initializeRevenueCat, RevenueCatIdentity, SubscriptionProvider } from "@/lib/revenuecat";
import * as Sentry from "@sentry/react-native";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
if (sentryDsn) {
  Sentry.init({ dsn: sentryDsn, tracesSampleRate: 0.1 });
}
if (Platform.OS !== "web") {
  try {
    initializeRevenueCat();
  } catch (e) {
    console.warn("RevenueCat init failed:", e);
  }
}
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
} from "@expo-google-fonts/poppins";

SplashScreen.preventAutoHideAsync();

function useProtectedRoute() {
  const { isLoggedIn, isAgeVerified, needsUsername, profileReady, ageReady } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!profileReady || !ageReady) return;
    const screen = segments[0];
    const needsAuth = screen === "(tabs)" || screen === "find" || screen === "party" || screen === "settings" || screen === "signal-mode";

    if (!isLoggedIn) {
      if (needsAuth) router.replace("/login");
      return;
    }
    if (needsUsername) {
      if (screen !== "login") router.replace("/login");
      return;
    }
    if (!isAgeVerified) {
      if (screen === "login" || needsAuth) router.replace("/age-verify");
      return;
    }
    if (screen === "login" || screen === "age-verify" || screen === undefined) {
      router.replace("/(tabs)");
    }
  }, [isLoggedIn, isAgeVerified, needsUsername, profileReady, ageReady, segments]);
}

function RootLayoutNav() {
  const { userId } = useAuth();
  useProtectedRoute();

  return (
    <>
    <RevenueCatIdentity userId={userId} />
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="age-verify" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="signal/[type]"
        options={{
          presentation: "fullScreenModal",
          animation: "fade",
        }}
      />
      <Stack.Screen
        name="find"
        options={{
          presentation: "fullScreenModal",
          animation: "fade",
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          presentation: "modal",
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="how-it-works"
        options={{
          presentation: "modal",
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="party"
        options={{
          presentation: "fullScreenModal",
          animation: "fade",
        }}
      />
      <Stack.Screen
        name="signal-mode"
        options={{
          presentation: "fullScreenModal",
          animation: "fade",
        }}
      />
    </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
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
          {Platform.OS === "web" ? (
            <AuthProvider>
              <SubscriptionProvider>
                <FindPassProvider>
                  <SignalLimitProvider>
                    <RootLayoutNav />
                    <PremiumGateModal />
                    <VerifiedGateModal />
                    <PhotosensitiveWarningModal />
                    <OnboardingModal />
                  </SignalLimitProvider>
                </FindPassProvider>
              </SubscriptionProvider>
            </AuthProvider>
          ) : (
            <KeyboardProvider>
              <AuthProvider>
                <SubscriptionProvider>
                  <FindPassProvider>
                    <SignalLimitProvider>
                      <RootLayoutNav />
                      <PremiumGateModal />
                      <VerifiedGateModal />
                      <PhotosensitiveWarningModal />
                      <OnboardingModal />
                    </SignalLimitProvider>
                  </FindPassProvider>
                </SubscriptionProvider>
              </AuthProvider>
            </KeyboardProvider>
          )}
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
