import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Alert,
  Linking,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  withSequence,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { useFindPass } from "@/contexts/FindPassContext";
import { useSubscription } from "@/lib/revenuecat";
import { getApiUrl } from "@/lib/query-client";

const isNative = Platform.OS !== "web";
const s = (web: number, native: number) => (isNative ? native : web);
const POLL_INTERVAL = 5000;
const SEARCH_RADIUS_KM = 1;

interface NearbyUser {
  username: string;
  distance: number;
  isVerified?: boolean;
}

interface NearbyParty {
  code: string;
  hostName: string;
  partyName?: string;
  participantCount: number;
  distance: number;
}

export default function FindScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { username, isVerified } = useAuth();
  const { isSubscribed, isVerifiedPurchased } = useSubscription();
  const userIsVerified = isVerified || isVerifiedPurchased;
  const { hasAccess } = useFindPass();

  const [isSharing, setIsSharing] = useState(false);
  const [nearbyCount, setNearbyCount] = useState(0);
  const [nearbyUsers, setNearbyUsers] = useState<NearbyUser[]>([]);
  const [nearbyParties, setNearbyParties] = useState<NearbyParty[]>([]);
  const [dismissedParties, setDismissedParties] = useState<Set<string>>(new Set());
  const [locationStatus, setLocationStatus] = useState<"idle" | "requesting" | "active" | "denied">("idle");
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(null);

  const locationSubRef = useRef<Location.LocationSubscription | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const coordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const isStartingRef = useRef(false);

  const pulseScale = useSharedValue(1);
  const headerOpacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
  const ringScale1 = useSharedValue(0.3);
  const ringScale2 = useSharedValue(0.3);
  const ringScale3 = useSharedValue(0.3);
  const ringOpacity1 = useSharedValue(0);
  const ringOpacity2 = useSharedValue(0);
  const ringOpacity3 = useSharedValue(0);

  useEffect(() => {
    if (!hasAccess) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
      }
      return;
    }

    if (isNative) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    headerOpacity.value = withTiming(1, { duration: 400 });
    contentOpacity.value = withDelay(200, withTiming(1, { duration: 400 }));

    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 1500 }),
        withTiming(1, { duration: 1500 })
      ),
      -1,
      true
    );

    autoFetchNearbyParties();

    return () => {
      stopSharing();
    };
  }, [hasAccess]);

  useEffect(() => {
    if (isSharing) {
      ringScale1.value = withRepeat(
        withSequence(withTiming(1.8, { duration: 2500 }), withTiming(0.3, { duration: 0 })),
        -1
      );
      ringOpacity1.value = withRepeat(
        withSequence(withTiming(0.6, { duration: 200 }), withTiming(0, { duration: 2300 })),
        -1
      );
      ringScale2.value = withDelay(800, withRepeat(
        withSequence(withTiming(1.8, { duration: 2500 }), withTiming(0.3, { duration: 0 })),
        -1
      ));
      ringOpacity2.value = withDelay(800, withRepeat(
        withSequence(withTiming(0.6, { duration: 200 }), withTiming(0, { duration: 2300 })),
        -1
      ));
      ringScale3.value = withDelay(1600, withRepeat(
        withSequence(withTiming(1.8, { duration: 2500 }), withTiming(0.3, { duration: 0 })),
        -1
      ));
      ringOpacity3.value = withDelay(1600, withRepeat(
        withSequence(withTiming(0.6, { duration: 200 }), withTiming(0, { duration: 2300 })),
        -1
      ));
    } else {
      ringScale1.value = 0.3;
      ringScale2.value = 0.3;
      ringScale3.value = 0.3;
      ringOpacity1.value = 0;
      ringOpacity2.value = 0;
      ringOpacity3.value = 0;
    }
  }, [isSharing]);

  const sendLocation = useCallback(async (lat: number, lng: number) => {
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/location", baseUrl);
      await globalThis.fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: username, username, lat, lng, isVerified: userIsVerified }),
      });
    } catch (e) {
      console.warn("Failed to send location:", e);
    }
  }, [username]);

  const fetchNearby = useCallback(async (lat: number, lng: number) => {
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/location/nearby", baseUrl);
      url.searchParams.set("lat", lat.toString());
      url.searchParams.set("lng", lng.toString());
      url.searchParams.set("radius", SEARCH_RADIUS_KM.toString());
      url.searchParams.set("excludeUserId", username);

      const res = await globalThis.fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setNearbyCount(data.count || 0);
        setNearbyUsers(data.users || []);
      }
    } catch (e) {
      console.warn("Failed to fetch nearby:", e);
    }
  }, [username]);

  const fetchNearbyParties = useCallback(async (lat: number, lng: number) => {
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/party/nearby", baseUrl);
      url.searchParams.set("lat", lat.toString());
      url.searchParams.set("lng", lng.toString());
      url.searchParams.set("radius", "5");
      const res = await globalThis.fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        const parties: NearbyParty[] = (data.parties || []).map((p: any) => ({
          code: p.code,
          hostName: p.hostName,
          partyName: p.partyName,
          participantCount: p.participantCount || 0,
          distance: p.distance || 0,
        }));
        setNearbyParties(parties);
        if (parties.length > 0 && isNative) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    } catch {}
  }, []);

  const handleJoinParty = async (code: string) => {
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/party/join", baseUrl);
      const userId = username || `guest_${Date.now()}`;
      const displayName = username || "Guest";
      const res = await globalThis.fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, userId, username: displayName, isVerified: userIsVerified }),
      });
      if (res.ok) {
        stopSharing();
        router.push("/party");
      } else {
        Alert.alert("Couldn't Join", "This party may have ended.");
      }
    } catch {
      Alert.alert("Error", "Failed to join party. Try again.");
    }
  };

  const autoFetchNearbyParties = useCallback(async () => {
    try {
      if (Platform.OS === "web") {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 });
        });
        await fetchNearbyParties(position.coords.latitude, position.coords.longitude);
        return;
      }
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== "granted") {
        const req = await Location.requestForegroundPermissionsAsync();
        if (req.status !== "granted") return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      coordsRef.current = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      setCurrentCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      await fetchNearbyParties(loc.coords.latitude, loc.coords.longitude);
    } catch (e) {
      console.warn("Auto-fetch nearby parties failed:", e);
    }
  }, []);

  const updateCoords = (lat: number, lng: number) => {
    coordsRef.current = { lat, lng };
    setCurrentCoords({ lat, lng });
  };

  const startSharing = async () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;
    setLocationStatus("requesting");

    try {
      if (Platform.OS === "web") {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
          });
        });
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        updateCoords(lat, lng);
        setLocationStatus("active");
        setIsSharing(true);
        await sendLocation(lat, lng);
        await fetchNearby(lat, lng);

        await fetchNearbyParties(lat, lng);
        pollRef.current = setInterval(async () => {
          const c = coordsRef.current;
          if (c) {
            await sendLocation(c.lat, c.lng);
            await fetchNearby(c.lat, c.lng);
            await fetchNearbyParties(c.lat, c.lng);
          }
        }, POLL_INTERVAL);
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationStatus("denied");
        Alert.alert(
          "Location Permission Required",
          "PurpleFlirt needs your location to find people nearby. Please enable location access in Settings.",
        );
        return;
      }

      if (isNative) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      setLocationStatus("active");
      setIsSharing(true);

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      updateCoords(loc.coords.latitude, loc.coords.longitude);
      await sendLocation(loc.coords.latitude, loc.coords.longitude);
      await fetchNearby(loc.coords.latitude, loc.coords.longitude);
      await fetchNearbyParties(loc.coords.latitude, loc.coords.longitude);

      locationSubRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 10000,
          distanceInterval: 20,
        },
        async (newLoc) => {
          updateCoords(newLoc.coords.latitude, newLoc.coords.longitude);
          await sendLocation(newLoc.coords.latitude, newLoc.coords.longitude);
        }
      );

      pollRef.current = setInterval(async () => {
        const c = coordsRef.current;
        if (c) {
          await fetchNearby(c.lat, c.lng);
          await fetchNearbyParties(c.lat, c.lng);
        }
      }, POLL_INTERVAL);
    } catch {
      setLocationStatus("denied");
      Alert.alert("Location Access", "Please enable location access to use Find Nearby.");
    } finally {
      isStartingRef.current = false;
    }
  };

  const stopSharing = async () => {
    if (locationSubRef.current) {
      locationSubRef.current.remove();
      locationSubRef.current = null;
    }
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/location", baseUrl);
      await globalThis.fetch(url.toString(), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: username }),
      });
    } catch {}
    coordsRef.current = null;
    setIsSharing(false);
    setLocationStatus("idle");
    setNearbyCount(0);
    setNearbyUsers([]);
    setCurrentCoords(null);
  };

  const handleToggle = () => {
    if (isSharing) {
      stopSharing();
    } else {
      startSharing();
    }
  };

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale1.value }],
    opacity: ringOpacity1.value,
  }));
  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale2.value }],
    opacity: ringOpacity2.value,
  }));
  const ring3Style = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale3.value }],
    opacity: ringOpacity3.value,
  }));

  const handleReturn = () => {
    stopSharing();
    if (isNative) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const visibleParties = nearbyParties.filter(p => !dismissedParties.has(p.code));

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <Animated.View style={[styles.headerArea, headerStyle]}>
        <View style={styles.nearbyRow}>
          <Ionicons name="people-outline" size={s(24, 20)} color="#22d3ee" />
          <Text style={styles.nearbyCount}>{nearbyCount}</Text>
          <Text style={styles.nearbyLabel}>PLAYERS NEARBY</Text>
        </View>

        {isSharing && currentCoords && (
          <View style={styles.statusRow}>
            <View style={styles.liveDot} />
            <Text style={styles.statusText}>Location sharing active</Text>
          </View>
        )}
      </Animated.View>

      {visibleParties.length > 0 && (
        <View style={styles.partyBannerWrap}>
          <Text style={styles.partyBannerHeader}>Events Near You</Text>
          <ScrollView style={styles.partyBannerScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {visibleParties.map((party) => (
              <View key={party.code} style={styles.partyBanner}>
                <Pressable
                  style={styles.partyBannerDismiss}
                  onPress={() => setDismissedParties(prev => new Set([...prev, party.code]))}
                >
                  <Ionicons name="close" size={14} color={Colors.dark.textMuted} />
                </Pressable>
                <View style={styles.partyBannerIcon}>
                  <Ionicons name="flame" size={20} color="#ff8c00" />
                </View>
                <Text style={styles.partyBannerTitle} numberOfLines={1}>
                  {party.partyName || "Nearby Party"}
                </Text>
                <Text style={styles.partyBannerSub}>
                  {party.participantCount} {party.participantCount === 1 ? "person" : "people"} • {Math.round(party.distance * 1000)}m away
                </Text>
                <Pressable
                  style={({ pressed }) => [styles.partyBannerJoin, { opacity: pressed ? 0.8 : 1 }]}
                  onPress={() => handleJoinParty(party.code)}
                >
                  <Ionicons name="enter-outline" size={14} color="#fff" />
                  <Text style={styles.partyBannerJoinText}>Join Event</Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.centerArea}>
        <View style={styles.radarContainer}>
          <Animated.View style={[styles.radarRing, ring1Style]} />
          <Animated.View style={[styles.radarRing, ring2Style]} />
          <Animated.View style={[styles.radarRing, ring3Style]} />

          <Animated.View style={[styles.flirtModeContainer, pulseStyle]}>
            <Pressable
              style={[styles.flirtModeButton, isSharing && styles.flirtModeButtonActive]}
              onPress={handleToggle}
            >
              <Ionicons
                name={isSharing ? "location" : "location-outline"}
                size={s(20, 16)}
                color={isSharing ? "#22d3ee" : "#a855f7"}
              />
              <Text style={[styles.flirtModeText, isSharing && styles.flirtModeTextActive]}>
                {isSharing ? "SCANNING..." : "FIND PEOPLE"}
              </Text>
            </Pressable>
          </Animated.View>
        </View>


        {nearbyUsers.length > 0 && (
          <View style={styles.nearbyList}>
            {nearbyUsers.slice(0, 5).map((u, i) => (
              <View key={u.username + i} style={styles.nearbyItem}>
                <Ionicons name="heart" size={12} color="#a855f7" />
                <Text style={styles.nearbyItemText}>
                  {u.distance < 100 ? "Very close" : u.distance < 500 ? "Nearby" : "In the area"}
                </Text>
                {u.isVerified && (
                  <Ionicons name="checkmark-circle" size={14} color="#1d9bf0" />
                )}
                <Text style={styles.nearbyItemDist}>{u.distance}m</Text>
              </View>
            ))}
          </View>
        )}

        {isSharing && nearbyCount === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="search" size={20} color={Colors.dark.textMuted} />
            <Text style={styles.emptyText}>Searching for people nearby...</Text>
            <Text style={styles.emptySubtext}>Keep the app open to be discoverable</Text>
          </View>
        )}

        {locationStatus === "denied" && (
          <View style={styles.emptyState}>
            <Ionicons name="location-outline" size={20} color="#ef4444" />
            <Text style={[styles.emptyText, { color: "#ef4444" }]}>Location access denied</Text>
            <Text style={styles.emptySubtext}>Enable location in your device settings</Text>
          </View>
        )}
      </View>

      <Animated.View style={[styles.bottomArea, contentStyle, { paddingBottom: bottomPad + 40 }]}>
        <Pressable
          onPress={() => {
            Alert.alert(
              "Emergency Call",
              "This will call 000 Emergency Services. Continue?",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Call 000",
                  style: "destructive",
                  onPress: () => {
                    Linking.openURL("tel:000").catch(() => {
                      Alert.alert("Unable to Call", "Phone calls are not supported on this device.");
                    });
                  },
                },
              ]
            );
          }}
          style={({ pressed }) => [styles.sosButton, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Ionicons name="shield" size={14} color="#fff" />
          <Text style={styles.sosButtonText}>000</Text>
        </Pressable>
        <Pressable onPress={handleReturn} style={({ pressed }) => [styles.returnButton, { opacity: pressed ? 0.7 : 1 }]}>
          <Text style={styles.returnText}>Return to P</Text>
          <Text style={styles.returnHeart}>💜</Text>
          <Text style={styles.returnText}>F </Text>
          <Text style={styles.returnTraffic}>🚦</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  headerArea: {
    alignItems: "center",
    paddingTop: 24,
    paddingHorizontal: 20,
    gap: 8,
  },
  nearbyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  nearbyCount: {
    fontSize: 22,
    fontFamily: "Poppins_800ExtraBold",
    color: "#22d3ee",
  },
  nearbyLabel: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: "#22d3ee",
    letterSpacing: 1,
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "rgba(34, 211, 238, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
  },
  timerText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: "#22d3ee",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22c55e",
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Poppins_500Medium",
    color: "#22c55e",
  },
  centerArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  radarContainer: {
    width: 260,
    height: 260,
    alignItems: "center",
    justifyContent: "center",
  },
  radarRing: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 2,
    borderColor: "#22d3ee",
  },
  flirtModeContainer: {
    width: "100%",
    maxWidth: 240,
  },
  flirtModeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "rgba(217, 70, 239, 0.5)",
    backgroundColor: "rgba(217, 70, 239, 0.08)",
  },
  flirtModeButtonActive: {
    borderColor: "rgba(34, 211, 238, 0.5)",
    backgroundColor: "rgba(34, 211, 238, 0.08)",
  },
  flirtModeText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#a855f7",
    letterSpacing: 2,
  },
  flirtModeTextActive: {
    color: "#22d3ee",
  },
  nearbyList: {
    width: "100%",
    maxWidth: 300,
    marginTop: 20,
    gap: 8,
  },
  nearbyItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "rgba(217, 70, 239, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(217, 70, 239, 0.2)",
  },
  nearbyItemText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  nearbyItemDist: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textMuted,
  },
  emptyState: {
    alignItems: "center",
    marginTop: 20,
    gap: 6,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  emptySubtext: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
  },
  bottomArea: {
    alignItems: "center",
    paddingBottom: 48,
    marginTop: 24,
  },
  sosButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#b91c1c",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 12,
  },
  sosButtonText: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  returnButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  returnText: {
    fontSize: 18,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
  },
  returnHeart: {
    fontSize: 18,
  },
  returnTraffic: {
    fontSize: 18,
  },
  partyBannerWrap: {
    width: "100%",
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 4,
    maxHeight: 260,
  },
  partyBannerScroll: {
    marginTop: 10,
    gap: 10,
  },
  partyBannerHeader: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: "#ff8c00",
    letterSpacing: 0.5,
  },
  partyBanner: {
    backgroundColor: "rgba(255, 140, 0, 0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 140, 0, 0.5)",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    gap: 4,
    marginBottom: 10,
  },
  partyBannerDismiss: {
    position: "absolute",
    top: 8,
    right: 8,
    padding: 4,
  },
  partyBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 140, 0, 0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  partyBannerTitle: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#ff8c00",
  },
  partyBannerSub: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
  },
  partyBannerJoin: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ff8c00",
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginTop: 6,
  },
  partyBannerJoinText: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
});
