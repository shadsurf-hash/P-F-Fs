import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import Colors from "@/constants/colors";
import { FLIRT_MODE_TIMEOUT_MS } from "@/constants/brand";
import { apiFetch, apiJson } from "@/lib/api";
import { syncEntitlementsToServer } from "@/lib/entitlements";
import { getCurrentPosition } from "@/lib/location";
import { useAuth } from "@/contexts/AuthContext";
import { useFindPass } from "@/contexts/FindPassContext";
import { useSubscription } from "@/lib/revenuecat";
import NearbyMap from "@/components/NearbyMap";
import type { NearbyMapUser } from "@/components/nearby-map-types";
import { showAppAlert } from "@/components/AppAlert";

type NearbyUser = NearbyMapUser;

const RADII = [0.5, 1, 5, 10];

export default function FindScreen() {
  const insets = useSafeAreaInsets();
  const { refreshMe, isVerified } = useAuth();
  const { isSubscribed, isVerifiedPurchased } = useSubscription();
  const { hasAccess, setShowPremiumGate, setPremiumGateFeature } = useFindPass();
  const [flirtMode, setFlirtMode] = useState(false);
  const [radius, setRadius] = useState(1);
  const [users, setUsers] = useState<NearbyUser[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [me, setMe] = useState<{ latitude: number; longitude: number } | null>(null);
  const [denied, setDenied] = useState(false);
  const startedAt = useRef(0);
  const syncedRef = useRef(false);

  const openPremiumGate = useCallback(() => {
    setFlirtMode(false);
    setPremiumGateFeature("find");
    setShowPremiumGate(true);
  }, [setPremiumGateFeature, setShowPremiumGate]);

  const pushEntitlements = useCallback(async () => {
    await syncEntitlementsToServer({
      isPremium: hasAccess,
      isVerified: isVerified || isVerifiedPurchased,
    });
    await refreshMe();
  }, [hasAccess, isVerified, isVerifiedPurchased, refreshMe]);

  const turnOff = useCallback(async () => {
    setFlirtMode(false);
    await apiFetch("/locations", { method: "DELETE" }).catch(() => undefined);
  }, []);

  const loadNearby = useCallback(async (latitude: number, longitude: number) => {
    const data = await apiJson<{ users: NearbyUser[] }>(
      `/locations/nearby?lat=${latitude}&lng=${longitude}&radius=${radius}`
    );
    setUsers(data.users.filter((user) => !hidden.includes(user.userId)));
  }, [hidden, radius]);

  const publish = useCallback(async (latitude: number, longitude: number) => {
    if (!hasAccess) {
      openPremiumGate();
      return;
    }

    const postLocation = async () =>
      apiFetch("/locations", {
        method: "POST",
        body: JSON.stringify({ lat: latitude, lng: longitude }),
      });

    try {
      let post = await postLocation();
      if (!post.ok) {
        const body = await post.json().catch(() => ({}));
        const message = String(body.error || `${post.status}`);
        if (message.toLowerCase().includes("premium")) {
          // RC says Pro but server profile may be stale without secret-key sync.
          await pushEntitlements();
          post = await postLocation();
          if (!post.ok) {
            const retryBody = await post.json().catch(() => ({}));
            throw new Error(retryBody.error || `${post.status}`);
          }
        } else {
          throw new Error(message);
        }
      }
      await loadNearby(latitude, longitude);
    } catch (error: any) {
      const message = String(error?.message || "");
      if (message.toLowerCase().includes("premium")) {
        if (hasAccess || isSubscribed) {
          console.warn("Find publish still blocked after entitlement sync:", message);
          showAppAlert(
            "Premium sync needed",
            "Your purchase is active on this device, but the server could not unlock Find yet. Try again in a moment."
          );
          setFlirtMode(false);
          return;
        }
        openPremiumGate();
        return;
      }
      console.warn("Find publish failed:", message);
    }
  }, [hasAccess, isSubscribed, loadNearby, openPremiumGate, pushEntitlements]);

  useEffect(() => {
    if (!hasAccess) {
      openPremiumGate();
      return;
    }
    if (syncedRef.current) return;
    syncedRef.current = true;
    pushEntitlements().catch(() => undefined);
  }, [hasAccess, openPremiumGate, pushEntitlements]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") turnOff();
    });
    return () => sub.remove();
  }, [turnOff]);

  useEffect(() => {
    if (!flirtMode || !hasAccess) return;
    startedAt.current = Date.now();
    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    const run = async () => {
      try {
        if (Date.now() - startedAt.current > FLIRT_MODE_TIMEOUT_MS) {
          await turnOff();
          return;
        }
        const position = await getCurrentPosition();
        if (cancelled) return;
        const next = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setMe(next);
        await publish(next.latitude, next.longitude);
      } catch (error) {
        console.warn("Find flirt loop failed:", error);
      }
    };
    Location.requestForegroundPermissionsAsync().then(({ status }) => {
      if (cancelled) return;
      if (status !== "granted") {
        setDenied(true);
        setFlirtMode(false);
        return;
      }
      run();
      timer = setInterval(run, 20000);
    });
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [flirtMode, hasAccess, publish, turnOff]);

  const moderate = (user: NearbyUser) => {
    showAppAlert(user.username || "Person", undefined, [
      { text: "Hide", onPress: () => setHidden((current) => [...current, user.userId]) },
      { text: "Block", style: "destructive", onPress: () => apiFetch("/blocks", { method: "POST", body: JSON.stringify({ userId: user.userId }) }) },
      { text: "Report", style: "destructive", onPress: () => apiFetch("/reports", { method: "POST", body: JSON.stringify({ userId: user.userId, reason: "Reported from Find", context: "find" }) }) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => { turnOff(); router.back(); }}><Ionicons name="chevron-back" size={24} color="#fff" /></Pressable>
        <Text style={styles.title}>Find Nearby</Text>
        <View style={{ width: 24 }} />
      </View>
      <NearbyMap me={me} users={users} denied={denied} onModerate={moderate} />
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.radii}>
          {RADII.map((value) => (
            <Pressable key={value} onPress={() => setRadius(value)} style={[styles.radius, radius === value && styles.radiusOn]}>
              <Text style={styles.radiusText}>{value} km</Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => {
            if (!hasAccess) {
              openPremiumGate();
              return;
            }
            if (flirtMode) turnOff();
            else setFlirtMode(true);
          }}
          style={[styles.toggle, flirtMode && styles.toggleOn]}
        >
          <Text style={styles.toggleText}>{flirtMode ? "Flirt Mode on" : "Turn on Flirt Mode"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 8 },
  title: { color: "#fff", fontFamily: "Poppins_700Bold", fontSize: 18 },
  footer: { padding: 16, gap: 12 },
  radii: { flexDirection: "row", gap: 8 },
  radius: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: Colors.dark.surface },
  radiusOn: { backgroundColor: Colors.dark.magenta },
  radiusText: { color: "#fff", fontFamily: "Poppins_500Medium", fontSize: 12 },
  toggle: { backgroundColor: Colors.dark.surface, borderRadius: 14, padding: 14, alignItems: "center" },
  toggleOn: { backgroundColor: "#22d3ee" },
  toggleText: { color: "#fff", fontFamily: "Poppins_700Bold" },
});
