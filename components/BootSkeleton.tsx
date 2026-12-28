import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SplashScreen } from "expo-router";
import Colors from "@/constants/colors";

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

function Bone({ style }: { style?: object }) {
  return <View style={[styles.bone, style]} />;
}

export default function BootSkeleton() {
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    hideSplashSafely();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <Animated.View style={[styles.content, { opacity: pulse }]}>
        <Bone style={styles.lamp} />
        <Bone style={styles.title} />
        <Bone style={styles.titleShort} />
        <Bone style={styles.subtitle} />
        <Bone style={styles.button} />
        <Bone style={styles.link} />
        <View style={styles.divider} />
        <Bone style={styles.sectionTitle} />
        <View style={styles.signalRow}>
          <Bone style={styles.circle} />
          <Bone style={styles.circle} />
          <Bone style={styles.circle} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    paddingTop: 72,
    paddingHorizontal: 24,
  },
  content: {
    alignItems: "center",
  },
  bone: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  lamp: {
    width: 168,
    height: 280,
    borderRadius: 28,
    marginBottom: 28,
  },
  title: {
    width: "78%",
    height: 28,
    borderRadius: 8,
    marginBottom: 10,
  },
  titleShort: {
    width: "58%",
    height: 28,
    borderRadius: 8,
    marginBottom: 14,
  },
  subtitle: {
    width: "46%",
    height: 14,
    borderRadius: 7,
    marginBottom: 22,
  },
  button: {
    width: 220,
    height: 54,
    borderRadius: 16,
    marginBottom: 16,
  },
  link: {
    width: 92,
    height: 12,
    borderRadius: 6,
  },
  divider: {
    alignSelf: "stretch",
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginTop: 36,
    marginBottom: 22,
  },
  sectionTitle: {
    alignSelf: "flex-start",
    width: 150,
    height: 22,
    borderRadius: 7,
    marginBottom: 22,
  },
  signalRow: {
    flexDirection: "row",
    gap: 32,
  },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
});
