import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";

const isNative = Platform.OS !== "web";

const STEPS = [
  {
    num: "1",
    icon: "eye-outline" as const,
    color: "#22c55e",
    title: "See someone you like",
    desc: "Open Lava Lamp Love and show your Lava Lamp screen.",
  },
  {
    num: "2",
    icon: "flame" as const,
    color: "#ff6b35",
    title: "Open your Lava Lamp",
    desc: "Your glowing lamp signals that you're open to flirting.",
  },
  {
    num: "3",
    icon: "flash" as const,
    color: "#a855f7",
    title: "Send a signal",
    desc: "Tap Go, Maybe, Flirt, Wink, or any signal to express yourself.",
  },
  {
    num: "4",
    icon: "heart-outline" as const,
    color: "#e040a0",
    title: "Let them respond",
    desc: "They see your color flash and can respond with their own signal.",
  },
];

export default function HowItWorksScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { fontScale } = useWindowDimensions();
  const stepDotSize = Math.round(28 * Math.max(fontScale, 1));

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>How It Works</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: bottomPad + 48 }}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
      >
        <View style={styles.heroSection}>
          <View style={styles.heroIconWrap}>
            <Ionicons name="flash" size={32} color={Colors.dark.purpleLight} />
          </View>
          <Text style={styles.heroTitle}>
            Lava Lamp Love
          </Text>
          <Text style={styles.heroDesc}>
            No messaging. No pressure.{"\n"}Just visual interaction.
          </Text>
        </View>

        <View style={styles.stepsContainer}>
          {STEPS.map((step, i) => (
            <View key={step.num} style={styles.stepRow}>
              <View style={[styles.stepTimeline, { width: Math.max(40, stepDotSize) }]}>
                <View
                  style={[
                    styles.stepDot,
                    {
                      backgroundColor: step.color,
                      width: stepDotSize,
                      height: stepDotSize,
                      borderRadius: stepDotSize / 2,
                    },
                  ]}
                >
                  <Text style={styles.stepNum}>{step.num}</Text>
                </View>
                {i < STEPS.length - 1 && (
                  <View style={[styles.stepLine, { backgroundColor: `${step.color}40` }]} />
                )}
              </View>
              <View style={styles.stepContent}>
                <View style={[styles.stepIconWrap, { backgroundColor: `${step.color}15` }]}>
                  <Ionicons name={step.icon} size={20} color={step.color} />
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDesc}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="close-circle" size={18} color="#ef4444" />
            <Text style={styles.infoText}>No swiping</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="close-circle" size={18} color="#ef4444" />
            <Text style={styles.infoText}>No profiles required</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="close-circle" size={18} color="#ef4444" />
            <Text style={styles.infoText}>No awkward messages</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
            <Text style={styles.infoText}>Real-world interactions</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
            <Text style={styles.infoText}>Fun social signals</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
            <Text style={styles.infoText}>Safe and respectful</Text>
          </View>
        </View>

        <View style={styles.tipCard}>
          <Ionicons name="bulb" size={20} color="#facc15" />
          <Text style={styles.tipText}>
            Use Lava Lamp Love in social settings — cafes, events, festivals, parties, and more. Only signal people you can clearly see.
          </Text>
        </View>

        <View style={styles.premiumSection}>
          <View style={styles.premiumHeader}>
            <Ionicons name="diamond" size={22} color="#a855f7" />
            <Text style={styles.premiumTitle}>Join Premium</Text>
          </View>
          <Text style={styles.premiumPrice}>$4.99 / month</Text>
          <Text style={styles.premiumDesc}>
            Unlock the full Lava Lamp Love experience. Premium gives you access to location, proximity, and vicinity features — all switched off when not subscribed.
          </Text>

          <View style={styles.premiumFeatures}>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="map" size={16} color="#ff8c00" />
              <Text style={styles.premiumFeatureText}>Lava Party Mode — live proximity maps</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="flame" size={16} color="#ff6b35" />
              <Text style={styles.premiumFeatureText}>Representative Lava Lamp on the map</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="notifications" size={16} color="#facc15" />
              <Text style={styles.premiumFeatureText}>Event and party notifications</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="add-circle" size={16} color="#22c55e" />
              <Text style={styles.premiumFeatureText}>Create parties and events</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="location" size={16} color="#22d3ee" />
              <Text style={styles.premiumFeatureText}>Find Nearby — discover active users</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="ban" size={16} color="#ef4444" />
              <Text style={styles.premiumFeatureText}>Block users</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="flash" size={16} color="#a855f7" />
              <Text style={styles.premiumFeatureText}>FLASHsignal Premium</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="sparkles" size={16} color="#f472b6" />
              <Text style={styles.premiumFeatureText}>Animated and enhanced signals</Text>
            </View>
            <View style={styles.premiumFeatureRow}>
              <Ionicons name="checkmark-circle" size={16} color="#1d9bf0" />
              <Text style={styles.premiumFeatureText}>Supporter badge. It is not an identity check.</Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => {
            router.back();
          }}
          style={({ pressed }) => [styles.ctaBtn, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={styles.ctaBtnText}>Start Signaling</Text>
          <Ionicons name="arrow-forward" size={16} color="#fff" />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.dark.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
    zIndex: 10,
    elevation: 10,
  },
  scroll: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    overflow: "hidden",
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
  heroSection: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 16,
    paddingHorizontal: 24,
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(192, 132, 252, 0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(192, 132, 252, 0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  heroTitle: {
    fontSize: 28,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
  },
  heroDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 22,
  },
  stepsContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  stepRow: {
    flexDirection: "row",
    minHeight: 88,
  },
  stepTimeline: {
    width: 40,
    alignItems: "center",
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: {
    fontSize: 14,
    lineHeight: 18,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
    includeFontPadding: false,
  },
  stepLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  stepContent: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 14,
  },
  stepIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  stepTitle: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    marginBottom: 4,
  },
  stepDesc: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 20,
  },
  infoCard: {
    marginHorizontal: 24,
    padding: 18,
    backgroundColor: Colors.dark.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 12,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  infoText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  infoDivider: {
    height: 1,
    backgroundColor: Colors.dark.border,
    marginVertical: 4,
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 24,
    padding: 14,
    backgroundColor: "rgba(250, 204, 21, 0.08)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.15)",
    marginBottom: 24,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 20,
  },
  premiumSection: {
    marginHorizontal: 24,
    padding: 20,
    backgroundColor: "rgba(168, 85, 247, 0.08)",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "rgba(168, 85, 247, 0.35)",
    marginBottom: 24,
  },
  premiumHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 4,
  },
  premiumTitle: {
    fontSize: 20,
    fontFamily: "Poppins_800ExtraBold",
    color: "#a855f7",
  },
  premiumPrice: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textSecondary,
    marginBottom: 10,
  },
  premiumDesc: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  premiumFeatures: {
    gap: 12,
  },
  premiumFeatureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  premiumFeatureText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
    flex: 1,
  },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: Colors.dark.magenta,
    borderRadius: 14,
    marginBottom: 16,
  },
  ctaBtnText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
});
