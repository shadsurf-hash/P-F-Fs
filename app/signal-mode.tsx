import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Dimensions,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import LavaLamp from "@/components/LavaLamp";
import SignalButton from "@/components/SignalButton";
import PremiumGateModal from "@/components/PremiumGateModal";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { useSignalLimit } from "@/contexts/SignalLimitContext";
import { useSubscription } from "@/lib/revenuecat";
import type { SignalType } from "@/components/SignalButton";

const ALL_SIGNALS: SignalType[] = ["go", "maybe", "stop", "flirt", "lava", "wink", "fc", "party", "find", "sos"];

const SCREEN_H = Dimensions.get("window").height;

const KEEP_AWAKE_TAG = "signal-mode-screen";

export default function SignalModeScreen() {
  const keepAwakeActiveRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG)
        .then(() => { keepAwakeActiveRef.current = true; })
        .catch(() => {});
      return () => {
        if (keepAwakeActiveRef.current) {
          try { deactivateKeepAwake(KEEP_AWAKE_TAG); } catch {}
          keepAwakeActiveRef.current = false;
        }
      };
    }, [])
  );
  const insets = useSafeAreaInsets();
  const { isVerified } = useAuth();
  const { isVerifiedPurchased } = useSubscription();
  const userIsVerified = isVerified || isVerifiedPurchased;
  const { signalsRemaining, isUnlimited, dailyLimit } = useSignalLimit();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;
  const [mainHeight, setMainHeight] = useState(0);
  const [flashColor, setFlashColor] = useState<string | null>(null);
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const flashAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const handleSignalFlash = useCallback((color: string) => {
    if (flashAnimRef.current) {
      flashAnimRef.current.stop();
    }
    setFlashColor(color);
    flashOpacity.setValue(0.7);
    const anim = Animated.sequence([
      Animated.timing(flashOpacity, { toValue: 0.9, duration: 100, useNativeDriver: true }),
      Animated.timing(flashOpacity, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]);
    flashAnimRef.current = anim;
    anim.start(() => {
      flashAnimRef.current = null;
      setFlashColor(null);
    });
  }, []);

  const isWeb = Platform.OS === "web";

  const totalItems = ALL_SIGNALS.length;
  const signalGap = isWeb ? 2 : 3;
  const signalBtnSize = isWeb
    ? 30
    : mainHeight > 0
      ? Math.min(44, Math.max(26, Math.floor((mainHeight - (totalItems - 1) * signalGap - 4) / totalItems)))
      : 36;

  const lampAvailH = mainHeight > 0 ? mainHeight : SCREEN_H * 0.5;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: topPad }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>
        <View style={styles.headerCenterWrap}>
          <View style={styles.headerCenter}>
            <Text style={styles.titlePurple}>Purple</Text>
            <Ionicons name="heart" size={14} color={Colors.dark.purpleLight} />
            <Text style={styles.titleFlirt}>Flirt</Text>
            <View style={styles.trafficDotsVertical}>
              <View style={[styles.trafficDot, { backgroundColor: "#e74c3c" }]} />
              <View style={[styles.trafficDot, { backgroundColor: "#eab308" }]} />
              <View style={[styles.trafficDot, { backgroundColor: "#22c55e" }]} />
            </View>
            {userIsVerified && (
              <Ionicons name="checkmark-circle" size={14} color="#1d9bf0" style={{ marginLeft: 4 }} />
            )}
          </View>
          <View style={styles.subtitleRow}>
            <Text style={styles.subtitleText}>LAVA LAMP OF LOVE</Text>
            <Text style={styles.subtitleDivider}> | </Text>
            <Ionicons name="flash" size={9} color="#22d3ee" />
            <Text style={styles.subtitleFlash}>FLASHsignal</Text>
            <Text style={styles.subtitleText}> </Text>
            <View style={[styles.trafficDot, { backgroundColor: "#e74c3c" }]} />
            <View style={[styles.trafficDot, { backgroundColor: "#eab308" }]} />
            <View style={[styles.trafficDot, { backgroundColor: "#22c55e" }]} />
          </View>
          <Text style={styles.headerTagline}>🔮 Lava Lamp = I'm open to flirting</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <View
        style={styles.mainContent}
        onLayout={(e) => {
          const { height: h } = e.nativeEvent.layout;
          if (h > 0 && Math.abs(h - mainHeight) > 2) setMainHeight(h);
        }}
      >
        <View style={styles.lampContainer} pointerEvents="box-none">
          <LavaLamp availableHeight={lampAvailH} />
        </View>

        <View style={[styles.signalColumn, { width: signalBtnSize + 10 }]}>
          {ALL_SIGNALS.map((signal) => (
            <SignalButton
              key={signal}
              type={signal}
              size={signalBtnSize}
              onSignalFired={handleSignalFlash}
            />
          ))}
        </View>
      </View>

      {!isUnlimited && (
        <View style={[
          styles.signalCounter,
          {
            bottom: (bottomInset > 0 ? bottomInset : (isWeb ? 34 : 6)) + 4,
            right: 12,
          },
        ]}>
          <Ionicons name="flash" size={10} color={signalsRemaining > 0 ? "#facc15" : "#ef4444"} />
          <Text style={[
            styles.signalCounterText,
            { color: signalsRemaining > 0 ? "#facc15" : "#ef4444" },
          ]}>
            {signalsRemaining}/{dailyLimit}
          </Text>
        </View>
      )}

      {flashColor && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.flashOverlay,
            { backgroundColor: flashColor, opacity: flashOpacity },
          ]}
        />
      )}

      <PremiumGateModal />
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
    paddingHorizontal: 12,
    paddingBottom: 6,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenterWrap: {
    alignItems: "center",
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  subtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  subtitleText: {
    fontSize: 8,
    fontFamily: "Poppins_600SemiBold",
    color: "rgba(255,255,255,0.45)",
    letterSpacing: 0.5,
  },
  subtitleDivider: {
    fontSize: 8,
    color: "rgba(255,255,255,0.3)",
  },
  subtitleFlash: {
    fontSize: 8,
    fontFamily: "Poppins_700Bold",
    color: "#22d3ee",
  },
  trafficDotsVertical: {
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
    marginLeft: 6,
  },
  trafficDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginLeft: 2,
  },
  headerTagline: {
    fontSize: 9,
    fontFamily: "Poppins_600SemiBold",
    color: "#ff8c00",
    marginTop: 2,
  },
  headerDesc: {
    fontSize: 8,
    fontFamily: "Poppins_400Regular",
    color: "rgba(255,255,255,0.4)",
    marginTop: 1,
  },
  titlePurple: {
    fontSize: 18,
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.dark.purpleLight,
  },
  titleFlirt: {
    fontSize: 18,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
  },
  mainContent: {
    flex: 1,
    overflow: "visible",
  },
  signalColumn: {
    position: "absolute",
    left: 6,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    gap: Platform.OS === "web" ? 2 : 3,
    paddingVertical: 2,
    zIndex: 2,
  },
  lampContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 30,
    paddingLeft: 30,
    overflow: "visible",
    zIndex: 1,
  },
  signalCounter: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.2)",
  },
  signalCounterText: {
    fontSize: 10,
    fontFamily: "Poppins_600SemiBold",
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
});
