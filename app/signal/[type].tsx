import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Platform,
  Pressable,
  Dimensions,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Brightness from "expo-brightness";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
} from "react-native-reanimated";

interface SignalData {
  color: string;
  textColor: string;
  title: string;
  description: string;
  icon: string;
  duration: number;
}

const SIGNAL_DATA: Record<string, SignalData> = {
  go: {
    color: "#22c55e",
    textColor: "#14532d",
    title: "Go",
    description: "Let's get together!",
    icon: "flash",
    duration: 2500,
  },
  maybe: {
    color: "#eab308",
    textColor: "#713f12",
    title: "Maybe",
    description: "Show me what you got!",
    icon: "help-circle",
    duration: 2500,
  },
  stop: {
    color: "#ef4444",
    textColor: "#7f1d1d",
    title: "STOP",
    description: "Not interested.\nThanks Anyway!",
    icon: "hand-left",
    duration: 2500,
  },
  flirt: {
    color: "#a855f7",
    textColor: "#f3e8ff",
    title: "Flirt",
    description: "Hi there! I'm flirting with you.",
    icon: "heart",
    duration: 2500,
  },
  lava: {
    color: "#ff6b35",
    textColor: "#7c2d12",
    title: "LAVA",
    description: "Hot! You're on fire!",
    icon: "flame",
    duration: 2500,
  },
  wink: {
    color: "#000000",
    textColor: "#ec4899",
    title: "*WINK*",
    description: "",
    icon: "eye",
    duration: 2000,
  },
  fc: {
    color: "#ff8c00",
    textColor: "#fff",
    title: "FLASHsignal",
    description: "Send a flash message!",
    icon: "flash",
    duration: 2500,
  },
  find: {
    color: "#00bcd4",
    textColor: "#004d40",
    title: "Find",
    description: "Discover nearby connections",
    icon: "location",
    duration: 2500,
  },
};

export default function SignalScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const insets = useSafeAreaInsets();
  const signal = SIGNAL_DATA[type ?? ""] ?? SIGNAL_DATA.go;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winkTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dismissedRef = useRef(false);
  const previousBrightness = useRef<number | null>(null);
  const isWink = type === "wink";

  const [winkPhase, setWinkPhase] = useState(0);

  const iconScale = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.3);

  const dismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    try { deactivateKeepAwake("signal-screen"); } catch {}
    if (Platform.OS !== "web" && previousBrightness.current != null) {
      Brightness.setBrightnessAsync(previousBrightness.current).catch(() => {});
      previousBrightness.current = null;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  useEffect(() => {
    activateKeepAwakeAsync("signal-screen").catch(() => {});

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (type === "fc") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
      Brightness.getBrightnessAsync()
        .then((value) => {
          previousBrightness.current = value;
          return Brightness.setBrightnessAsync(1);
        })
        .catch(() => {});
    }

    iconScale.value = withSpring(1, { damping: 12, stiffness: 100 });
    titleOpacity.value = withDelay(100, withTiming(1, { duration: 200 }));

    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.2, { duration: 500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    if (isWink) {
      winkTimersRef.current.push(setTimeout(() => setWinkPhase(1), 300));
      winkTimersRef.current.push(setTimeout(() => setWinkPhase(2), 550));
      winkTimersRef.current.push(setTimeout(() => setWinkPhase(3), 600));
    }

    timerRef.current = setTimeout(dismiss, signal.duration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      winkTimersRef.current.forEach(clearTimeout);
      try { deactivateKeepAwake("signal-screen"); } catch {}
      if (Platform.OS !== "web" && previousBrightness.current != null) {
        Brightness.setBrightnessAsync(previousBrightness.current).catch(() => {});
      }
    };
  }, []);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const screenH = Dimensions.get("window").height;
  const iconSize = Math.min(screenH * 0.22, 200);

  return (
    <Pressable
      style={[styles.container, { backgroundColor: signal.color }]}
      onPress={dismiss}
    >
      <Animated.View style={[styles.glowRingOuter, glowStyle, { borderColor: `${signal.textColor}40` }]} />
      <Animated.View style={[styles.glowRingInner, glowStyle, { borderColor: `${signal.textColor}25` }]} />

      <Animated.View style={[styles.pulseOverlay, pulseStyle]} />

      <View style={styles.centerContent}>
        {isWink ? (
          <View style={styles.winkContainer}>
            <View style={styles.eyeSvgContainer}>
              <View style={[styles.eyeWhite, winkPhase === 1 && styles.eyeClosed]}>
                {winkPhase !== 1 && (
                  <>
                    <View style={styles.iris}>
                      <View style={styles.pupil}>
                        <View style={styles.pupilShine} />
                        <View style={styles.pupilShine2} />
                      </View>
                    </View>
                  </>
                )}
              </View>
              <View style={styles.eyeLidTop} />
              <View style={styles.eyeLidBottom} />
            </View>
            {winkPhase >= 3 && (
              <Text style={styles.winkText}>*WINK*</Text>
            )}
          </View>
        ) : (
          <>
            <Animated.View style={[styles.iconContainer, iconStyle]}>
              <Ionicons
                name={signal.icon as any}
                size={iconSize}
                color={signal.textColor}
              />
            </Animated.View>

            <Animated.Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[styles.title, { color: signal.textColor }, titleStyle]}
            >
              {signal.title}
            </Animated.Text>

            <Animated.Text
              adjustsFontSizeToFit
              numberOfLines={3}
              style={[styles.description, { color: signal.textColor }, titleStyle]}
            >
              {signal.description}
            </Animated.Text>
          </>
        )}
      </View>

    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glowRingOuter: {
    position: "absolute",
    top: "-30%",
    left: "-30%",
    width: "160%",
    height: "160%",
    borderRadius: 9999,
    borderWidth: 3,
  },
  glowRingInner: {
    position: "absolute",
    top: "-10%",
    left: "-10%",
    width: "120%",
    height: "120%",
    borderRadius: 9999,
    borderWidth: 2,
  },
  pulseOverlay: {
    position: "absolute",
    top: "20%",
    left: "-30%",
    width: "160%",
    height: "160%",
    borderRadius: 9999,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 64,
    fontFamily: "Poppins_800ExtraBold",
    textAlign: "center",
    letterSpacing: -2,
    maxWidth: "95%",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  description: {
    fontSize: 22,
    fontFamily: "Poppins_600SemiBold",
    textAlign: "center",
    marginTop: 16,
    opacity: 0.9,
    lineHeight: 32,
    maxWidth: "90%",
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  winkContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: 400,
  },
  eyeSvgContainer: {
    width: 300,
    height: 200,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  eyeWhite: {
    width: 180,
    height: 90,
    borderRadius: 90,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  eyeClosed: {
    height: 4,
    backgroundColor: "#2d2d2d",
    borderRadius: 2,
  },
  iris: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#4a7ba7",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  pupil: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#000000",
    position: "relative",
  },
  pupilShine: {
    position: "absolute",
    top: 4,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
  },
  pupilShine2: {
    position: "absolute",
    bottom: 8,
    left: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  eyeLidTop: {
    position: "absolute",
    top: 45,
    width: 200,
    height: 2,
    backgroundColor: "transparent",
  },
  eyeLidBottom: {
    position: "absolute",
    bottom: 65,
    width: 200,
    height: 2,
    backgroundColor: "transparent",
  },
  winkText: {
    fontSize: 32,
    fontFamily: "Poppins_800ExtraBold",
    color: "#ec4899",
    letterSpacing: 4,
    marginTop: 24,
    textShadowColor: "rgba(236, 72, 153, 0.8)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
});
