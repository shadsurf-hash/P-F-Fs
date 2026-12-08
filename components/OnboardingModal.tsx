import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Platform,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Colors from "@/constants/colors";

const isNative = Platform.OS !== "web";
const s = (web: number, native: number) => (isNative ? native : web);
const STORAGE_KEY = "@onboarding_done";

const SCREENS = [
  {
    emoji: "👀",
    iconColor: "#a855f7",
    title: "See someone interesting?",
    body: "Spot someone across the room — cafe, bar, train, festival, park — anywhere you can see another person.",
    hint: "The lava lamp shows you're open to flirting.",
  },
  {
    emoji: "⚡",
    iconColor: "#ff8c00",
    title: "Flash a signal",
    body: "Tap a colour signal on your lava lamp screen — Go, Flirt, Wink, Lava and more — each carries its own meaning.",
    hint: "Like morse code, but way more fun.",
  },
  {
    emoji: "💜",
    iconColor: "#22d3ee",
    title: "If they flash back → say hello",
    body: "When they signal back, you both know. No awkward guessing. No swiping. Just real-life connection.",
    hint: "Stop swiping. Start signalling.",
  },
];

export default function OnboardingModal() {
  const [visible, setVisible] = useState(false);
  const [page, setPage] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    // Only show after the photosensitive warning has been acknowledged
    AsyncStorage.multiGet(["@photosensitive_warned", STORAGE_KEY]).then((vals) => {
      const warned = vals[0][1];
      const done = vals[1][1];
      if (warned && !done) setVisible(true);
    });
  }, []);

  const goToPage = (next: number) => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setPage(next), 150);
  };

  const handleNext = () => {
    if (page < SCREENS.length - 1) {
      goToPage(page + 1);
    } else {
      AsyncStorage.setItem(STORAGE_KEY, "1");
      setVisible(false);
    }
  };

  const handleSkip = () => {
    AsyncStorage.setItem(STORAGE_KEY, "1");
    setVisible(false);
  };

  const screen = SCREENS[page];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleSkip}
    >
      <Pressable style={styles.overlay} onPress={handleSkip}>
        <View style={styles.card} onStartShouldSetResponder={() => true}>
          <Pressable onPress={handleSkip} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>

          <Animated.View style={[styles.screenContent, { opacity: fadeAnim }]}>
            <View style={[styles.iconCircle, { borderColor: `${screen.iconColor}50`, backgroundColor: `${screen.iconColor}15` }]}>
              <Text style={styles.emoji}>{screen.emoji}</Text>
            </View>

            <Text style={styles.title} maxFontSizeMultiplier={1}>{screen.title}</Text>
            <Text style={styles.body} maxFontSizeMultiplier={1}>{screen.body}</Text>

            <View style={[styles.hintBox, { borderColor: `${screen.iconColor}30`, backgroundColor: `${screen.iconColor}10` }]}>
              <Ionicons name="information-circle-outline" size={s(13, 11)} color={screen.iconColor} />
              <Text style={[styles.hintText, { color: screen.iconColor }]} maxFontSizeMultiplier={1}>{screen.hint}</Text>
            </View>
          </Animated.View>

          <View style={styles.dots}>
            {SCREENS.map((sc, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === page
                    ? { backgroundColor: screen.iconColor, width: s(20, 16) }
                    : { backgroundColor: Colors.dark.border },
                ]}
              />
            ))}
          </View>

          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextBtn,
              { backgroundColor: screen.iconColor, opacity: pressed ? 0.85 : 1 },
            ]}
            testID="button-onboarding-next"
          >
            <Text style={styles.nextBtnText} maxFontSizeMultiplier={1}>
              {page < SCREENS.length - 1 ? "Next" : "Let's Go!"}
            </Text>
            <Ionicons
              name={page < SCREENS.length - 1 ? "arrow-forward" : "heart"}
              size={s(16, 13)}
              color="#fff"
            />
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.88)",
    justifyContent: "center",
    alignItems: "center",
    padding: s(24, 20),
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderRadius: s(24, 18),
    padding: s(28, 22),
    width: "100%",
    maxWidth: 420,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
  },
  skipBtn: {
    alignSelf: "flex-end",
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: s(8, 4),
  },
  skipText: {
    fontSize: s(12, 11),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  screenContent: {
    alignItems: "center",
    width: "100%",
    gap: s(14, 10),
  },
  iconCircle: {
    width: s(88, 72),
    height: s(88, 72),
    borderRadius: s(44, 36),
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: s(4, 2),
  },
  emoji: {
    fontSize: s(40, 32),
  },
  title: {
    fontSize: s(22, 17),
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    textAlign: "center",
    lineHeight: s(30, 24),
  },
  body: {
    fontSize: s(14, 12),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: s(22, 18),
  },
  hintBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(6, 5),
    borderWidth: 1,
    borderRadius: s(10, 8),
    paddingVertical: s(8, 6),
    paddingHorizontal: s(12, 10),
    width: "100%",
  },
  hintText: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_600SemiBold",
    flex: 1,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(6, 5),
    marginTop: s(20, 14),
    marginBottom: s(14, 10),
  },
  dot: {
    height: s(6, 5),
    borderRadius: s(3, 2.5),
  },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(8, 6),
    paddingVertical: s(14, 12),
    paddingHorizontal: s(32, 28),
    borderRadius: s(14, 10),
    width: "100%",
  },
  nextBtnText: {
    fontSize: s(16, 14),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
});
