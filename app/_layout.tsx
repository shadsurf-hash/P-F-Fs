import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, router, useSegments, SplashScreen } from "expo-router";
import React, { useEffect, useState } from "react";
import { LogBox, Platform } from "react-native";
import * as SystemUI from "expo-system-ui";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import BootSkeleton from "@/components/BootSkeleton";
import PremiumGateModal from "@/components/PremiumGateModal";
import VerifiedGateModal from "@/components/VerifiedGateModal";
import PhotosensitiveWarningModal from "@/components/PhotosensitiveWarningModal";
import OnboardingModal from "@/components/OnboardingModal";
import { AppAlertHost } from "@/components/AppAlert";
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

// Expo Go often rejects splash hide on modal view controllers; ignore that noise.
LogBox.ignoreLogs(["No native splash screen registered for given view controller"]);

const BOOT_BACKGROUND = "#1a0a2e";

SplashScreen.preventAutoHideAsync().catch(() => undefined);
if (Platform.OS !== "web") {
  SystemUI.setBackgroundColorAsync(BOOT_BACKGROUND).catch(() => undefined);
}

function replaceAuthRoute(href: "/login" | "/age-verify" | "/(tabs)") {
  if (router.canDismiss()) router.dismissTo(href);
  else router.replace(href);
}

function useProtectedRoute() {
  const { isLoggedIn, isAgeVerified, needsUsername, ready, profileReady, ageReady } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!ready || !profileReady || !ageReady) return;
    const screen = segments[0];
    const onPublicShop = screen === "(tabs)" && segments[1] === "shop";
    const needsAuth = (screen === "(tabs)" && !onPublicShop) || screen === "find" || screen === "party" || screen === "settings" || screen === "subscription" || screen === "signal-mode" || screen === "flash";

    if (!isLoggedIn) {
      if (needsAuth || screen === "age-verify") replaceAuthRoute("/login");
      return;
    }
    if (needsUsername) {
      if (screen !== "login") replaceAuthRoute("/login");
      return;
    }
    if (!isAgeVerified) {
      if (screen !== "age-verify") replaceAuthRoute("/age-verify");
      return;
    }
    if (screen === "login" || screen === "age-verify" || screen === undefined) {
      replaceAuthRoute("/(tabs)");
    }
  }, [isLoggedIn, isAgeVerified, needsUsername, ready, profileReady, ageReady, segments]);
}

function RootLayoutNav() {
  const { userId, ready, profileReady, ageReady } = useAuth();
  const [bootReady, setBootReady] = useState(false);
  useProtectedRoute();

  useEffect(() => {
    if (ready && profileReady && ageReady) setBootReady(true);
  }, [ready, profileReady, ageReady]);

  if (!bootReady) return <BootSkeleton />;

  return (
    <>
    <RevenueCatIdentity userId={userId} />
    <Stack screenOptions={{ headerShown: false, presentation: "card", contentStyle: { backgroundColor: BOOT_BACKGROUND } }}>
      <Stack.Screen name="index" options={{ presentation: "card" }} />
      <Stack.Screen name="login" options={{ presentation: "card", animation: "slide_from_right" }} />
      <Stack.Screen name="age-verify" options={{ presentation: "card", animation: "slide_from_right" }} />
      <Stack.Screen name="(tabs)" options={{ presentation: "card", animation: "slide_from_right" }} />
      <Stack.Screen name="shop" options={{ presentation: "card" }} />
      <Stack.Screen name="site-page" options={{ presentation: "fullScreenModal", animation: "slide_from_right" }} />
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
          presentation: "fullScreenModal",
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="subscription"
        options={{
          presentation: "fullScreenModal",
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="how-it-works"
        options={{
          presentation: "fullScreenModal",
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
      <Stack.Screen
        name="flash"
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

  if (!fontsLoaded && !fontError) return <BootSkeleton />;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: BOOT_BACKGROUND }}>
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
                    <AppAlertHost />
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
                      <AppAlertHost />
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
