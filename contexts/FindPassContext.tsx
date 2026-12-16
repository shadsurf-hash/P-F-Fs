import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { useSubscription } from "@/lib/revenuecat";

type PremiumGateFeature = "party" | "find" | null;

interface FindPassContextValue {
  hasAccess: boolean;
  showPremiumGate: boolean;
  setShowPremiumGate: (v: boolean) => void;
  premiumGateFeature: PremiumGateFeature;
  setPremiumGateFeature: (v: PremiumGateFeature) => void;
  showVerifiedGate: boolean;
  setShowVerifiedGate: (v: boolean) => void;
}

const FindPassContext = createContext<FindPassContextValue | null>(null);

export function FindPassProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn, isPremium } = useAuth();
  const { isSubscribed } = useSubscription();
  const [showPremiumGate, setShowPremiumGate] = useState(false);
  const [premiumGateFeature, setPremiumGateFeature] = useState<PremiumGateFeature>(null);
  const [showVerifiedGate, setShowVerifiedGate] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      setShowPremiumGate(false);
      setPremiumGateFeature(null);
      setShowVerifiedGate(false);
    }
  }, [isLoggedIn]);

  const hasAccess = isPremium || isSubscribed;

  useEffect(() => {
    if (!hasAccess) return;
    setShowPremiumGate(false);
    setPremiumGateFeature(null);
  }, [hasAccess]);

  const value = useMemo(
    () => ({
      hasAccess,
      showPremiumGate,
      setShowPremiumGate,
      premiumGateFeature,
      setPremiumGateFeature,
      showVerifiedGate,
      setShowVerifiedGate,
    }),
    [hasAccess, showPremiumGate, premiumGateFeature, showVerifiedGate]
  );

  return <FindPassContext.Provider value={value}>{children}</FindPassContext.Provider>;
}

export function useFindPass() {
  const context = useContext(FindPassContext);
  if (!context) {
    throw new Error("useFindPass must be used within a FindPassProvider");
  }
  return context;
}
