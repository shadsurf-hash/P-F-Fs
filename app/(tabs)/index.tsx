import React, { useState, useEffect } from "react";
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
import { APP_NAME } from "@/constants/brand";
import { useAuth } from "@/contexts/AuthContext";
import { useFindPass } from "@/contexts/FindPassContext";
import { useSubscription } from "@/lib/revenuecat";
import { openWebPath } from "@/lib/links";
import { showAppAlert } from "@/components/AppAlert";

const isNative = Platform.OS !== "web";

function FloatingSignal({ icon, color, delay }: { icon: string; color: string; delay: number }) {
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
    opacity: interpolate(float.value, [0, 0.5, 1], [0.7, 1, 0.7]),
  }));
  return (
    <Animated.View style={[styles.partyPreviewIcon, style]}>
      <Ionicons name={icon as any} size={24} color={color} />
    </Animated.View>
  );
}

function GlowDot({ color, delay }: { color: string; delay: number }) {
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
    opacity: interpolate(pulse.value, [0, 1], [0.45, 1]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.9, 1.15]) }],
  }));
  return (
    <Animated.View style={[styles.findPreviewDot, { backgroundColor: color }, style]} />
  );
}

function openLink(path: string) {
  openWebPath(path);
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { logout, isVerified, username } = useAuth();
  const { isVerifiedPurchased, isSubscribed, restore } = useSubscription();
  const { hasAccess, setShowPremiumGate, setPremiumGateFeature, setShowVerifiedGate } = useFindPass();
  const userIsVerified = isVerified || isVerifiedPurchased;
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { fontScale, height: windowHeight } = useWindowDimensions();
  const stepDotSize = Math.round(32 * Math.max(fontScale, 1));
  const heroLampHeight = Math.round(Math.min(268, Math.max(210, windowHeight * 0.28)));

  const handleStartFlirting = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    router.push("/signal-mode");
  };

  const handleHomeSignal = (signal: "flirt" | "go" | "maybe") => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: "/signal-mode", params: { signal } });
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
    router.push("/(tabs)/shop");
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
      showAppAlert("Restore Purchases", "Your purchases have been checked.");
    } catch {
      showAppAlert("Error", "Could not restore purchases.");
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
        <View style={[styles.heroSection, { paddingTop: topPad + 12 }]}>
          <View style={styles.heroLampWrap}>
            <LavaLamp availableHeight={heroLampHeight} />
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
            <Pressable
              testID="home-signal-flirt"
              accessibilityRole="button"
              accessibilityLabel="Send a FLIRT signal"
              onPress={() => handleHomeSignal("flirt")}
              style={({ pressed }) => [styles.signalIconItem, { opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={[styles.signalIconCircle, { backgroundColor: "rgba(168, 85, 247, 0.2)", borderColor: "rgba(168, 85, 247, 0.5)" }]}>
                <Ionicons name="heart" size={28} color="#a855f7" />
              </View>
              <Text style={[styles.signalIconLabel, { color: "#a855f7" }]}>FLIRT</Text>
            </Pressable>
            <Pressable
              testID="home-signal-go"
              accessibilityRole="button"
              accessibilityLabel="Send a GO signal"
              onPress={() => handleHomeSignal("go")}
              style={({ pressed }) => [styles.signalIconItem, { opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={[styles.signalIconCircle, { backgroundColor: "rgba(132, 204, 22, 0.2)", borderColor: "rgba(132, 204, 22, 0.5)" }]}>
                <Ionicons name="flash" size={28} color="#84cc16" />
              </View>
              <Text style={[styles.signalIconLabel, { color: "#84cc16" }]}>GO</Text>
            </Pressable>
            <Pressable
              testID="home-signal-maybe"
              accessibilityRole="button"
              accessibilityLabel="Send a MAYBE signal"
              onPress={() => handleHomeSignal("maybe")}
              style={({ pressed }) => [styles.signalIconItem, { opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={[styles.signalIconCircle, { backgroundColor: "rgba(250, 204, 21, 0.2)", borderColor: "rgba(250, 204, 21, 0.5)" }]}>
                <Ionicons name="help-circle" size={28} color="#facc15" />
              </View>
              <Text style={[styles.signalIconLabel, { color: "#facc15" }]}>MAYBE</Text>
            </Pressable>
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
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.tagline}>No chat. No pressure.</Text>
        </View>

        {/* ========== SECTION 4: FIND (PREMIUM TEASER) ========== */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionTitleIcon}>
              <Ionicons name="diamond" size={20} color="#22d3ee" />
            </View>
            <Text style={styles.sectionTitleInRow}>Find Nearby</Text>
          </View>

          <View style={styles.findPreview} testID="find-preview">
            <View style={styles.blurredCards}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={[styles.blurCard, { left: i * 70, opacity: 0.6 - i * 0.15 }]}>
                  <View style={styles.blurAvatar} />
                  <View style={[styles.blurLine, { width: 50 }]} />
                  <View style={[styles.blurLine, { width: 30 }]} />
                </View>
              ))}
            </View>
            <View style={styles.findPreviewDots} testID="find-preview-dots">
              <GlowDot color="#a855f7" delay={0} />
              <GlowDot color="#22d3ee" delay={500} />
              <GlowDot color="#e040a0" delay={1000} />
            </View>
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
            <View style={styles.sectionTitleIcon}>
              <Ionicons name="flame" size={20} color="#ff8c00" />
            </View>
            <Text style={[styles.sectionTitleInRow, { color: "#ff8c00" }]}>LAVA Party Mode</Text>
          </View>

          <View style={styles.partyPreview} testID="party-preview-icons">
            <FloatingSignal icon="heart" color="#a855f7" delay={0} />
            <FloatingSignal icon="flash" color="#84cc16" delay={300} />
            <FloatingSignal icon="flame" color="#ff6b35" delay={600} />
            <FloatingSignal icon="eye" color="#f472b6" delay={900} />
            <FloatingSignal icon="heart" color="#e040a0" delay={200} />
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
            <View style={styles.sectionTitleIcon}>
              <Ionicons name="cart" size={20} color="#e040a0" />
            </View>
            <Text style={[styles.sectionTitleInRow, { color: "#e040a0" }]}>Lava Shop</Text>
          </View>

          <View style={styles.shopPreview}>
            <View style={styles.shopLampRow}>
              <View style={[styles.shopLampDot, { backgroundColor: "#ff4500" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#7b68ee" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#ff1493" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#00ced1" }]} />
              <View style={[styles.shopLampDot, { backgroundColor: "#e8a0bf" }]} />
            </View>
            <View style={styles.shopTagRow} testID="shop-preview-chips">
              <View style={styles.shopTag}><Text style={styles.shopTagText}>RETRO</Text></View>
              <View style={[styles.shopTag, { backgroundColor: "rgba(0,188,212,0.15)" }]}><Text style={[styles.shopTagText, { color: "#00bcd4" }]}>MODERN</Text></View>
              <View style={[styles.shopTag, { backgroundColor: "rgba(255,193,7,0.15)" }]}><Text style={[styles.shopTagText, { color: "#ffc107" }]}>TOP RATED</Text></View>
            </View>
          </View>

          <Text style={styles.shopDesc}>Browse real lava lamps</Text>

          <Pressable
            onPress={handleLavaShop}
            style={({ pressed }) => [
              styles.featureBtn,
              { backgroundColor: "#e040a0" },
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
            testID="button-lava-shop"
          >
            <Text style={[styles.featureBtnText, { color: "#fff" }]}>
              Browse Lava Shop
            </Text>
          </Pressable>
        </View>

        <View style={[styles.section, styles.emergencySection]}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionTitleIcon}>
              <Ionicons name="shield-checkmark" size={20} color="#4ade80" />
            </View>
            <Text style={[styles.sectionTitleInRow, { color: "#4ade80" }]}>Safety tips</Text>
          </View>
          <Text style={styles.emergencyDesc}>Only signal people you can see. Meet in public places. You can block or report someone from Find and Party.</Text>
          <Pressable onPress={() => openLink("/community-safety")} style={styles.featureBtn}>
            <Text style={[styles.featureBtnText, { color: "#4ade80" }]}>Read community safety</Text>
          </Pressable>
        </View>

        {/* ========== SECTION 5D: GET VERIFIED ========== */}
        <View style={[styles.section, styles.verifiedSection]}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionTitleIcon}>
              <Ionicons name="checkmark-circle" size={20} color="#1d9bf0" />
            </View>
            <Text style={[styles.sectionTitleInRow, { color: "#1d9bf0" }]}>Supporter badge</Text>
          </View>

          <View style={styles.verifiedPreview}>
            <View style={styles.verifiedBadgeRow}>
              <Text style={styles.verifiedExampleName} testID="home-supporter-username">{username}</Text>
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
              {userIsVerified ? "Badge active" : "Get the badge"}
            </Text>
          </Pressable>
        </View>

        {/* ========== SECTION 6: PREMIUM ========== */}
        {!isSubscribed && (
          <View style={[styles.section, styles.premiumSection]}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionTitleIcon}>
                <Ionicons name="diamond" size={20} color="#a855f7" />
              </View>
              <Text style={[styles.sectionTitleInRow, { color: "#a855f7" }]}>Go Premium</Text>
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
              style={({ pressed }) => [styles.footerAction, { opacity: pressed ? 0.6 : 1 }]}
              testID="button-shop"
              accessibilityRole="button"
              accessibilityLabel="Shop"
            >
              <View style={styles.footerIconBtn}>
                <Ionicons name="cart-outline" size={18} color={Colors.dark.textMuted} />
              </View>
              <Text style={styles.footerActionLabel}>Shop</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/settings")}
              style={({ pressed }) => [styles.footerAction, { opacity: pressed ? 0.6 : 1 }]}
              testID="button-settings"
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <View style={styles.footerIconBtn}>
                <Ionicons name="settings-outline" size={18} color={Colors.dark.textMuted} />
              </View>
              <Text style={styles.footerActionLabel}>Settings</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                showAppAlert("Log out", "Are you sure you want to log out?", [
                  { text: "Cancel", style: "cancel", testID: "logout-cancel" },
                  {
                    text: "Log out",
                    style: "destructive",
                    testID: "logout-confirm",
                    loadingText: "Logging out...",
                    onPress: async () => {
                      await logout();
                      if (router.canDismiss()) router.dismissTo("/login");
                      else router.replace("/login");
                    },
                  },
                ]);
              }}
              style={({ pressed }) => [styles.footerAction, { opacity: pressed ? 0.6 : 1 }]}
              testID="button-logout"
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <View style={styles.footerIconBtn}>
                <Ionicons name="log-out-outline" size={18} color={Colors.dark.textMuted} />
              </View>
              <Text style={styles.footerActionLabel}>Log out</Text>
            </Pressable>
          </View>

          <Text style={styles.footerVersion}>{APP_NAME} v1.0.0</Text>
        </View>
      </ScrollView>
      <View pointerEvents="none" style={[styles.topSafeArea, { height: topPad }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  topSafeArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.dark.background,
  },

  heroSection: {
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  heroLampWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 18,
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
    lineHeight: 28,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    marginBottom: 16,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : null),
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  sectionTitleIcon: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitleInRow: {
    flexShrink: 1,
    fontSize: 22,
    lineHeight: 28,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    marginBottom: 0,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : null),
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
    lineHeight: 18,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
    includeFontPadding: false,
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
    flexDirection: "row",
    alignItems: "center",
  },
  blurredCards: {
    flexDirection: "row",
    position: "relative",
    height: "100%",
    width: 200,
    paddingLeft: 20,
    paddingTop: 12,
  },
  findPreviewDots: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingHorizontal: 12,
  },
  findPreviewDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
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
    alignSelf: "flex-start",
    gap: 6,
    marginBottom: 12,
  },
  lockText: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textMuted,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : null),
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
    minHeight: 72,
    backgroundColor: "rgba(255, 140, 0, 0.06)",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 140, 0, 0.15)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  partyPreviewIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minHeight: 28,
    justifyContent: "center",
  },
  shopTagText: {
    fontSize: 12,
    lineHeight: 16,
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
    lineHeight: 16,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : null),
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
    lineHeight: 20,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : null),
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
    lineHeight: 22,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : null),
  },

  safetySection: {
    flexDirection: "row",
    alignItems: "center",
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
    gap: 20,
  },
  footerAction: {
    alignItems: "center",
    gap: 6,
    minWidth: 64,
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
  footerActionLabel: {
    fontSize: 11,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  footerVersion: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    opacity: 0.5,
  },
});
