import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  TextInput,
  Modal,
  Alert,
  ScrollView,
  Share,
  Keyboard,
  KeyboardAvoidingView,
  Dimensions,
  Linking,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  interpolate,
  Easing,
} from "react-native-reanimated";
import * as Location from "expo-location";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { useSubscription } from "@/lib/revenuecat";

const lampBodyImage = require("@/assets/images/lava-lamp-body.png");
const SCREEN_W = Dimensions.get("window").width;
const SCREEN_H = Dimensions.get("window").height;

const isNative = Platform.OS !== "web";

const PARTY_COLORS = ["#22c55e", "#eab308", "#ef4444", "#a855f7", "#ff8c00", "#d946ef", "#22d3ee"];
const PARTY_INTERVAL = 400;
const POLL_INTERVAL = 4000;

const SIGNAL_TYPES: { type: string; label: string; color: string; icon: string }[] = [
  { type: "go", label: "Go", color: "#84cc16", icon: "flash" },
  { type: "maybe", label: "Mayb", color: "#facc15", icon: "help-circle" },
  { type: "stop", label: "Stop", color: "#ef4444", icon: "hand-left" },
  { type: "flirt", label: "Flirt", color: "#a855f7", icon: "heart" },
  { type: "lava", label: "Lava", color: "#ff6b35", icon: "flame" },
  { type: "wink", label: "Wink", color: "#f472b6", icon: "eye" },
];

interface PartyData {
  code: string;
  hostId: string;
  hostName: string;
  isActive: boolean;
}

interface PartySignal {
  id: string;
  userId: string;
  username: string;
  signalType: string;
  timestamp: number;
}

interface ParticipantLoc {
  userId: string;
  username: string;
  lat?: number;
  lng?: number;
  lastSignalType?: string;
  isVerified?: boolean;
}

const LAMP_COLORS = ["#ff6b35", "#22d3ee", "#84cc16", "#d946ef", "#facc15", "#f472b6", "#ef4444", "#a855f7"];

function MiniLamp({ color, size }: { color: string; size: number }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", width: size, height: size }}>
      <View style={{
        position: "absolute",
        width: size + 16,
        height: size + 16,
        borderRadius: (size + 16) / 2,
        backgroundColor: color + "30",
      }} />
      <Image
        source={lampBodyImage}
        style={{ width: size * 0.65, height: size }}
        contentFit="contain"
        cachePolicy="memory-disk"
      />
    </View>
  );
}

function PartyLamp() {
  const LAMP_H = 160;
  const LAMP_W = LAMP_H * 0.5;
  const glowPulse = useSharedValue(0);

  useEffect(() => {
    glowPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 2000, easing: Easing.in(Easing.quad) })
      ),
      -1
    );
  }, []);

  const outerGlowStyle = useAnimatedStyle(() => {
    const opacity = interpolate(glowPulse.value, [0, 1], [0.15, 0.6]);
    const scale = interpolate(glowPulse.value, [0, 1], [0.9, 1.15]);
    return { opacity, transform: [{ scale }] };
  });

  const lampPulseStyle = useAnimatedStyle(() => {
    const opacity = interpolate(glowPulse.value, [0, 1], [0.85, 1]);
    return { opacity };
  });

  return (
    <View style={{ alignItems: "center", justifyContent: "center", width: LAMP_W + 60, height: LAMP_H + 30 }}>
      <Animated.View style={[{
        position: "absolute",
        width: LAMP_W + 80,
        height: LAMP_H + 60,
        borderRadius: (LAMP_W + 80) / 2,
        backgroundColor: "rgba(255, 140, 0, 0.25)",
      }, outerGlowStyle]} />
      <Animated.View style={[{ width: LAMP_W, height: LAMP_H }, lampPulseStyle]}>
        <Image
          source={lampBodyImage}
          style={{ width: LAMP_W, height: LAMP_H }}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      </Animated.View>
    </View>
  );
}

