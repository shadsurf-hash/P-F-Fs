import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  Dimensions,
  Alert,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  withSequence,
  interpolate,
  Easing,
} from "react-native-reanimated";
import LavaLamp from "@/components/LavaLamp";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { useFindPass } from "@/contexts/FindPassContext";
import { useSubscription } from "@/lib/revenuecat";
import { getApiUrl } from "@/lib/query-client";

const SCREEN_H = Dimensions.get("window").height;
const isNative = Platform.OS !== "web";

function FloatingSignal({ icon, color, delay, x, y }: { icon: string; color: string; delay: number; x: number; y: number }) {
  const float = useSharedValue(0);
  useEffect(() => {
    float.value = withDelay(delay, withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ), -1
    ));
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(float.value, [0, 1], [0, -12]) }],
    opacity: interpolate(float.value, [0, 0.5, 1], [0.5, 0.9, 0.5]),
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: x, top: y }, style]}>
      <Ionicons name={icon as any} size={24} color={color} />
    </Animated.View>
  );
}

function GlowDot({ color, delay, x, y }: { color: string; delay: number; x: number; y: number }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withDelay(delay, withRepeat(
      withSequence(
        withTiming(1, { duration: 1500 }),
        withTiming(0, { duration: 1500 })
      ), -1
    ));
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.2, 0.8]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.8, 1.3]) }],
  }));
  return (
    <Animated.View style={[{
      position: "absolute", left: x, top: y,
      width: 8, height: 8, borderRadius: 4,
      backgroundColor: color,
    }, style]} />
  );
}

