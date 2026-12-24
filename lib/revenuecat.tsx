import React, { createContext, useContext, useEffect, useRef } from "react";
import { Platform } from "react-native";
import Purchases from "react-native-purchases";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { withTimeout } from "@/lib/withTimeout";

const REVENUECAT_IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
const REVENUECAT_ANDROID_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;
const RESTORE_TIMEOUT_MS = 20000;
const PURCHASE_TIMEOUT_MS = 120000;

export const REVENUECAT_ENTITLEMENT_IDENTIFIER = "premium";
export const REVENUECAT_VERIFIED_ENTITLEMENT = "verified";

let revenueCatConfigured = false;

function localSimulatorTestKey() {
  // expo-constants no longer has isDevice. A simulator reports Device.isDevice === false.
  // Release builds must use the App Store key; RevenueCat rejects Test Store keys there.
  if (!__DEV__ || Platform.OS === "web" || Device.isDevice) return undefined;
  const key = Constants.expoConfig?.extra?.revenueCatTestApiKey;
  return typeof key === "string" && key.length > 0 ? key : undefined;
}

function getRevenueCatApiKey() {
  const testKey = localSimulatorTestKey();
  if (testKey) return testKey;

  if (Platform.OS === "ios") {
    if (!REVENUECAT_IOS_API_KEY) throw new Error("RevenueCat iOS API key not found");
    return REVENUECAT_IOS_API_KEY;
  }

  if (Platform.OS === "android") {
    if (!REVENUECAT_ANDROID_API_KEY) throw new Error("RevenueCat Android API key not found");
    return REVENUECAT_ANDROID_API_KEY;
  }

  throw new Error("RevenueCat Public API Key not found");
}

export function initializeRevenueCat() {
  if (revenueCatConfigured) return;

  const apiKey = getRevenueCatApiKey();
  if (!apiKey) throw new Error("RevenueCat Public API Key not found");

  Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey });
  revenueCatConfigured = true;

  console.log("Configured RevenueCat");
}

function useSubscriptionContext() {
  const customerInfoQuery = useQuery({
    queryKey: ["revenuecat", "customer-info"],
    queryFn: async () => {
      try {
        return await withTimeout(
          Purchases.getCustomerInfo(),
          RESTORE_TIMEOUT_MS,
          "Customer info timed out"
        );
      } catch (e) {
        console.warn("RevenueCat getCustomerInfo failed:", e);
        return null;
      }
    },
    staleTime: 60 * 1000,
    retry: false,
  });

  const offeringsQuery = useQuery({
    queryKey: ["revenuecat", "offerings"],
    queryFn: async () => {
      try {
        return await withTimeout(
          Purchases.getOfferings(),
          RESTORE_TIMEOUT_MS,
          "Offerings timed out"
        );
      } catch (e) {
        console.warn("RevenueCat getOfferings failed:", e);
        return null;
      }
    },
    staleTime: 300 * 1000,
    retry: false,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (packageToPurchase: any) => {
      const { customerInfo } = await withTimeout(
        Purchases.purchasePackage(packageToPurchase),
        PURCHASE_TIMEOUT_MS,
        "Purchase timed out. Please try again."
      );
      return customerInfo;
    },
    onSuccess: () => customerInfoQuery.refetch(),
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      return withTimeout(
        Purchases.restorePurchases(),
        RESTORE_TIMEOUT_MS,
        "Restore timed out. Please try again."
      );
    },
    onSuccess: () => customerInfoQuery.refetch(),
  });

  const isSubscribed = customerInfoQuery.data?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_IDENTIFIER] !== undefined;
  const isVerifiedPurchased = customerInfoQuery.data?.entitlements?.active?.[REVENUECAT_VERIFIED_ENTITLEMENT] !== undefined;

  return {
    customerInfo: customerInfoQuery.data,
    offerings: offeringsQuery.data,
    isSubscribed,
    isVerifiedPurchased,
    isLoading: customerInfoQuery.isLoading || offeringsQuery.isLoading,
    offeringsLoaded: offeringsQuery.isFetched,
    purchase: purchaseMutation.mutateAsync,
    restore: restoreMutation.mutateAsync,
    isPurchasing: purchaseMutation.isPending,
    isRestoring: restoreMutation.isPending,
  };
}

type SubscriptionContextValue = ReturnType<typeof useSubscriptionContext>;
const Context = createContext<SubscriptionContextValue | null>(null);

export async function clearRevenueCatUser() {
  if (Platform.OS === "web") return;
  try {
    await Purchases.logOut();
  } catch (error) {
    console.warn("RevenueCat logOut failed:", error);
  }
}

export function RevenueCatIdentity({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const previousUserId = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === "web") return;

    let cancelled = false;

    (async () => {
      try {
        if (userId) {
          await Purchases.logIn(userId);
          previousUserId.current = userId;
        } else if (previousUserId.current) {
          // Leaving an account must drop Test Store / sandbox entitlements
          // so the next login does not inherit Premium.
          await Purchases.logOut();
          previousUserId.current = null;
        }
        if (!cancelled) {
          await queryClient.invalidateQueries({ queryKey: ["revenuecat"] });
        }
      } catch (error) {
        console.warn("RevenueCat identity update failed:", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, queryClient]);

  return null;
}

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const value = useSubscriptionContext();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSubscription() {
  const ctx = useContext(Context);
  if (!ctx) {
    throw new Error("useSubscription must be used within a SubscriptionProvider");
  }
  return ctx;
}