export default function PartyScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { username, isVerified } = useAuth();
  const { isVerifiedPurchased } = useSubscription();
  const userIsVerified = isVerified || isVerifiedPurchased;

  const [mode, setMode] = useState<"entry" | "party">("entry");
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [codeValue, setCodeValue] = useState("");
  const [partyCode, setPartyCode] = useState("");
  const [partyColor, setPartyColor] = useState<string>(PARTY_COLORS[0]);
  const [participantCount, setParticipantCount] = useState(0);
  const [recentSignals, setRecentSignals] = useState<PartySignal[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [participants, setParticipants] = useState<ParticipantLoc[]>([]);
  const [myLat, setMyLat] = useState<number | null>(null);
  const [myLng, setMyLng] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [eventName, setEventName] = useState("");
  const [partyName, setPartyName] = useState("");
  const [nearbyParties, setNearbyParties] = useState<any[]>([]);
  const [signalFlashes, setSignalFlashes] = useState<Record<string, string>>({});

  const partyIndexRef = useRef(0);
  const partyTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const locationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSignalTimeRef = useRef(0);
  const partyCodeRef = useRef("");

  useEffect(() => {
    if (mode === "entry") {
      fetchMyLocation();
    }
  }, [mode]);

  const fetchMyLocation = useCallback(async () => {
    try {
      if (Platform.OS === "web") {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setMyLat(pos.coords.latitude);
              setMyLng(pos.coords.longitude);
              fetchNearbyParties(pos.coords.latitude, pos.coords.longitude);
            },
            () => {}
          );
        }
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({});
      setMyLat(loc.coords.latitude);
      setMyLng(loc.coords.longitude);
      fetchNearbyParties(loc.coords.latitude, loc.coords.longitude);
    } catch {}
  }, []);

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
        setNearbyParties(data.parties || []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (mode === "party") {
      partyIndexRef.current = 0;
      setPartyColor(PARTY_COLORS[0]);
      if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      partyTimerRef.current = setInterval(() => {
        partyIndexRef.current = (partyIndexRef.current + 1) % PARTY_COLORS.length;
        setPartyColor(PARTY_COLORS[partyIndexRef.current]);
        if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, PARTY_INTERVAL);

      lastSignalTimeRef.current = Date.now() - 30000;
      pollTimerRef.current = setInterval(() => {
        pollPartyData();
      }, POLL_INTERVAL);

      pollPartyData();
      startLocationTracking();
    }
    return () => {
      if (partyTimerRef.current) {
        clearInterval(partyTimerRef.current);
        partyTimerRef.current = null;
      }
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      if (locationTimerRef.current) {
        clearInterval(locationTimerRef.current);
        locationTimerRef.current = null;
      }
    };
  }, [mode]);

  const sendLocationToServer = useCallback(async (lat: number, lng: number) => {
    const code = partyCodeRef.current;
    if (!code) return;
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/party/${code}/location`, baseUrl);
      const userId = username || "guest";
      await globalThis.fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, lat, lng }),
      });
    } catch (e) {
      console.warn("Failed to send location:", e);
    }
  }, [username]);

  const startLocationTracking = useCallback(async () => {
    try {
      if (Platform.OS === "web") {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setMyLat(pos.coords.latitude);
              setMyLng(pos.coords.longitude);
              sendLocationToServer(pos.coords.latitude, pos.coords.longitude);
            },
            () => {}
          );
          locationTimerRef.current = setInterval(() => {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                setMyLat(pos.coords.latitude);
                setMyLng(pos.coords.longitude);
                sendLocationToServer(pos.coords.latitude, pos.coords.longitude);
              },
              () => {}
            );
          }, 5000);
        }
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({});
      setMyLat(loc.coords.latitude);
      setMyLng(loc.coords.longitude);
      sendLocationToServer(loc.coords.latitude, loc.coords.longitude);
      locationTimerRef.current = setInterval(async () => {
        try {
          const pos = await Location.getCurrentPositionAsync({});
          setMyLat(pos.coords.latitude);
          setMyLng(pos.coords.longitude);
          sendLocationToServer(pos.coords.latitude, pos.coords.longitude);
        } catch {}
      }, 5000);
    } catch (e) {
      console.warn("Location tracking failed:", e);
    }
  }, [sendLocationToServer]);

  const pollPartyData = useCallback(async () => {
    const code = partyCodeRef.current;
    if (!code) return;
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/party/${code}`, baseUrl);
      url.searchParams.set("since", lastSignalTimeRef.current.toString());

      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        setParticipantCount(data.participantCount || 0);
        if (data.participants) {
          setParticipants(data.participants.map((p: any) => ({
            userId: p.userId,
            username: p.username,
            lat: p.lat,
            lng: p.lng,
            isVerified: p.isVerified,
          })));
        }
        if (data.signals && data.signals.length > 0) {
          setRecentSignals((prev) => {
            const existingIds = new Set(prev.map((s: PartySignal) => s.id));
            const newSignals = data.signals.filter((s: PartySignal) => !existingIds.has(s.id));
            if (newSignals.length > 0) {
              const flashes: Record<string, string> = {};
              newSignals.forEach((s: PartySignal) => {
                const found = SIGNAL_TYPES.find(st => st.type === s.signalType);
                if (found) flashes[s.userId] = found.color;
              });
              setSignalFlashes(prev => ({ ...prev, ...flashes }));
              setTimeout(() => {
                setSignalFlashes(prev => {
                  const next = { ...prev };
                  Object.keys(flashes).forEach(k => { if (next[k] === flashes[k]) delete next[k]; });
                  return next;
                });
              }, 2000);
              if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            const combined = [...prev, ...newSignals];
            return combined.slice(-20);
          });
          const latestTs = Math.max(...data.signals.map((s: PartySignal) => s.timestamp));
          if (latestTs > lastSignalTimeRef.current) {
            lastSignalTimeRef.current = latestTs;
          }
        }
        if (data.party && !data.party.isActive) {
          Alert.alert("Party Ended", "The host has ended this party.");
          cleanupAndLeave();
        }
      }
    } catch (e) {
      console.warn("Failed to poll party:", e);
    }
  }, []);

  const handleCreateParty = async () => {
    const name = eventName.trim();
    if (!name) {
      Alert.alert("Name Required", "Please enter a name for your event or party.");
      return;
    }
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    try {
      const hostName = username || "Guest";
      const hostId = username || `guest_${Date.now()}`;
      const baseUrl = getApiUrl();
      const url = new URL("/api/party", baseUrl);
      const body: any = { hostId, hostName, partyName: name, isVerified: userIsVerified };
      if (myLat != null && myLng != null) {
        body.lat = myLat;
        body.lng = myLng;
      }
      const res = await globalThis.fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      partyCodeRef.current = data.code;
      setPartyCode(data.code);
      setPartyName(data.partyName || name);
      setShowCreateModal(false);
      setEventName("");
      setMode("party");
    } catch (e: any) {
      const errMsg = e?.message || String(e);
      console.error("Create party error:", errMsg);
      Alert.alert("Party Error", errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinWithCode = async (code: string) => {
    const upperCode = code.trim().toUpperCase();
    if (upperCode.length < 4) {
      setJoinError("Code must be at least 4 characters");
      return;
    }
    setIsLoading(true);
    setJoinError("");
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/party/join", baseUrl);
      const userId = username || `guest_${Date.now()}`;
      const displayName = username || "Guest";
      const res = await globalThis.fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: upperCode, userId, username: displayName, isVerified: userIsVerified }),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      partyCodeRef.current = data.party.code;
      setPartyCode(data.party.code);
      setPartyName(data.party.partyName || "");
      setParticipantCount(data.participantCount || 0);
      setShowCodeInput(false);
      setCodeValue("");
      setMode("party");
    } catch (e: any) {
      setJoinError("Party not found or has ended");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendSignal = async (signalType: string) => {
    const code = partyCodeRef.current;
    if (!code) return;
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/party/${code}/signal`, baseUrl);
      const userId = username || "guest";
      const displayName = username || "Guest";
      await globalThis.fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, username: displayName, signalType }),
      });
    } catch (e) {
      console.warn("Failed to send signal:", e);
    }
  };

  const cleanupAndLeave = async () => {
    if (partyTimerRef.current) {
      clearInterval(partyTimerRef.current);
      partyTimerRef.current = null;
    }
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    const code = partyCodeRef.current;
    if (code) {
      try {
        const baseUrl = getApiUrl();
        const url = new URL(`/api/party/${code}/leave`, baseUrl);
        await globalThis.fetch(url.toString(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: username || "guest" }),
        });
      } catch {}
    }
    partyCodeRef.current = "";
    setMode("entry");
    setPartyCode("");
    setParticipantCount(0);
    setRecentSignals([]);
  };

  const handleLeaveParty = () => {
    if (isNative) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    cleanupAndLeave();
  };

  const handleJoinNearby = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/find");
  };

  const getSignalColor = (type: string): string => {
    const found = SIGNAL_TYPES.find(s => s.type === type);
    return found ? found.color : "#a855f7";
  };

  const getSignalLabel = (type: string): string => {
    const found = SIGNAL_TYPES.find(s => s.type === type);
    return found ? found.label : type;
  };

  if (mode === "party") {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={[styles.partyOverlay, { backgroundColor: Colors.dark.background }]} />

        <View style={[styles.partyHeader, { paddingTop: topPad + 8 }]}>
          <Pressable
            onPress={() => {
              const msg = partyName
                ? `Join "${partyName}" on PurpleFlirt! Code: ${partyCode}`
                : `Join my PurpleFlirt Lava Party! Code: ${partyCode}`;
              Share.share({ message: msg });
            }}
            style={({ pressed }) => [styles.partyCodeBadge, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="flame" size={14} color="#ff8c00" />
            <Text style={styles.partyCodeText}>{partyCode}</Text>
            <Ionicons name="share-outline" size={14} color="#fff" />
          </Pressable>
          <View style={styles.participantBadge}>
            <Ionicons name="people" size={14} color="#22d3ee" />
            <Text style={styles.participantText}>{participantCount}</Text>
          </View>
        </View>

        {partyName ? (
          <Text style={styles.partyEventName}>{partyName}</Text>
        ) : null}

        <View style={styles.proximityMap}>
          <View style={styles.gridOverlay}>
            {[0.25, 0.5, 0.75].map((frac) => (
              <View key={`h${frac}`} style={[styles.gridLine, { top: `${frac * 100}%` as any, left: 0, right: 0, height: 1 }]} />
            ))}
            {[0.25, 0.5, 0.75].map((frac) => (
              <View key={`v${frac}`} style={[styles.gridLine, { left: `${frac * 100}%` as any, top: 0, bottom: 0, width: 1 }]} />
            ))}
          </View>

          {participants.map((p, idx) => {
            const lampColor = LAMP_COLORS[idx % LAMP_COLORS.length];
            const myUserId = username || "guest";
            const isMe = p.userId === myUserId;

            let posX = 0.5;
            let posY = 0.5;

            if (p.lat != null && p.lng != null && myLat != null && myLng != null) {
              const dlat = (p.lat - myLat) * 111000;
              const dlng = (p.lng - myLng) * 111000 * Math.cos(myLat * Math.PI / 180);
              const maxRange = 200;
              posX = 0.5 + Math.max(-0.45, Math.min(0.45, dlng / maxRange * 0.45));
              posY = 0.5 - Math.max(-0.45, Math.min(0.45, dlat / maxRange * 0.45));
            } else {
              const angle = (idx / Math.max(participants.length, 1)) * Math.PI * 2;
              const radius = participants.length <= 1 ? 0 : 0.25;
              posX = 0.5 + Math.cos(angle) * radius;
              posY = 0.5 + Math.sin(angle) * radius;
            }

            const flashColor = signalFlashes[p.userId];

            return (
              <View key={p.userId} style={[styles.lampPin, { left: `${posX * 100}%` as any, top: `${posY * 100}%` as any }]}>
                {flashColor && (
                  <View style={[styles.signalGlow, { backgroundColor: flashColor }]} />
                )}
                <MiniLamp color={lampColor} size={50} />
                <View style={[styles.lampNameBadge, { borderColor: flashColor || lampColor }]}>
                  <Text style={styles.lampNameText} numberOfLines={1}>
                    {isMe ? `${p.username} (You)` : p.username}
                  </Text>
                  {p.isVerified && (
                    <Ionicons name="checkmark-circle" size={12} color="#1d9bf0" style={{ marginLeft: 2 }} />
                  )}
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.memberBar}>
          <Text style={styles.memberBarTitle}>{participantCount} lamp{participantCount !== 1 ? "s" : ""} in your party</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
            {participants.map((p, idx) => {
              const lampColor = LAMP_COLORS[idx % LAMP_COLORS.length];
              return (
                <View key={p.userId} style={[styles.memberChip, { borderColor: lampColor }]}>
                  <View style={[styles.memberDot, { backgroundColor: lampColor }]} />
                  <Text style={styles.memberChipText} numberOfLines={1}>{p.username}</Text>
                  {p.isVerified && (
                    <Ionicons name="checkmark-circle" size={11} color="#1d9bf0" style={{ marginLeft: 3 }} />
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>

        {recentSignals.length > 0 && (
          <View style={styles.signalFeed}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {recentSignals.slice(-8).map((sig) => (
                <View
                  key={sig.id}
                  style={[styles.signalBubble, { backgroundColor: getSignalColor(sig.signalType) + "40" }]}
                >
                  <Text style={[styles.signalBubbleText, { color: getSignalColor(sig.signalType) }]}>
                    {sig.username}: {getSignalLabel(sig.signalType)}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={[styles.partyBottom, { paddingBottom: bottomPad + 12 }]}>
          <View style={styles.partySignalGrid}>
            <View style={styles.partySignalRow}>
              {SIGNAL_TYPES.slice(0, 4).map((s) => (
                <Pressable
                  key={s.type}
                  style={({ pressed }) => [styles.partySignalDot, { backgroundColor: s.color, opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.9 : 1 }] }]}
                  onPress={() => handleSendSignal(s.type)}
                >
                  <Ionicons name={s.icon as any} size={18} color="rgba(255,255,255,0.95)" />
                  <Text style={styles.partySignalLabel}>{s.label}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.partySignalRow}>
              {SIGNAL_TYPES.slice(4).map((s) => (
                <Pressable
                  key={s.type}
                  style={({ pressed }) => [styles.partySignalDot, { backgroundColor: s.color, opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.9 : 1 }] }]}
                  onPress={() => handleSendSignal(s.type)}
                >
                  <Ionicons name={s.icon as any} size={18} color="rgba(255,255,255,0.95)" />
                  <Text style={styles.partySignalLabel}>{s.label}</Text>
                </Pressable>
              ))}
              <Pressable
                style={({ pressed }) => [styles.partySignalDot, { backgroundColor: "#b91c1c", opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.9 : 1 }] }]}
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
              >
                <Ionicons name="shield" size={18} color="rgba(255,255,255,0.95)" />
                <Text style={styles.partySignalLabel}>000</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.partySignalDot, { backgroundColor: "rgba(239,68,68,0.8)", opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.9 : 1 }] }]}
                onPress={handleLeaveParty}
              >
                <Ionicons name="exit-outline" size={18} color="rgba(255,255,255,0.95)" />
                <Text style={styles.partySignalLabel}>Leave</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace("/(tabs)"); }}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>LAVA Party Mode</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.entryContent} contentContainerStyle={styles.entryContentInner}>
        <View style={styles.heroWrap}>
          <PartyLamp />
          <Text style={styles.heroTitle}>Party Mode</Text>
          <Text style={styles.heroSubtitle}>A shared visual experience</Text>
          <Text style={styles.heroDesc}>
            No messages. No pressure.{"\n"}Just signals.
          </Text>
        </View>

        <View style={styles.entryButtons}>
          <Pressable
            onPress={handleJoinNearby}
            style={({ pressed }) => [styles.entryBtn, styles.entryBtnJoin, { opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={[styles.entryBtnIcon, { backgroundColor: "rgba(34, 197, 94, 0.2)" }]}>
              <Ionicons name="location" size={20} color="#22c55e" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.entryBtnTitle}>Find Nearby Players</Text>
              <Text style={styles.entryBtnDesc}>Find active players around you</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.dark.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => { setShowCodeInput(true); setJoinError(""); }}
            style={({ pressed }) => [styles.entryBtn, styles.entryBtnCode, { opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={[styles.entryBtnIcon, { backgroundColor: "rgba(250, 204, 21, 0.2)" }]}>
              <Ionicons name="key" size={20} color="#facc15" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.entryBtnTitle}>Enter Lava Party Code</Text>
              <Text style={styles.entryBtnDesc}>Join with a code sent to those in proximity, by Lava Party/Event Creator</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.dark.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => { setShowCreateModal(true); setEventName(""); }}
            style={({ pressed }) => [styles.entryBtn, styles.entryBtnCreate, { opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={[styles.entryBtnIcon, { backgroundColor: "rgba(168, 85, 247, 0.2)" }]}>
              <Ionicons name="sparkles" size={20} color="#a855f7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.entryBtnTitle}>Create Lava Event</Text>
              <Text style={styles.entryBtnDesc}>Send a join code to all nearby players</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.dark.textMuted} />
          </Pressable>
        </View>

        {nearbyParties.length > 0 && (
          <View style={styles.nearbySection}>
            <Text style={styles.nearbyTitle}>Nearby Parties</Text>
            {nearbyParties.map((np) => (
              <Pressable
                key={np.code}
                onPress={() => handleJoinWithCode(np.code)}
                style={({ pressed }) => [styles.nearbyCard, { opacity: pressed ? 0.8 : 1 }]}
              >
                <View style={styles.nearbyCardLeft}>
                  <Ionicons name="flame" size={18} color="#ff8c00" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.nearbyCardName} numberOfLines={1}>
                      {np.partyName || "Unnamed Event"}
                    </Text>
                    <Text style={styles.nearbyCardHost}>by {np.hostName}</Text>
                  </View>
                </View>
                <View style={styles.nearbyJoinBadge}>
                  <Text style={styles.nearbyJoinText}>Join</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>Inside Party Mode</Text>
          <View style={styles.infoRow}>
            <Ionicons name="flash" size={14} color="#a855f7" />
            <Text style={styles.infoText}>Send signals & flash colours</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="eye" size={14} color="#22d3ee" />
            <Text style={styles.infoText}>See live signals from others</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="flame" size={14} color="#ff8c00" />
            <Text style={styles.infoText}>Lava blobs rising & hearts drifting</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="shield-checkmark" size={14} color="#22c55e" />
            <Text style={styles.infoText}>No profiles. No chat. Just visuals.</Text>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={showCodeInput}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCodeInput(false)}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <Pressable style={styles.modalOverlay} onPress={() => { Keyboard.dismiss(); setShowCodeInput(false); }}>
            <Pressable style={styles.modalCard} onPress={() => Keyboard.dismiss()}>
              <View style={styles.modalIconWrap}>
                <Ionicons name="key" size={24} color="#facc15" />
              </View>
              <Text style={styles.modalTitle}>Enter Party Code</Text>
              <TextInput
                style={styles.codeInput}
                value={codeValue}
                onChangeText={(t) => { setCodeValue(t.toUpperCase()); setJoinError(""); }}
                placeholder="e.g. ABC123"
                placeholderTextColor={Colors.dark.textMuted}
                autoCapitalize="characters"
                maxLength={8}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={() => { Keyboard.dismiss(); handleJoinWithCode(codeValue); }}
              />
              {joinError ? <Text style={styles.errorText}>{joinError}</Text> : null}
              <Pressable
                onPress={() => { Keyboard.dismiss(); handleJoinWithCode(codeValue); }}
                disabled={isLoading}
                style={({ pressed }) => [styles.joinCodeBtn, { opacity: pressed || isLoading ? 0.7 : 1 }]}
              >
                <Text style={styles.joinCodeBtnText}>{isLoading ? "Joining..." : "Join Party"}</Text>
              </Pressable>
              <Pressable onPress={() => { Keyboard.dismiss(); setShowCodeInput(false); setCodeValue(""); setJoinError(""); }} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showCreateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <Pressable style={styles.modalOverlay} onPress={() => { Keyboard.dismiss(); setShowCreateModal(false); }}>
            <Pressable style={styles.modalCard} onPress={() => Keyboard.dismiss()}>
              <View style={styles.modalIconWrap}>
                <Ionicons name="sparkles" size={24} color="#a855f7" />
              </View>
              <Text style={styles.modalTitle}>Name Your Event</Text>
              <Text style={styles.modalSubtitle}>This name will be visible to anyone nearby</Text>
              <TextInput
                style={styles.codeInput}
                value={eventName}
                onChangeText={setEventName}
                placeholder="e.g. Glastonbury 2026"
                placeholderTextColor={Colors.dark.textMuted}
                maxLength={40}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={() => { Keyboard.dismiss(); handleCreateParty(); }}
              />
              <Pressable
                onPress={() => { Keyboard.dismiss(); handleCreateParty(); }}
                disabled={isLoading}
                style={({ pressed }) => [styles.joinCodeBtn, { backgroundColor: "#a855f7", opacity: pressed || isLoading ? 0.7 : 1 }]}
              >
                <Text style={styles.joinCodeBtnText}>{isLoading ? "Creating..." : "Create Party"}</Text>
              </Pressable>
              <Pressable onPress={() => { Keyboard.dismiss(); setShowCreateModal(false); }} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  entryContent: {
    flex: 1,
  },
  entryContentInner: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  heroWrap: {
    alignItems: "center",
    paddingVertical: 24,
  },
  heroIcon: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 24,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
  },
  heroSubtitle: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  heroDesc: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  entryButtons: {
    gap: 10,
    marginBottom: 20,
  },
  entryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  entryBtnJoin: {
    backgroundColor: "rgba(34, 197, 94, 0.06)",
    borderColor: "rgba(34, 197, 94, 0.2)",
  },
  entryBtnCode: {
    backgroundColor: "rgba(250, 204, 21, 0.06)",
    borderColor: "rgba(250, 204, 21, 0.2)",
  },
  entryBtnCreate: {
    backgroundColor: "rgba(168, 85, 247, 0.06)",
    borderColor: "rgba(168, 85, 247, 0.2)",
  },
  entryBtnIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  entryBtnTitle: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  entryBtnDesc: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginTop: 2,
  },
  infoSection: {
    backgroundColor: Colors.dark.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 10,
  },
  infoTitle: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    marginBottom: 2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  partyOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  partyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    zIndex: 2,
  },
  partyCodeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  partyCodeText: {
    fontSize: 13,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  participantBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  participantText: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    color: "#22d3ee",
  },
  proximityMap: {
    flex: 1,
    margin: 8,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.4)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
    zIndex: 2,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLine: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  lampPin: {
    position: "absolute",
    alignItems: "center",
    marginLeft: -25,
    marginTop: -35,
  },
  signalGlow: {
    position: "absolute",
    width: 70,
    height: 70,
    borderRadius: 35,
    opacity: 0.45,
    top: -10,
  },
  lampNameBadge: {
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1.5,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  lampNameText: {
    fontSize: 10,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    maxWidth: 80,
    textAlign: "center",
  },
  memberBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    zIndex: 2,
  },
  memberBarTitle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: "rgba(255,255,255,0.5)",
  },
  memberChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: "rgba(0,0,0,0.4)",
    marginRight: 8,
  },
  memberDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  memberChipText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
    maxWidth: 100,
  },
  signalFeed: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    zIndex: 2,
  },
  signalBubble: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  signalBubbleText: {
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
  },
  partyBottom: {
    alignItems: "center",
    gap: 16,
    zIndex: 2,
  },
  partySignalGrid: {
    width: "100%",
    paddingHorizontal: 12,
    gap: 8,
  },
  partySignalRow: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    gap: 8,
  },
  partySignalDot: {
    flex: 1,
    height: 52,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  partySignalLabel: {
    fontSize: 9,
    fontFamily: "Poppins_700Bold",
    color: "rgba(255,255,255,0.95)",
    letterSpacing: 0.3,
  },
  leaveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  leaveBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: "#ef4444",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 320,
    borderRadius: 20,
    backgroundColor: Colors.dark.surface,
    padding: 24,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  modalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(250, 204, 21, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  codeInput: {
    width: "100%",
    height: 48,
    backgroundColor: Colors.dark.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    color: "#fff",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    textAlign: "center",
    letterSpacing: 4,
    paddingHorizontal: 16,
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Poppins_500Medium",
    color: "#ef4444",
  },
  joinCodeBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.dark.magenta,
    alignItems: "center",
    marginTop: 4,
  },
  joinCodeBtnText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  modalCancel: {
    paddingVertical: 8,
  },
  modalCancelText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  modalSubtitle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginTop: -4,
    marginBottom: 8,
  },
  partyEventName: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
    marginTop: 8,
    marginBottom: -4,
    zIndex: 2,
  },
  nearbySection: {
    marginTop: 16,
    paddingHorizontal: 20,
    gap: 10,
  },
  nearbyTitle: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#ff8c00",
    marginBottom: 2,
  },
  nearbyCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,140,0,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,140,0,0.25)",
    borderRadius: 14,
    padding: 14,
  },
  nearbyCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  nearbyCardName: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  nearbyCardHost: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
  },
  nearbyJoinBadge: {
    backgroundColor: "#ff8c00",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
  },
  nearbyJoinText: {
    fontSize: 12,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
});
