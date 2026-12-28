import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Session } from "@supabase/supabase-js";
import { SplashScreen } from "expo-router";
import BootSkeleton from "@/components/BootSkeleton";
import { apiFetch } from "@/lib/api";
import { clearRevenueCatUser } from "@/lib/revenuecat";
import { supabase, supabaseConfigured } from "@/lib/supabase";

function hideSplashSafely() {
  try {
    const result = SplashScreen.hideAsync() as Promise<void> | void;
    if (result && typeof (result as Promise<void>).then === "function") {
      (result as Promise<void>).catch(() => undefined);
    }
  } catch {
    // Expo Go may throw when the current VC has no splash registered.
  }
}

const AGE_KEY = "@auth_age_verified";

type Me = { userId: string; username: string | null; isPremium: boolean; isVerified: boolean };

interface AuthContextValue {
  isLoggedIn: boolean;
  isAgeVerified: boolean;
  userId: string;
  username: string;
  needsUsername: boolean;
  isPremium: boolean;
  isVerified: boolean;
  ready: boolean;
  profileReady: boolean;
  ageReady: boolean;
  refreshMe: () => Promise<void>;
  setUsername: (username: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAge: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [isAgeVerified, setIsAgeVerified] = useState(false);
  const [ready, setReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [ageReady, setAgeReady] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const refreshSeq = useRef(0);
  const sessionCheckedRef = useRef(false);

  const refreshMe = useCallback(async () => {
    const seq = ++refreshSeq.current;
    const { data } = await supabase.auth.getSession();
    if (seq !== refreshSeq.current) return;
    if (!data.session) {
      setMe(null);
      return;
    }
    const res = await apiFetch("/me");
    if (seq !== refreshSeq.current) return;
    if (!res.ok) return;
    setMe(await res.json());
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(AGE_KEY).then((value) => {
      if (!active) return;
      setIsAgeVerified(value === "true");
      setAgeReady(true);
    }).catch(() => {
      if (active) setAgeReady(true);
    });
    if (!supabaseConfigured) {
      sessionCheckedRef.current = true;
      setSessionChecked(true);
      return () => {
        active = false;
      };
    }
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession((current) => data.session ?? current);
      sessionCheckedRef.current = true;
      setSessionChecked(true);
    }).catch(() => {
      if (!active) return;
      sessionCheckedRef.current = true;
      setSessionChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      setSession((current) => next ?? (sessionCheckedRef.current ? null : current));
      if (next) setProfileReady(false);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!sessionChecked) return;

    if (!session) {
      setMe(null);
      setProfileReady(true);
      setReady(true);
      return;
    }
    let cancelled = false;
    setProfileReady(false);
    refreshMe().finally(() => {
      if (!cancelled) {
        setProfileReady(true);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [session, sessionChecked, refreshMe]);

  useEffect(() => {
    if (!ready || !ageReady) return;
    hideSplashSafely();
  }, [ready, ageReady]);

  const setUsername = useCallback(async (username: string) => {
    const res = await apiFetch("/me/username", { method: "POST", body: JSON.stringify({ username }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Could not save that username");
    await refreshMe();
  }, [refreshMe]);

  const logout = useCallback(async () => {
    await clearRevenueCatUser();
    await supabase.auth.signOut();
    setMe(null);
  }, []);

  const verifyAge = useCallback(async () => {
    setIsAgeVerified(true);
    await AsyncStorage.setItem(AGE_KEY, "true");
  }, []);

  const deleteAccount = useCallback(async () => {
    const res = await apiFetch("/me", { method: "DELETE" });
    if (!res.ok) throw new Error("Could not delete this account");
    setIsAgeVerified(false);
    await AsyncStorage.removeItem(AGE_KEY);
    await logout();
  }, [logout]);

  const value = useMemo<AuthContextValue>(() => ({
    isLoggedIn: Boolean(session),
    isAgeVerified,
    userId: me?.userId ?? session?.user?.id ?? "",
    username: me?.username ?? "",
    needsUsername: Boolean(session) && me != null && !me.username,
    isPremium: me?.isPremium ?? false,
    isVerified: me?.isVerified ?? false,
    ready,
    profileReady,
    ageReady,
    refreshMe,
    setUsername,
    logout,
    verifyAge,
    deleteAccount,
  }), [session, isAgeVerified, me, ready, profileReady, ageReady, refreshMe, setUsername, logout, verifyAge, deleteAccount]);

  if (!ready || !ageReady) return <BootSkeleton />;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
