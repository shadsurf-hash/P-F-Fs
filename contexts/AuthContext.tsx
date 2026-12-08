import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface AuthContextValue {
  isLoggedIn: boolean;
  isAgeVerified: boolean;
  username: string;
  isPremium: boolean;
  isVerified: boolean;
  login: (username: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAge: () => Promise<void>;
  upgradePremium: () => void;
  setVerified: (v: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAgeVerified, setIsAgeVerified] = useState(false);
  const [username, setUsername] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [isVerified, setIsVerifiedState] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAuthState();
  }, []);

  const loadAuthState = async () => {
    try {
      const stored = await AsyncStorage.multiGet([
        "@auth_logged_in",
        "@auth_age_verified",
        "@auth_username",
        "@auth_premium",
        "@auth_verified",
      ]);
      const loggedIn = stored[0][1] === "true";
      const ageVerified = stored[1][1] === "true";
      const storedUsername = stored[2][1] || "";
      const premium = stored[3][1] === "true";
      const verified = stored[4][1] === "true";

      setIsLoggedIn(loggedIn);
      setIsAgeVerified(ageVerified);
      setUsername(storedUsername);
      setIsPremium(premium);
      setIsVerifiedState(verified);
    } catch (e) {
      console.error("Failed to load auth state:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (name: string) => {
    setIsLoggedIn(true);
    setUsername(name);
    await AsyncStorage.multiSet([
      ["@auth_logged_in", "true"],
      ["@auth_username", name],
    ]);
  };

  const logout = async () => {
    setIsLoggedIn(false);
    setIsAgeVerified(false);
    setUsername("");
    setIsPremium(false);
    setIsVerifiedState(false);
    await AsyncStorage.multiRemove([
      "@auth_logged_in",
      "@auth_age_verified",
      "@auth_username",
      "@auth_premium",
      "@auth_verified",
    ]);
  };

  const verifyAge = async () => {
    setIsAgeVerified(true);
    await AsyncStorage.setItem("@auth_age_verified", "true");
  };

  const upgradePremium = () => {
    setIsPremium(true);
    AsyncStorage.setItem("@auth_premium", "true");
  };

  const setVerified = async (v: boolean) => {
    setIsVerifiedState(v);
    await AsyncStorage.setItem("@auth_verified", v ? "true" : "false");
  };

  const value = useMemo(
    () => ({
      isLoggedIn,
      isAgeVerified,
      username,
      isPremium,
      isVerified,
      login,
      logout,
      verifyAge,
      upgradePremium,
      setVerified,
    }),
    [isLoggedIn, isAgeVerified, username, isPremium, isVerified]
  );

  if (isLoading) return null;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
