import React, { createContext, useContext, useEffect } from "react";
import { Platform } from "react-native";
import Purchases from "react-native-purchases";
import { useMutation, useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import * as Device from "expo-device";

const REVENUECAT_IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
const REVENUECAT_ANDROID_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;

export const REVENUECAT_ENTITLEMENT_IDENTIFIER = "premium";
export const REVENUECAT_VERIFIED_ENTITLEMENT = "verified";

function localSimulatorTestKey() {
  // expo-constants no longer has isDevice. A simulator reports Device.isDevice === false.
  if (Platform.OS === "web" || Device.isDevice) return undefined;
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
  const apiKey = getRevenueCatApiKey();
  if (!apiKey) throw new Error("RevenueCat Public API Key not found");

  Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey });

  console.log("Configured RevenueCat");
}

function useSubscriptionContext() {
  const customerInfoQuery = useQuery({
    queryKey: ["revenuecat", "customer-info"],
    queryFn: async () => {
      try {
        const info = await Purchases.getCustomerInfo();
        return info;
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
        const offerings = await Purchases.getOfferings();
        return offerings;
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
      const { customerInfo } = await Purchases.purchasePackage(packageToPurchase);
      return customerInfo;
    },
    onSuccess: () => customerInfoQuery.refetch(),
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      return Purchases.restorePurchases();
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

export function RevenueCatIdentity({ userId }: { userId: string }) {
  useEffect(() => {
    if (Platform.OS === "web" || !userId) return;
    Purchases.logIn(userId).catch((error) => {
      console.warn("RevenueCat logIn failed:", error);
    });
  }, [userId]);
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
