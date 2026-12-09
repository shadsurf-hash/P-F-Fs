import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "./AuthContext";
import { useSubscription } from "@/lib/revenuecat";

const FREE_DAILY_LIMIT = 10;
const VERIFIED_DAILY_LIMIT = 25;
const STORAGE_KEY_COUNT = "@signal_count";
const STORAGE_KEY_DATE = "@signal_date";

interface SignalLimitContextValue {
  signalsRemaining: number;
  signalsUsed: number;
  dailyLimit: number;
  isUnlimited: boolean;
  useSignal: () => boolean;
}

const SignalLimitContext = createContext<SignalLimitContextValue | null>(null);

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function SignalLimitProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn, isVerified, isPremium } = useAuth();
  const { isSubscribed, isVerifiedPurchased } = useSubscription();
  const userIsVerified = isVerified || isVerifiedPurchased;
  const unlimited = isPremium || isSubscribed;
  const [signalsUsed, setSignalsUsed] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadCount();
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      setSignalsUsed(0);
    }
  }, [isLoggedIn]);

  const loadCount = async () => {
    try {
      const [dateResult, countResult] = await AsyncStorage.multiGet([STORAGE_KEY_DATE, STORAGE_KEY_COUNT]);
      const storedDate = dateResult[1];
      const storedCount = countResult[1];
      const today = getTodayKey();

      if (storedDate === today && storedCount) {
        setSignalsUsed(parseInt(storedCount, 10) || 0);
      } else {
        setSignalsUsed(0);
        await AsyncStorage.multiSet([
          [STORAGE_KEY_DATE, today],
          [STORAGE_KEY_COUNT, "0"],
        ]);
      }
    } catch {
    } finally {
      setLoaded(true);
    }
  };

  const effectiveLimit = userIsVerified ? VERIFIED_DAILY_LIMIT : FREE_DAILY_LIMIT;

  const useSignal = useCallback((): boolean => {
    if (unlimited) return true;

    const newCount = signalsUsed + 1;
    setSignalsUsed(newCount);
    AsyncStorage.multiSet([
      [STORAGE_KEY_DATE, getTodayKey()],
      [STORAGE_KEY_COUNT, String(newCount)],
    ]);
    return true;
  }, [unlimited, signalsUsed, effectiveLimit]);

  const isUnlimited = unlimited;
  const signalsRemaining = isUnlimited ? Infinity : Math.max(0, effectiveLimit - signalsUsed);

  const value = useMemo(
    () => ({
      signalsRemaining,
      signalsUsed,
      dailyLimit: effectiveLimit,
      isUnlimited,
      useSignal,
    }),
    [signalsRemaining, signalsUsed, effectiveLimit, isUnlimited, useSignal]
  );

  return <SignalLimitContext.Provider value={value}>{children}</SignalLimitContext.Provider>;
}

export function useSignalLimit() {
  const context = useContext(SignalLimitContext);
  if (!context) {
    throw new Error("useSignalLimit must be used within a SignalLimitProvider");
  }
  return context;
}
