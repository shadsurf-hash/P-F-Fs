import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const chunk = (value: string) => value.match(/.{1,1800}/g) ?? [];

const storage = {
  getItem: async (key: string) => {
    const count = await SecureStore.getItemAsync(`${key}.count`);
    if (!count) return SecureStore.getItemAsync(key);
    const parts = await Promise.all(
      Array.from({ length: Number(count) }, (_, index) => SecureStore.getItemAsync(`${key}.${index}`)),
    );
    return parts.join("");
  },
  setItem: async (key: string, value: string) => {
    const parts = chunk(value);
    await SecureStore.setItemAsync(`${key}.count`, String(parts.length));
    await Promise.all(parts.map((part, index) => SecureStore.setItemAsync(`${key}.${index}`, part)));
  },
  removeItem: async (key: string) => {
    const count = await SecureStore.getItemAsync(`${key}.count`);
    await SecureStore.deleteItemAsync(`${key}.count`).catch(() => undefined);
    await SecureStore.deleteItemAsync(key).catch(() => undefined);
    if (!count) return;
    await Promise.all(
      Array.from({ length: Number(count) }, (_, index) => SecureStore.deleteItemAsync(`${key}.${index}`).catch(() => undefined)),
    );
  },
};

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseConfigured = Boolean(url && anonKey);

export const supabase = createClient(url || "https://placeholder.supabase.co", anonKey || "public-anon-key", {
  auth: {
    storage: Platform.OS === "web" ? undefined : storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
