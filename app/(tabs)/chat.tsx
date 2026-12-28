import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

interface SignalBtn {
  id: string;
  color: string;
  borderColor: string;
  label: string;
}

const SIGNAL_BUTTONS: SignalBtn[] = [
  { id: "green", color: "#22c55e", borderColor: "#4ade80", label: "GREEN" },
  { id: "yellow", color: "#eab308", borderColor: "#facc15", label: "YELLOW" },
  { id: "red", color: "#ef4444", borderColor: "#f87171", label: "RED" },
];

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function FlashChatScreen() {
  const insets = useSafeAreaInsets();
  const [activeColor, setActiveColor] = useState<string | null>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const isSmallScreen = SCREEN_HEIGHT < 700;
  const btnSize = isSmallScreen ? 60 : 72;

  const handlePressIn = (color: string) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    setActiveColor(color);
  };

  const handlePressOut = () => {
    setActiveColor(null);
  };

  const handleReturn = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (router.canGoBack()) router.back();
    else router.replace("/signal-mode");
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View
        style={[
          styles.backgroundGradient,
          activeColor ? { backgroundColor: activeColor } : null,
        ]}
      />

      <View
        style={[
          styles.header,
          { paddingTop: topPad + 8, opacity: activeColor ? 0.15 : 1 },
        ]}
      >
        <Pressable
          onPress={handleReturn}
          style={({ pressed }) => [styles.headerBack, { opacity: pressed ? 0.7 : 1 }]}
          testID="flashchat-header-back"
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
        >
          <Ionicons name="chevron-back" size={26} color="#fff" />
        </Pressable>
        <View style={styles.headerTitleRow}>
          <Ionicons name="flash" size={14} color="#22d3ee" />
          <Text style={styles.headerTitle}>
            FLASH<Text style={styles.headerTitleCyan}>signal</Text>
          </Text>
        </View>
        <View style={styles.headerBack} />
      </View>

      <View
        style={[
          styles.centerContent,
          { opacity: activeColor ? 0.15 : 1 },
        ]}
      >
        <Text style={styles.signalText}>Signal Your Friends</Text>
        <Text style={styles.flashcodeText}>
          Create your own FLASHcode!{"\n"}You decide what each colour means
        </Text>
        <Text style={styles.holdText}>HOLD TO SIGNAL</Text>
      </View>

      <View
        style={[
          styles.bottomButtons,
          { marginBottom: bottomPad + 8 },
        ]}
      >
        {SIGNAL_BUTTONS.map((btn) => (
          <Pressable
            key={btn.id}
            testID={`flashchat-btn-${btn.id}`}
            onPressIn={() => handlePressIn(btn.color)}
            onPressOut={handlePressOut}
            style={[
              styles.signalButton,
              {
                width: btnSize,
                height: btnSize,
                backgroundColor: btn.color,
                borderColor: btn.borderColor,
                opacity: activeColor && activeColor !== btn.color ? 0.4 : 1,
                transform: [
                  { scale: activeColor === btn.color ? 1.05 : 1 },
                ],
              },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[styles.signalButtonLabel, { maxWidth: btnSize - 10 }]}
            >{btn.label}</Text>
          </Pressable>
        ))}

        <Pressable
          testID="flashchat-btn-return"
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={handleReturn}
          style={[
            styles.returnButton,
            {
              width: btnSize,
              height: btnSize,
              opacity: activeColor ? 0.5 : 1,
            },
          ]}
        >
          <Ionicons name="chevron-back" size={18} color="#fff" />
          <Text style={styles.returnLabel}>Back</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#2a0050",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  headerBack: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textShadowColor: "rgba(255,255,255,0.3)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  headerTitleCyan: {
    color: "#22d3ee",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  signalText: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: "rgba(200, 180, 255, 0.7)",
    letterSpacing: 3,
    textTransform: "uppercase",
    marginBottom: 6,
    textAlign: "center",
  },
  flashcodeText: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: "rgba(200, 180, 255, 0.5)",
    textAlign: "center",
    lineHeight: 18,
  },
  holdText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    letterSpacing: 2,
    marginTop: 16,
    textAlign: "center",
  },
  bottomButtons: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  signalButton: {
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  signalButtonLabel: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  returnButton: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#a855f7",
    backgroundColor: "#7c3aed",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  returnLabel: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
});