function openLink(path: string) {
  let base = "";
  if (process.env.EXPO_PUBLIC_DOMAIN) {
    base = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;
  } else if (Platform.OS !== "web") {
    try { base = getApiUrl(); } catch {}
  }
  const fullUrl = `${base}${path}`;
  if (Platform.OS === "web") {
    window.open(fullUrl, "_blank");
  } else {
    import("expo-web-browser").then((m) =>
      m.openBrowserAsync(fullUrl)
    );
  }
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { logout, isVerified } = useAuth();
  const { isVerifiedPurchased, isSubscribed, restore } = useSubscription();
  const { hasAccess, setShowPremiumGate, setPremiumGateFeature, setShowVerifiedGate } = useFindPass();
  const userIsVerified = isVerified || isVerifiedPurchased;
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const heroHeight = SCREEN_H - (Platform.OS === "web" ? 67 : 50);

  const handleStartFlirting = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    router.push("/signal-mode");
  };

  const handleFindNearby = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hasAccess) {
      router.push("/find");
    } else {
      setPremiumGateFeature("find");
      setShowPremiumGate(true);
    }
  };

  const handlePartyMode = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hasAccess) {
      router.push("/party");
    } else {
      setPremiumGateFeature("party");
      setShowPremiumGate(true);
    }
  };

  const handleLavaShop = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hasAccess) {
      router.push("/(tabs)/shop");
    } else {
      setPremiumGateFeature(null);
      setShowPremiumGate(true);
    }
  };

  const handleEmergency = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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
  };

  const handleGoPremium = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPremiumGateFeature(null);
    setShowPremiumGate(true);
  };

  const handleRestore = async () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await restore();
      Alert.alert("Restore Purchases", "Your purchases have been checked.", [{ text: "OK" }]);
    } catch {
      Alert.alert("Error", "Could not restore purchases.", [{ text: "OK" }]);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomPad + 20 }}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* ========== SECTION 1: HERO ========== */}
        <View style={[styles.heroSection, { minHeight: heroHeight, paddingTop: topPad + 20 }]}>
          <View style={styles.heroLampWrap}>
            <LavaLamp availableHeight={Math.min(heroHeight * 0.45, 340)} />
          </View>

          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>FLIRT WITHOUT WORDS</Text>
            <Text style={styles.heroSub}>Real people. Real signals.</Text>

            <Pressable
              onPress={handleStartFlirting}
              style={({ pressed }) => [styles.heroCta, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}
              testID="button-start-flirting"
            >
              <Ionicons name="flame" size={20} color="#fff" />
              <Text style={styles.heroCtaText}>Start Flirting</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push("/how-it-works")}
              style={({ pressed }) => [styles.heroSecondary, { opacity: pressed ? 0.6 : 1 }]}
              testID="button-how-it-works"
            >
              <Text style={styles.heroSecondaryText}>How it works</Text>
            </Pressable>
          </View>
        </View>

        {/* ========== SECTION 2: SIGNALS ========== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Send a Signal</Text>

          <View style={styles.signalIconRow}>
            <View style={styles.signalIconItem}>
              <View style={[styles.signalIconCircle, { backgroundColor: "rgba(168, 85, 247, 0.2)", borderColor: "rgba(168, 85, 247, 0.5)" }]}>
                <Ionicons name="heart" size={28} color="#a855f7" />
              </View>
              <Text style={[styles.signalIconLabel, { color: "#a855f7" }]}>FLIRT</Text>
            </View>
            <View style={styles.signalIconItem}>
              <View style={[styles.signalIconCircle, { backgroundColor: "rgba(132, 204, 22, 0.2)", borderColor: "rgba(132, 204, 22, 0.5)" }]}>
                <Ionicons name="flash" size={28} color="#84cc16" />
              </View>
              <Text style={[styles.signalIconLabel, { color: "#84cc16" }]}>GO</Text>
            </View>
            <View style={styles.signalIconItem}>
              <View style={[styles.signalIconCircle, { backgroundColor: "rgba(250, 204, 21, 0.2)", borderColor: "rgba(250, 204, 21, 0.5)" }]}>
                <Ionicons name="help-circle" size={28} color="#facc15" />
              </View>
              <Text style={[styles.signalIconLabel, { color: "#facc15" }]}>MAYBE</Text>
            </View>
          </View>

          <Text style={styles.sectionDesc}>Tap to express your vibe. No words needed.</Text>
        </View>

        {/* ========== SECTION 3: HOW IT WORKS ========== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How It Works</Text>

          <View style={styles.stepsCard}>
            {[
              { num: "1", text: "See someone you like", color: "#22c55e" },
              { num: "2", text: "Open your Lava Lamp", color: "#ff6b35" },
              { num: "3", text: "Send a signal", color: "#a855f7" },
              { num: "4", text: "Let them respond", color: "#e040a0" },
            ].map((step) => (
              <View key={step.num} style={styles.stepRow}>
                <View style={[styles.stepDot, { backgroundColor: step.color }]}>
                  <Text style={styles.stepNum}>{step.num}</Text>
                </View>
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.tagline}>No chat. No pressure.</Text>
        </View>

        {/* ========== SECTION 4: FIND (PREMIUM TEASER) ========== */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="diamond" size={20} color="#22d3ee" />
            <Text style={styles.sectionTitle}>Find Nearby</Text>
          </View>

          <View style={styles.findPreview}>
            <View style={styles.blurredCards}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={[styles.blurCard, { left: i * 70, opacity: 0.6 - i * 0.15 }]}>
                  <View style={styles.blurAvatar} />
                  <View style={[styles.blurLine, { width: 50 }]} />
                  <View style={[styles.blurLine, { width: 30 }]} />
                </View>
              ))}
            </View>
            <GlowDot color="#a855f7" delay={0} x={30} y={20} />
            <GlowDot color="#22d3ee" delay={500} x={150} y={40} />
            <GlowDot color="#e040a0" delay={1000} x={90} y={60} />
          </View>

          <Text style={styles.findDesc}>See who's signalling around you</Text>

          {!hasAccess && (
            <View style={styles.lockRow}>
              <Ionicons name="lock-closed" size={14} color={Colors.dark.textMuted} />
              <Text style={styles.lockText}>Premium Feature</Text>
            </View>
          )}

          <Pressable
            onPress={handleFindNearby}
            style={({ pressed }) => [
              styles.featureBtn,
              { backgroundColor: hasAccess ? "#22d3ee" : Colors.dark.surface },
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
            testID="button-find-nearby"
          >
            <Text style={[styles.featureBtnText, { color: hasAccess ? "#000" : "#22d3ee" }]}>
              {hasAccess ? "Find Nearby" : "Unlock with Premium"}
            </Text>
          </Pressable>
        </View>

        {/* ========== SECTION 5: PARTY MODE ========== */}
        <View style={[styles.section, styles.partySection]}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="flame" size={20} color="#ff8c00" />
            <Text style={[styles.sectionTitle, { color: "#ff8c00" }]}>LAVA Party Mode</Text>
          </View>

          <View style={styles.partyPreview}>
            <FloatingSignal icon="heart" color="#a855f7" delay={0} x={20} y={10} />
            <FloatingSignal icon="flash" color="#84cc16" delay={300} x={120} y={25} />
            <FloatingSignal icon="flame" color="#ff6b35" delay={600} x={70} y={5} />
            <FloatingSignal icon="eye" color="#f472b6" delay={900} x={180} y={15} />
            <FloatingSignal icon="heart" color="#e040a0" delay={200} x={230} y={30} />
            <GlowDot color="#ff8c00" delay={0} x={50} y={50} />
            <GlowDot color="#a855f7" delay={400} x={160} y={45} />
            <GlowDot color="#22d3ee" delay={800} x={100} y={55} />
          </View>

          <Text style={styles.partyDesc}>Join live signal spaces with people around you</Text>

          {!hasAccess && (
            <View style={styles.lockRow}>
              <Ionicons name="lock-closed" size={14} color={Colors.dark.textMuted} />
              <Text style={styles.lockText}>Premium Only</Text>
            </View>
          )}

          <Pressable
            onPress={handlePartyMode}
            style={({ pressed }) => [
              styles.featureBtn,
              { backgroundColor: hasAccess ? "#ff8c00" : Colors.dark.surface },
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
            testID="button-party-mode"
          >
            <Text style={[styles.featureBtnText, { color: hasAccess ? "#000" : "#ff8c00" }]}>
              {hasAccess ? "Enter Party Mode" : "Enter Party Mode"}
            </Text>
          </Pressable>
        </View>

        {/* ========== SECTION 5B: LAVA SHOP ========== */}
        <View style={[styles.section, styles.shopSection]}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="cart" size={20} color="#e040a0" />
            <Text style={[styles.sectionTitle, { color: "#e040a0" }]}>Lava Shop</Text>
          </View>

          <View style={styles.shopPreview}>
            <View style={styles.shopLampRow}>
              <View style={[styles.shopLampDot, { backgroundColor: "#ff4500" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#7b68ee" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#ff1493" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#00ced1" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#e8a0bf" }]} />
            </View>
            <View style={styles.shopTagRow}>
              <View style={styles.shopTag}><Text style={styles.shopTagText}>RETRO</Text></View>
              <View style={[styles.shopTag, { backgroundColor: "rgba(0,188,212,0.15)" }]}><Text style={[styles.shopTagText, { color: "#00bcd4" }]}>MODERN</Text></View>
              <View style={[styles.shopTag, { backgroundColor: "rgba(255,193,7,0.15)" }]}><Text style={[styles.shopTagText, { color: "#ffc107" }]}>TOP RATED</Text></View>
            </View>
          </View>

          <Text style={styles.shopDesc}>Browse & shop real lava lamps curated for PurpleFlirt</Text>

          {!hasAccess && (
            <View style={styles.lockRow}>
              <Ionicons name="lock-closed" size={14} color={Colors.dark.textMuted} />
              <Text style={styles.lockText}>Premium Only</Text>
            </View>
          )}

          <Pressable
            onPress={handleLavaShop}
            style={({ pressed }) => [
              styles.featureBtn,
              { backgroundColor: hasAccess ? "#e040a0" : Colors.dark.surface },
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
            testID="button-lava-shop"
          >
            <Text style={[styles.featureBtnText, { color: hasAccess ? "#fff" : "#e040a0" }]}>
              {hasAccess ? "Browse Lava Shop" : "Unlock with Premium"}
            </Text>
          </Pressable>
        </View>

        {/* ========== SECTION 5C: 000 EMERGENCY ========== */}
        <View style={[styles.section, styles.emergencySection]}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="shield" size={20} color="#ef4444" />
            <Text style={[styles.sectionTitle, { color: "#ef4444" }]}>000 Emergency</Text>
          </View>

          <View style={styles.emergencyPreview}>
            <View style={styles.emergencyShield}>
              <Ionicons name="shield" size={32} color="#ef4444" />
              <Text style={styles.emergencyShieldText}>000</Text>
            </View>
            <View style={styles.emergencySteps}>
              <Text style={styles.emergencyStep}>1. Tap the 000 shield</Text>
              <Text style={styles.emergencyStep}>2. Confirm the call</Text>
              <Text style={styles.emergencyStep}>3. Connect to 000</Text>
            </View>
          </View>

          <Text style={styles.emergencyDesc}>Free for everyone — safety is never behind a paywall</Text>

          <Pressable
            onPress={handleEmergency}
            style={({ pressed }) => [
              styles.featureBtn,
              { backgroundColor: "#ef4444" },
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
            testID="button-emergency"
          >
            <Text style={[styles.featureBtnText, { color: "#fff" }]}>
              Call 000
            </Text>
          </Pressable>
        </View>

        {/* ========== SECTION 5D: GET VERIFIED ========== */}
        <View style={[styles.section, styles.verifiedSection]}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="checkmark-circle" size={20} color="#1d9bf0" />
            <Text style={[styles.sectionTitle, { color: "#1d9bf0" }]}>Get Verified</Text>
          </View>

          <View style={styles.verifiedPreview}>
            <View style={styles.verifiedBadgeRow}>
              <Text style={styles.verifiedExampleName}>YourName</Text>
              <Ionicons name="checkmark-circle" size={16} color="#1d9bf0" />
            </View>
            <View style={styles.verifiedPerks}>
              <View style={styles.verifiedPerk}>
                <Ionicons name="shield-checkmark" size={14} color="#1d9bf0" />
                <Text style={styles.verifiedPerkText}>Blue verification badge</Text>
              </View>
              <View style={styles.verifiedPerk}>
                <Ionicons name="flash" size={14} color="#facc15" />
                <Text style={styles.verifiedPerkText}>Receive more flirt signals</Text>
              </View>
              <View style={styles.verifiedPerk}>
                <Ionicons name="people" size={14} color="#a855f7" />
                <Text style={styles.verifiedPerkText}>Stand out in Find & Party</Text>
              </View>
            </View>
          </View>

          <Text style={styles.verifiedDesc}>
            {userIsVerified
              ? "You're verified! Your badge is visible to others."
              : "Get the blue badge and stand out from the crowd"}
          </Text>

          <Pressable
            onPress={() => {
              if (userIsVerified) {
                router.push("/settings");
              } else {
                setShowVerifiedGate(true);
              }
            }}
            style={({ pressed }) => [
              styles.featureBtn,
              { backgroundColor: userIsVerified ? "rgba(29, 155, 240, 0.15)" : "#1d9bf0" },
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
            testID="button-get-verified"
          >
            <Text style={[styles.featureBtnText, { color: userIsVerified ? "#1d9bf0" : "#fff" }]}>
              {userIsVerified ? "Already Verified" : "Get Verified"}
            </Text>
          </Pressable>
        </View>

        {/* ========== SECTION 6: PREMIUM ========== */}
        {!isSubscribed && (
          <View style={[styles.section, styles.premiumSection]}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="diamond" size={22} color="#a855f7" />
              <Text style={[styles.sectionTitle, { color: "#a855f7" }]}>Go Premium</Text>
            </View>

            <View style={styles.premiumFeatures}>
              <View style={styles.premiumFeatureRow}>
                <Ionicons name="flame" size={18} color="#ff8c00" />
                <Text style={styles.premiumFeatureText}>Party Mode</Text>
              </View>
              <View style={styles.premiumFeatureRow}>
                <Ionicons name="location" size={18} color="#22d3ee" />
                <Text style={styles.premiumFeatureText}>Find Nearby</Text>
              </View>
              <View style={styles.premiumFeatureRow}>
                <Ionicons name="infinite" size={18} color="#84cc16" />
                <Text style={styles.premiumFeatureText}>Unlimited Signals</Text>
              </View>
              <View style={styles.premiumFeatureRow}>
                <Ionicons name="flash" size={18} color="#facc15" />
                <Text style={styles.premiumFeatureText}>FLASHsignal Premium</Text>
              </View>
              <View style={styles.premiumFeatureRow}>
                <Ionicons name="cart" size={18} color={Colors.dark.magenta} />
                <Text style={styles.premiumFeatureText}>Lava Shop</Text>
              </View>
            </View>

            <Pressable
              onPress={handleGoPremium}
              style={({ pressed }) => [styles.premiumCta, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}
              testID="button-go-premium"
            >
              <Ionicons name="diamond" size={18} color="#fff" />
              <Text style={styles.premiumCtaText}>Unlock Premium</Text>
            </Pressable>
          </View>
        )}

        {/* ========== SECTION 7: SAFETY ========== */}
        <View style={styles.safetySection}>
          <Ionicons name="shield-checkmark" size={18} color="#22c55e" />
          <Text style={styles.safetyText}>
            Only signal people you can see.{"\n"}Designed for social environments.
          </Text>
        </View>

        {/* ========== SECTION 8: FOOTER ========== */}
        <View style={styles.footer}>
          <View style={styles.footerLinks}>
            <Pressable onPress={() => openLink("/privacy-policy")}>
              <Text style={styles.footerLink}>Privacy</Text>
            </Pressable>
            <Text style={styles.footerDot}> </Text>
            <Pressable onPress={() => openLink("/terms")}>
              <Text style={styles.footerLink}>Terms</Text>
            </Pressable>
            <Text style={styles.footerDot}> </Text>
            <Pressable onPress={() => openLink("/community-safety")}>
              <Text style={styles.footerLink}>Contact</Text>
            </Pressable>
            <Text style={styles.footerDot}> </Text>
            <Pressable onPress={handleRestore}>
              <Text style={styles.footerLink}>Restore Purchases</Text>
            </Pressable>
          </View>

          <View style={styles.footerBottom}>
            <Pressable
              onPress={() => router.push("/(tabs)/shop")}
              style={({ pressed }) => [styles.footerIconBtn, { opacity: pressed ? 0.6 : 1 }]}
              testID="button-shop"
            >
              <Ionicons name="cart-outline" size={18} color={Colors.dark.textMuted} />
            </Pressable>
            <Pressable
              onPress={() => router.push("/settings")}
              style={({ pressed }) => [styles.footerIconBtn, { opacity: pressed ? 0.6 : 1 }]}
              testID="button-settings"
            >
              <Ionicons name="settings-outline" size={18} color={Colors.dark.textMuted} />
            </Pressable>
            <Pressable
              onPress={async () => {
                await logout();
                router.replace("/");
              }}
              style={({ pressed }) => [styles.footerIconBtn, { opacity: pressed ? 0.6 : 1 }]}
              testID="button-logout"
            >
              <Ionicons name="log-out-outline" size={18} color={Colors.dark.textMuted} />
            </Pressable>
          </View>

          <Text style={styles.footerVersion}>PurpleFlirt v1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },

  heroSection: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  heroLampWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    overflow: "hidden",
    borderRadius: 20,
  },
  heroContent: {
    alignItems: "center",
    gap: 12,
  },
  heroTitle: {
    fontSize: 28,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    letterSpacing: 2,
    textAlign: "center",
  },
  heroSub: {
    fontSize: 15,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 36,
    paddingVertical: 16,
    backgroundColor: Colors.dark.magenta,
    borderRadius: 16,
    marginTop: 8,
  },
  heroCtaText: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  heroSecondary: {
    paddingVertical: 8,
  },
  heroSecondaryText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
    textDecorationLine: "underline",
  },

  section: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    marginBottom: 16,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  sectionDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    marginTop: 16,
  },

  signalIconRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 32,
  },
  signalIconItem: {
    alignItems: "center",
    gap: 8,
  },
  signalIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  signalIconLabel: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    letterSpacing: 1,
  },

  stepsCard: {
    backgroundColor: Colors.dark.surface,
    borderRadius: 16,
    padding: 20,
    gap: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  stepText: {
    fontSize: 15,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
    flex: 1,
  },
  tagline: {
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.purpleLight,
    textAlign: "center",
    marginTop: 20,
  },

  findPreview: {
    height: 90,
    backgroundColor: "rgba(34, 211, 238, 0.05)",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.15)",
  },
  blurredCards: {
    flexDirection: "row",
    position: "relative",
    height: "100%",
    paddingLeft: 20,
    paddingTop: 12,
  },
  blurCard: {
    position: "absolute",
    top: 12,
    width: 60,
    height: 65,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 10,
    padding: 8,
    gap: 6,
  },
  blurAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  blurLine: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  findDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    marginBottom: 12,
  },

  lockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  lockText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textMuted,
  },

  featureBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  featureBtnText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
  },

  partySection: {
    backgroundColor: "rgba(255, 140, 0, 0.04)",
  },
  partyPreview: {
    height: 80,
    backgroundColor: "rgba(255, 140, 0, 0.06)",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 140, 0, 0.15)",
  },
  partyDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    marginBottom: 12,
  },
  shopSection: {
    backgroundColor: "rgba(224, 64, 160, 0.04)",
  },
  shopPreview: {
    backgroundColor: "rgba(224, 64, 160, 0.06)",
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(224, 64, 160, 0.15)",
    alignItems: "center",
    gap: 12,
  },
  shopLampRow: {
    flexDirection: "row" as const,
    gap: 16,
    justifyContent: "center",
  },
  shopLampDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  shopTagRow: {
    flexDirection: "row" as const,
    gap: 8,
  },
  shopTag: {
    backgroundColor: "rgba(255, 140, 0, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  shopTagText: {
    fontSize: 9,
    fontFamily: "Poppins_700Bold",
    color: "#ff8c00",
    letterSpacing: 0.5,
  },
  shopDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    marginBottom: 12,
  },
  emergencySection: {
    backgroundColor: "rgba(239, 68, 68, 0.04)",
  },
  emergencyPreview: {
    backgroundColor: "rgba(239, 68, 68, 0.06)",
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.15)",
    flexDirection: "row" as const,
    alignItems: "center",
    gap: 20,
  },
  emergencyShield: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  emergencyShieldText: {
    fontSize: 11,
    fontFamily: "Poppins_700Bold",
    color: "#ef4444",
    marginTop: 2,
  },
  emergencySteps: {
    flex: 1,
    gap: 4,
  },
  emergencyStep: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
  },
  emergencyDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    marginBottom: 12,
  },
  verifiedSection: {
    backgroundColor: "rgba(29, 155, 240, 0.04)",
  },
  verifiedPreview: {
    backgroundColor: "rgba(29, 155, 240, 0.06)",
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(29, 155, 240, 0.15)",
    gap: 12,
  },
  verifiedBadgeRow: {
    flexDirection: "row" as const,
    alignItems: "center",
    gap: 6,
  },
  verifiedExampleName: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  verifiedPerks: {
    gap: 6,
  },
  verifiedPerk: {
    flexDirection: "row" as const,
    alignItems: "center",
    gap: 8,
  },
  verifiedPerkText: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
  },
  verifiedDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    marginBottom: 12,
  },

  premiumSection: {
    backgroundColor: "rgba(168, 85, 247, 0.04)",
  },
  premiumFeatures: {
    gap: 14,
    marginBottom: 20,
  },
  premiumFeatureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  premiumFeatureText: {
    fontSize: 15,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  premiumCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    backgroundColor: Colors.dark.magenta,
    borderRadius: 14,
  },
  premiumCtaText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },

  safetySection: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 24,
    marginVertical: 20,
    padding: 16,
    backgroundColor: "rgba(34, 197, 94, 0.06)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.15)",
  },
  safetyText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 20,
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: "center",
    gap: 16,
  },
  footerLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 4,
  },
  footerLink: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  footerDot: {
    fontSize: 13,
    color: Colors.dark.textMuted,
  },
  footerBottom: {
    flexDirection: "row",
    gap: 16,
  },
  footerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    justifyContent: "center",
  },
  footerVersion: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    opacity: 0.5,
  },
});
