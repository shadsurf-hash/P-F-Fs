import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Session } from "@supabase/supabase-js";
import BootSkeleton from "@/components/BootSkeleton";
import { apiFetch } from "@/lib/api";
import { clearRevenueCatUser } from "@/lib/revenuecat";
import { supabase, supabaseConfigured } from "@/lib/supabase";

const AGE_KEY = "@auth_age_verified";

function ageKeyFor(userId: string) {
  return `${AGE_KEY}:${userId}`;
}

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
  const ageUserRef = useRef<string | null>(null);
  const [bootComplete, setBootComplete] = useState(false);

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
    AsyncStorage.removeItem(AGE_KEY).catch(() => undefined);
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

    const userId = session?.user?.id ?? null;
    if (ageUserRef.current !== userId) {
      ageUserRef.current = userId;
      setIsAgeVerified(false);
      setAgeReady(false);
    }

    if (!session || !userId) {
      setMe(null);
      setIsAgeVerified(false);
      setAgeReady(true);
      setProfileReady(true);
      setReady(true);
      return;
    }
    let cancelled = false;
    setProfileReady(false);
    setAgeReady(false);
    Promise.all([
      refreshMe(),
      AsyncStorage.getItem(ageKeyFor(userId)).catch(() => null),
    ]).then(([, ageValue]) => {
      if (!cancelled) setIsAgeVerified(ageValue === "true");
    }).finally(() => {
      if (!cancelled) {
        setAgeReady(true);
        setProfileReady(true);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [session, sessionChecked, refreshMe]);

  useEffect(() => {
    if (!ready || !profileReady || !ageReady) return;
    setBootComplete(true);
  }, [ready, profileReady, ageReady]);

  const setUsername = useCallback(async (username: string) => {
    const res = await apiFetch("/me/username", { method: "POST", body: JSON.stringify({ username }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || "Could not save that username");
    await refreshMe();
  }, [refreshMe]);

  const logout = useCallback(async () => {
    await clearRevenueCatUser();
    await supabase.auth.signOut();
    setSession(null);
    setMe(null);
    setIsAgeVerified(false);
    setAgeReady(true);
    setProfileReady(true);
  }, []);

  const verifyAge = useCallback(async () => {
    const userId = session?.user?.id;
    if (!userId) return;
    setIsAgeVerified(true);
    await AsyncStorage.setItem(ageKeyFor(userId), "true");
  }, [session]);

  const deleteAccount = useCallback(async () => {
    const userId = session?.user?.id;
    const res = await apiFetch("/me", { method: "DELETE" });
    if (!res.ok) throw new Error("Could not delete this account");
    setIsAgeVerified(false);
    if (userId) await AsyncStorage.removeItem(ageKeyFor(userId));
    await AsyncStorage.removeItem(AGE_KEY);
    await logout();
  }, [logout, session]);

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

  if (!bootComplete) return <BootSkeleton />;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
