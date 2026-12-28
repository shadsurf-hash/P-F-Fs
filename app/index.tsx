import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Dimensions,
  Image,
  Modal,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { APP_NAME } from "@/constants/brand";
import { apiJson } from "@/lib/api";
import { openWebPath } from "@/lib/links";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const isNative = Platform.OS !== "web";
const s = (web: number, native: number) => (isNative ? native : web);


function FeatureCard({
  icon,
  iconColor,
  title,
  description,
}: {
  icon: string;
  iconColor: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.featureCard}>
      <Ionicons name={icon as any} size={s(18, 13)} color={iconColor} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureTitle}>{title}</Text>
      <Text numberOfLines={2} adjustsFontSizeToFit style={styles.featureDesc}>{description}</Text>
    </View>
  );
}

function SignalPreview({
  color,
  label,
  iconElement,
}: {
  color: string;
  label: string;
  iconElement: React.ReactNode;
}) {
  return (
    <View style={styles.signalPreviewWrap}>
      <View style={[styles.signalPreviewIcon, { borderColor: `${color}55`, backgroundColor: `${color}20` }]}>
        {iconElement}
      </View>
      <Text
        style={[styles.signalPreviewLabel, { color }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {label}
      </Text>
    </View>
  );
}

const LANDING_LAMPS = [
  { name: "Ember Glow", price: "$73.62", imageKey: "ember", color: "#ff4500", style: "RETRO" as const, image: require("@/assets/images/lamp-ember-glow.png"), desc: "Classic red-orange lava with warm tones" },
  { name: "Violet Storm", price: "$66.55", imageKey: "violet", color: "#7b68ee", style: "MODERN" as const, image: require("@/assets/images/lamp-violet-storm.png"), desc: "Cool blue-violet tones with cyan liquid" },
  { name: "Neon Pulse", price: "$35.24", imageKey: "neon", color: "#ff1493", style: "MODERN" as const, image: require("@/assets/images/lamp-neon-pulse.png"), desc: "Hot pink with electric magenta flow" },
];

export default function LandingScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const headerPadTop = topPad + 8;
  const headerPadLeft = Math.max(insets.left, 16);
  const headerPadRight = Math.max(insets.right, 16);
  const menuPanelTop = headerPadTop + 44 + 8;
  const [stickyBtnHeight, setStickyBtnHeight] = useState(s(18, 16) + s(16, 14) * 2 + 12);
  const stickyClearance = bottomPad + 12 + stickyBtnHeight + 20;
  const shopSectionY = useRef(0);
  const [previewLamp, setPreviewLamp] = React.useState<typeof LANDING_LAMPS[0] | null>(null);
  const [landingLamps, setLandingLamps] = useState(LANDING_LAMPS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCount, setActiveCount] = useState(Math.floor(Math.random() * 23) + 8);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveCount((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2;
        return Math.max(8, Math.min(30, prev + delta));
      });
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    apiJson<{ products: { imageKey: string; price?: string }[] }>("/shop/products")
      .then((data) => {
        const prices = new Map((data.products ?? []).filter((product) => product.price).map((product) => [product.imageKey, product.price as string]));
        if (!prices.size) return;
        setLandingLamps((current) => current.map((lamp) => ({ ...lamp, price: prices.get(lamp.imageKey) || lamp.price })));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const handleTrySignals = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push("/login");
  };

  const handleBrowseShop = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.push("/shop");
  };

  const handleLampTap = (lamp: typeof LANDING_LAMPS[0]) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setPreviewLamp(lamp);
  };

  const toggleMenu = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setMenuOpen((open) => !open);
  };

  const closeMenu = () => setMenuOpen(false);

  const openFromMenu = (path: "/login" | "/how-it-works" | "/shop") => {
    closeMenu();
    router.push(path);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={{ flex: 1, marginBottom: stickyClearance }}>
        <View
          style={[
            styles.header,
            {
              paddingTop: headerPadTop,
              paddingLeft: headerPadLeft,
              paddingRight: headerPadRight,
            },
          ]}
        >
          <View style={styles.logoRow}>
            <View style={styles.trafficDots}>
              <View style={[styles.tDot, { backgroundColor: "#ef4444" }]} />
              <View style={[styles.tDot, { backgroundColor: "#facc15" }]} />
              <View style={[styles.tDot, { backgroundColor: "#84cc16" }]} />
            </View>
            <Text style={styles.logoText}>{APP_NAME}</Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              style={styles.menuButton}
              onPress={toggleMenu}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={menuOpen ? "Close menu" : "Open menu"}
              accessibilityState={{ expanded: menuOpen }}
              testID="landing-menu-button"
            >
              <Ionicons
                name={menuOpen ? "close" : "menu"}
                size={24}
                color={Colors.dark.text}
              />
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: 8, paddingBottom: 24 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        <Pressable
          style={({ pressed }) => [styles.startFlirtingBtn, { opacity: pressed ? 0.85 : 1 }]}
          onPress={() => router.push("/login")}
          testID="landing-start-flirting"
        >
          <Text style={styles.startFlirtingText}>🔥 Start Flirting — Open Lava Lamp</Text>
        </Pressable>

        <View style={styles.heroSection}>
          <Image
            source={require("@/assets/images/lamp-neon-pulse.png")}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.heroLabelRow}>
            <Ionicons name="flame" size={s(12, 9)} color="#ff1493" />
            <Text style={styles.heroLabel}>Neon Pulse</Text>
          </View>
        </View>

        <Pressable
          onPress={handleBrowseShop}
          style={({ pressed }) => [
            styles.browseButton,
            { opacity: pressed ? 0.8 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Browse Shop"
          testID="landing-browse-shop"
        >
          <Ionicons name="grid" size={s(14, 11)} color={Colors.dark.textSecondary} />
          <Text style={styles.browseText}>Browse Shop</Text>
          <Ionicons name="chevron-forward" size={s(12, 9)} color={Colors.dark.textMuted} />
        </Pressable>

        <View style={styles.titleSection}>
          <Text style={styles.mainTitle}>
            {APP_NAME}
          </Text>
          <Text style={styles.tagline}>LAVA LAMP LOVE</Text>
          <Text style={styles.description}>
            Express interest with color signals and visual flashes.{"\n"}No swiping. No messages. Just real-life interactions.
          </Text>
        </View>

        <View style={styles.signalsSection}>
          <View style={styles.signalsSectionHeader}>
            <View style={styles.trafficDotsMini}>
              <View style={[styles.tDotMini, { backgroundColor: "#ef4444" }]} />
              <View style={[styles.tDotMini, { backgroundColor: "#facc15" }]} />
              <View style={[styles.tDotMini, { backgroundColor: "#84cc16" }]} />
            </View>
            <Text style={styles.sectionTitle}>
              Signal icons
            </Text>
          </View>
          <Text style={styles.sectionSubtitle}>
            Tap a signal on the lamp screen to send your vibe. Flirt with signals!
          </Text>
          <View style={styles.signalGrid}>
            <SignalPreview
              color="#84cc16"
              label="⚡ GO"
              iconElement={<Ionicons name="flash" size={22} color="#84cc16" />}
            />
            <SignalPreview
              color="#facc15"
              label="❓ MAYBE"
              iconElement={<Ionicons name="help-circle" size={22} color="#facc15" />}
            />
            <SignalPreview
              color="#ef4444"
              label="✋ STOP"
              iconElement={<Ionicons name="hand-left" size={22} color="#ef4444" />}
            />
            <SignalPreview
              color="#a855f7"
              label="💜 FLIRT"
              iconElement={<Ionicons name="heart" size={22} color="#a855f7" />}
            />
            <SignalPreview
              color="#ff6b35"
              label="🔥 LAVA"
              iconElement={<Ionicons name="flame" size={22} color="#ff6b35" />}
            />
            <SignalPreview
              color="#f472b6"
              label="😉 WINK"
              iconElement={<Ionicons name="eye" size={22} color="#f472b6" />}
            />
            <SignalPreview
              color="#fb923c"
              label="⚡ FLASH"
              iconElement={<Ionicons name="flash" size={22} color="#fb923c" />}
            />
            <SignalPreview
              color="#ff8c00"
              label="🎉 PARTY"
              iconElement={<Ionicons name="people" size={22} color="#ff8c00" />}
            />
            <SignalPreview
              color="#22d3ee"
              label="📍 FIND"
              iconElement={<Ionicons name="location" size={22} color="#22d3ee" />}
            />
          </View>
        </View>

        <View style={styles.profilesSection}>
          <View style={styles.profilesSectionHeader}>
            <Ionicons name="flash" size={s(16, 11)} color={Colors.dark.purpleLight} />
            <Text style={styles.sectionTitle}>
              How It <Text style={{ color: Colors.dark.purpleLight }}>Works</Text>
            </Text>
          </View>
          <Text style={styles.sectionTitle}>
            {APP_NAME}
          </Text>
          <Text style={styles.sectionSubtitle}>
            See someone? Tap a signal. They see your screen glow. No words needed.
          </Text>

          <View style={styles.howItWorksSteps}>
            <View style={styles.howItWorksStep}>
              <View style={[styles.howItWorksIcon, { backgroundColor: "rgba(34, 197, 94, 0.15)" }]}>
                <Ionicons name="eye-outline" size={s(20, 15)} color="#22c55e" />
              </View>
              <Text style={styles.howItWorksTitle}>See someone you like</Text>
            </View>
            <View style={styles.howItWorksStep}>
              <View style={[styles.howItWorksIcon, { backgroundColor: "rgba(168, 85, 247, 0.15)" }]}>
                <Ionicons name="flash" size={s(20, 15)} color="#a855f7" />
              </View>
              <Text style={styles.howItWorksTitle}>Tap a signal</Text>
            </View>
            <View style={styles.howItWorksStep}>
              <View style={[styles.howItWorksIcon, { backgroundColor: "rgba(234, 179, 8, 0.15)" }]}>
                <Ionicons name="heart-outline" size={s(20, 15)} color="#eab308" />
              </View>
              <Text style={styles.howItWorksTitle}>They see your signal glow</Text>
            </View>
          </View>
        </View>

        <View style={styles.flashChatSection}>
          <View style={styles.fcHeader}>
            <Ionicons name="sparkles" size={s(16, 12)} color="#ff8c00" />
            <Text style={styles.fcTitle}>FLASHsignal</Text>
            <View style={styles.fcDots}>
              <View style={[styles.fcDot, { backgroundColor: "#e74c3c" }]} />
              <View style={[styles.fcDot, { backgroundColor: "#d4a017" }]} />
              <View style={[styles.fcDot, { backgroundColor: "#4caf50" }]} />
            </View>
          </View>
          <Text style={styles.fcDesc}>
            Send prearranged colour codes to friends. Tap and release — morse code style, line of sight.
          </Text>
        </View>

        <View style={styles.featuresGrid}>
          <FeatureCard
            icon="heart-circle"
            iconColor="#c084fc"
            title="Visual Flirting"
            description="Express interest with traffic light signals"
          />
          <FeatureCard
            icon="flash"
            iconColor="#ff8c00"
            title="FLASHsignal"
            description="Signal-coded messaging"
          />
        </View>

        <View style={styles.premiumHeaderRow}>
          <Ionicons name="diamond" size={s(16, 12)} color="#facc15" />
          <Text style={styles.premiumHeaderText}>Subscribe to Premium</Text>
          <Animated.View style={[styles.liveCounter, { transform: [{ scale: pulseAnim }] }]}>
            <Text style={styles.liveCounterText}>🔥 {activeCount} signalling now</Text>
          </Animated.View>
        </View>

        <View style={styles.findPremiumSection}>
          <View style={styles.findPremiumHeader}>
            <Ionicons name="location" size={s(16, 12)} color="#22d3ee" />
            <Text style={styles.findPremiumTitle}>Find</Text>
            <View style={styles.premiumBadgeGlow}>
              <Ionicons name="lock-closed" size={s(10, 8)} color="#facc15" />
              <Text style={styles.partyPremiumBadgeText}>Premium</Text>
            </View>
          </View>
          <Text style={styles.findPremiumDesc}>
            Who's signalling around you? See active users nearby.
          </Text>
        </View>

        <View style={styles.partyModeSection}>
          <View style={styles.partyModeHeader}>
            <Ionicons name="flame" size={s(18, 14)} color="#ff8c00" />
            <Text style={styles.partyModeTitle}>LAVA Party Mode</Text>
            <View style={styles.premiumBadgeGlow}>
              <Ionicons name="lock-closed" size={s(10, 8)} color="#facc15" />
              <Text style={styles.partyPremiumBadgeText}>Premium</Text>
            </View>
          </View>
          <Text style={styles.partyModeTagline}>
            Live signal rooms. No messages. Just vibes.
          </Text>

          <View style={styles.partyEntryPreview}>
            <View style={styles.partyEntryBtn}>
              <Text style={styles.partyEntryEmoji}>🎉</Text>
              <Text style={styles.partyEntryLabel}>Join Nearby Party</Text>
            </View>
            <View style={styles.partyEntryBtn}>
              <Text style={styles.partyEntryEmoji}>🔑</Text>
              <Text style={styles.partyEntryLabel}>Enter Party Code</Text>
            </View>
            <View style={styles.partyEntryBtn}>
              <Text style={styles.partyEntryEmoji}>✨</Text>
              <Text style={styles.partyEntryLabel}>Create Party</Text>
            </View>
          </View>

          <View style={styles.partyModeFeatures}>
            <View style={styles.partyFeature}>
              <Text style={styles.partyFeatureEmoji}>💜</Text>
              <Text style={styles.partyFeatureText}>Send signals & flash colours</Text>
            </View>
            <View style={styles.partyFeature}>
              <Text style={styles.partyFeatureEmoji}>⚡</Text>
              <Text style={styles.partyFeatureText}>Signals pulse across the room</Text>
            </View>
            <View style={styles.partyFeature}>
              <Text style={styles.partyFeatureEmoji}>🚦</Text>
              <Text style={styles.partyFeatureText}>See live signals from others</Text>
            </View>
          </View>
        </View>

        <View style={styles.sosSection}>
          <View style={styles.sosHeader}>
            <Ionicons name="shield-checkmark" size={s(16, 12)} color="#4ade80" />
            <Text style={styles.sosTitle}>Safety tips</Text>
          </View>
          <Text style={styles.sosBody}>
            Only signal people you can see. Meet in public. Block or report from Find and Party.
          </Text>
        </View>

        <View style={styles.verifiedSection}>
          <View style={styles.verifiedSectionHeader}>
            <Ionicons name="checkmark-circle" size={s(16, 12)} color="#1d9bf0" />
            <Text style={styles.verifiedSectionTitle}>Supporter badge</Text>
            <View style={styles.premiumBadgeGlow}>
              <Ionicons name="lock-closed" size={s(10, 8)} color="#facc15" />
              <Text style={styles.sosBadgeText}>Premium</Text>
            </View>
          </View>
          <Text style={styles.verifiedSectionBody}>
            A supporter badge on the map and in parties. It is not an identity check.
          </Text>
        </View>

        <View style={styles.staySafeSection}>
          <View style={styles.staySafeHeader}>
            <Ionicons name="shield-checkmark" size={s(16, 12)} color="#4ade80" />
            <Text style={styles.staySafeTitle}>Stay Safe</Text>
          </View>
          <Text style={styles.staySafeBody}>
            Use the lamp in social settings — cafes, events, festivals. If a signal feels unwelcome, stop and move on.
          </Text>
        </View>

        <View
          style={styles.shopPreview}
          onLayout={(e) => { shopSectionY.current = e.nativeEvent.layout.y; }}
        >
          <View style={styles.shopTitleRow}>
            <Text style={styles.sectionTitle}>
              Shop <Text style={{ color: Colors.dark.magenta }}>Real Lava Lamps</Text>
            </Text>
          </View>
          <Text style={styles.sectionSubtitle}>
            Bring the glow home. Tap any lamp to preview.
          </Text>
          <View style={styles.shopCards}>
            {landingLamps.map((lamp) => (
              <Pressable
                key={lamp.name}
                onPress={() => handleLampTap(lamp)}
                style={({ pressed }) => [
                  styles.shopCard,
                  { borderColor: `${lamp.color}30`, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <View style={[styles.shopCardImage, { backgroundColor: `${lamp.color}10` }]}>
                  <Image source={lamp.image} style={styles.shopCardImg} resizeMode="cover" />
                  <View style={[styles.shopBadge, { backgroundColor: lamp.style === "MODERN" ? "#00bcd4" : "#ff8c00" }]}>
                    <Text style={styles.shopBadgeText}>{lamp.style}</Text>
                  </View>
                </View>
                <Text style={styles.shopCardName}>{lamp.name}</Text>
                <Text style={styles.shopCardPrice}>{lamp.price}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.ctaSection}>
          <Text style={styles.ctaText}>
            Ready to make connections today.
          </Text>
          <Text style={styles.ctaSubtext}>
            Let your love light shine!
          </Text>
          <Pressable
            onPress={handleTrySignals}
            style={({ pressed }) => [
              styles.ctaButton,
              { transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <Text style={styles.ctaButtonText}>Try Signals Free</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerLogo}>
            <Ionicons name="flash" size={s(14, 10)} color={Colors.dark.purpleLight} />
            <Text style={styles.footerLogoText}>Lava Lamp Love</Text>
          </View>
          <Text style={styles.footerDesc}>
            Connect with people nearby using visual signals.
          </Text>
          <View style={styles.footerLinksGrid}>
            {([
              ["Privacy Policy", "/privacy-policy"],
              ["Terms of Service", "/terms"],
              ["User Safety", "/user-safety"],
              ["Community Safety", "/community-safety"],
            ] as [string, string][]).map(([label, path]) => (
              <Pressable
                key={path}
                style={styles.footerLinkBtn}
                onPress={() => openWebPath(path)}
              >
                <Text style={styles.footerLink}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.footerCopyright}>{"\u00A9"} 2026 Lava Lamp Love. All rights reserved.</Text>
        </View>
        </ScrollView>
      </View>

      <Pressable
        onPress={() => router.push("/login")}
        onLayout={(e) => {
          const nextHeight = e.nativeEvent.layout.height;
          setStickyBtnHeight((prev) => (Math.abs(prev - nextHeight) < 0.5 ? prev : nextHeight));
        }}
        style={({ pressed }) => [
          styles.fixedBottomBtn,
          { bottom: bottomPad + 12, opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        ]}
        testID="button-fixed-start-flirting"
      >
        <Text style={styles.fixedBottomBtnText}>💜 Start Flirting</Text>
      </Pressable>

      {menuOpen ? (
        <Pressable style={styles.headerPanelOverlay} onPress={closeMenu}>
          <View style={[styles.headerPanel, { top: menuPanelTop, right: headerPadRight }]}>
            <View style={styles.headerPanelBody}>
              <Pressable style={styles.headerMenuItem} onPress={() => openFromMenu("/login")} testID="landing-menu-start-flirting">
                <Ionicons name="flame" size={18} color={Colors.dark.purpleLight} />
                <Text style={styles.headerMenuText}>Start Flirting</Text>
              </Pressable>
              <Pressable style={styles.headerMenuItem} onPress={() => openFromMenu("/how-it-works")} testID="landing-menu-how-it-works">
                <Ionicons name="help-circle-outline" size={18} color={Colors.dark.textSecondary} />
                <Text style={styles.headerMenuText}>How it works</Text>
              </Pressable>
              <Pressable style={styles.headerMenuItem} onPress={() => openFromMenu("/shop")} testID="landing-menu-browse-shop">
                <Ionicons name="grid-outline" size={18} color={Colors.dark.textSecondary} />
                <Text style={styles.headerMenuText}>Browse Shop</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      ) : null}

      <Modal
        visible={!!previewLamp}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewLamp(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setPreviewLamp(null)}>
          <View style={styles.modalCard}>
            {previewLamp ? (
              <>
                <Image
                  source={previewLamp.image}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
                <View style={styles.modalInfo}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalName}>{previewLamp.name}</Text>
                    <View style={[styles.modalStyleBadge, { backgroundColor: previewLamp.style === "MODERN" ? "#00bcd4" : "#ff8c00" }]}>
                      <Text style={styles.modalStyleText}>{previewLamp.style}</Text>
                    </View>
                  </View>
                  <Text style={styles.modalDesc}>{previewLamp.desc}</Text>
                  <Text style={styles.modalPrice}>{previewLamp.price}</Text>
                  <Pressable
                    onPress={handleTrySignals}
                    style={({ pressed }) => [
                      styles.modalShopBtn,
                      { opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <Ionicons name="cart" size={s(16, 12)} color="#fff" />
                    <Text style={styles.modalShopText}>
                      View in Shop
                    </Text>
                  </Pressable>
                </View>
                <Pressable
                  onPress={() => setPreviewLamp(null)}
                  style={styles.modalClose}
                >
                  <Ionicons name="close" size={s(22, 16)} color="#fff" />
                </Pressable>
              </>
            ) : null}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  scrollContent: {
    paddingHorizontal: s(20, 16),
    paddingBottom: 80,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 8,
    backgroundColor: Colors.dark.background,
    zIndex: 30,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  trafficDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  logoText: {
    fontSize: 18,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    letterSpacing: 0.3,
  },
  logoHeart: {
    fontSize: s(14, 12),
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(8, 6),
  },
  menuButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerPanelOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 20,
  },
  headerPanel: {
    position: "absolute",
    minWidth: 210,
    maxWidth: 280,
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    overflow: "hidden",
  },
  headerPanelBody: {
    paddingVertical: 6,
  },
  headerMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerMenuText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  startFlirtingBtn: {
    marginBottom: s(16, 10),
    paddingVertical: s(14, 12),
    paddingHorizontal: s(24, 18),
    backgroundColor: Colors.dark.purpleLight,
    borderRadius: s(16, 12),
    alignSelf: "center",
    shadowColor: Colors.dark.purpleLight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  startFlirtingText: {
    fontSize: s(17, 15),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
    letterSpacing: 0.5,
  },
  heroSection: {
    alignItems: "center",
    marginBottom: s(12, 8),
    backgroundColor: Colors.dark.card,
    borderRadius: s(16, 12),
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.3)",
    overflow: "hidden",
  },
  heroImage: {
    width: "100%",
    height: s(220, 160),
    borderTopLeftRadius: s(16, 12),
    borderTopRightRadius: s(16, 12),
  },
  heroLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: s(8, 5),
    paddingHorizontal: s(12, 8),
  },
  heroLabel: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textSecondary,
  },
  browseButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(6, 4),
    paddingVertical: s(10, 7),
    borderRadius: s(10, 8),
    borderWidth: 1,
    borderColor: Colors.dark.border,
    backgroundColor: Colors.dark.card,
    marginBottom: s(20, 12),
  },
  browseText: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  titleSection: {
    alignItems: "center",
    marginBottom: s(20, 12),
  },
  mainTitle: {
    fontSize: s(22, 16),
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    textAlign: "center",
  },
  tagline: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textSecondary,
    letterSpacing: s(2, 1.5),
    marginTop: 2,
  },
  description: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    marginTop: s(8, 5),
    lineHeight: s(18, 15),
  },
  signalsSection: {
    marginBottom: s(20, 12),
  },
  sectionTitle: {
    fontSize: s(16, 12),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginBottom: s(12, 8),
  },
  signalsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(7, 5),
    marginBottom: 2,
  },
  trafficDotsMini: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(2, 2),
  },
  tDotMini: {
    width: s(6, 5),
    height: s(6, 5),
    borderRadius: s(3, 3),
  },
  signalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  signalPreviewWrap: {
    width: "33.33%",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  signalPreviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  signalPreviewLabel: {
    width: "100%",
    fontSize: 12,
    lineHeight: 16,
    fontFamily: "Poppins_700Bold",
    letterSpacing: 0.3,
    textAlign: "center",
  },
  flashChatSection: {
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: s(14, 10),
    padding: s(14, 10),
    marginBottom: s(20, 12),
    borderWidth: 1,
    borderColor: "rgba(255, 140, 0, 0.2)",
  },
  fcHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(6, 4),
    marginBottom: s(6, 4),
  },
  fcTitle: {
    fontSize: s(14, 11),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  fcDots: {
    flexDirection: "row",
    gap: 2,
  },
  fcDot: {
    width: s(6, 5),
    height: s(6, 5),
    borderRadius: s(3, 2.5),
  },
  fcDesc: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: s(16, 13),
  },
  featuresGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: s(8, 6),
    marginBottom: s(20, 12),
  },
  featureCard: {
    width: (SCREEN_WIDTH - s(48, 38)) / 2,
    backgroundColor: Colors.dark.card,
    borderRadius: s(12, 8),
    padding: s(10, 7),
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 2,
  },
  featureTitle: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  featureDesc: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    lineHeight: s(14, 11),
  },
  profilesSection: {
    marginBottom: s(20, 12),
    backgroundColor: "rgba(192, 132, 252, 0.04)",
    borderRadius: s(16, 10),
    padding: s(14, 10),
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.15)",
  },
  profilesSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(8, 5),
    marginBottom: 3,
  },
  howItWorksSteps: {
    marginTop: s(14, 10),
    gap: s(12, 8),
  },
  howItWorksStep: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(12, 8),
  },
  howItWorksIcon: {
    width: s(44, 34),
    height: s(44, 34),
    borderRadius: s(12, 9),
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  howItWorksText: {
    flex: 1,
  },
  howItWorksTitle: {
    fontSize: s(14, 12),
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 2,
  },
  howItWorksDesc: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    lineHeight: s(17, 14),
  },
  profileTabs: {
    flexDirection: "row",
    gap: s(6, 4),
    marginTop: s(12, 6),
    marginBottom: s(10, 6),
  },
  profileTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(4, 3),
    paddingVertical: s(6, 4),
    paddingHorizontal: s(12, 8),
    borderRadius: s(16, 12),
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.2)",
  },
  profileTabActive: {
    backgroundColor: "rgba(192, 132, 252, 0.15)",
    borderColor: "rgba(192, 132, 252, 0.4)",
  },
  profileTabText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  profileTabTextActive: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  profileFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(6, 4),
    marginBottom: s(12, 6),
  },
  profileSearchHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingVertical: s(6, 4),
    paddingHorizontal: s(10, 6),
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    backgroundColor: Colors.dark.card,
  },
  profileSearchText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
  },
  profileColorFilters: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(5, 3),
    paddingVertical: s(5, 3),
    paddingHorizontal: s(8, 5),
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    backgroundColor: Colors.dark.card,
    flex: 1,
    justifyContent: "center",
  },
  profileFilterDot: {
    width: s(16, 10),
    height: s(16, 10),
    borderRadius: s(8, 5),
  },
  profileFilterDotActive: {
    borderWidth: 1.5,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  profileFilterAllText: {
    fontSize: s(7, 5),
    fontFamily: "Poppins_700Bold",
    color: Colors.dark.purpleLight,
  },
  profileCards: {
    flexDirection: "row",
    gap: s(8, 6),
    marginBottom: s(12, 8),
  },
  profileCard: {
    flex: 1,
    borderRadius: s(12, 8),
    backgroundColor: Colors.dark.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    overflow: "hidden",
  },
  profileCardImage: {
    height: s(80, 60),
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  profileSignalBadge: {
    position: "absolute",
    top: 4,
    left: 4,
    backgroundColor: "rgba(255, 107, 53, 0.85)",
    paddingHorizontal: s(6, 4),
    paddingVertical: 1,
    borderRadius: 3,
  },
  profileSignalText: {
    fontSize: s(8, 6),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    letterSpacing: 0.3,
  },
  profileOnlineBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    paddingHorizontal: s(6, 4),
    paddingVertical: 1,
    borderRadius: 6,
  },
  profileOnlineDot: {
    width: s(5, 4),
    height: s(5, 4),
    borderRadius: s(2.5, 2),
  },
  profileOnlineText: {
    fontSize: s(8, 6),
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  profileCardInfo: {
    padding: s(8, 5),
    gap: 1,
  },
  profileName: {
    fontSize: s(13, 10),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  profileTagline: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
  },
  premiumUnlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(6, 4),
    paddingVertical: s(8, 5),
    borderRadius: s(10, 7),
    backgroundColor: "rgba(224, 64, 160, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(224, 64, 160, 0.2)",
  },
  premiumUnlockText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.magenta,
  },
  staySafeSection: {
    backgroundColor: "rgba(74,222,128,0.07)",
    borderRadius: s(14, 10),
    padding: s(16, 12),
    marginBottom: s(20, 12),
    borderWidth: 1,
    borderColor: "rgba(74,222,128,0.2)",
    borderLeftWidth: 3,
    borderLeftColor: "#4ade80",
  },
  staySafeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(7, 5),
    marginBottom: s(8, 6),
  },
  staySafeTitle: {
    fontSize: s(15, 12),
    fontFamily: "Poppins_700Bold",
    color: "#4ade80",
  },
  staySafeBody: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: s(18, 15),
  },
  sosSection: {
    backgroundColor: "rgba(239,68,68,0.07)",
    borderRadius: s(14, 10),
    padding: s(16, 12),
    marginBottom: s(20, 12),
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.2)",
    borderLeftWidth: 3,
    borderLeftColor: "#ef4444",
  },
  sosHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(7, 5),
    marginBottom: s(8, 6),
    flexWrap: "wrap" as const,
  },
  sosTitle: {
    fontSize: s(15, 12),
    fontFamily: "Poppins_700Bold",
    color: "#ef4444",
  },
  sosBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(4, 3),
    backgroundColor: "rgba(250,204,21,0.15)",
    paddingHorizontal: s(8, 6),
    paddingVertical: s(3, 2),
    borderRadius: s(8, 5),
  },
  sosBadgeText: {
    fontSize: s(9, 7),
    fontFamily: "Poppins_700Bold",
    color: "#facc15",
    letterSpacing: 0.5,
  },
  sosBody: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: s(18, 15),
    marginBottom: s(12, 8),
  },
  sosSteps: {
    gap: s(10, 7),
    marginBottom: s(10, 7),
  },
  sosStep: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: s(10, 7),
  },
  sosStepNum: {
    width: s(22, 18),
    height: s(22, 18),
    borderRadius: s(11, 9),
    backgroundColor: "#ef4444",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginTop: 2,
  },
  sosStepNumText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  sosStepContent: {
    flex: 1,
  },
  sosStepTitle: {
    fontSize: s(13, 10),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  sosStepDesc: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginTop: 1,
  },
  sosNote: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    fontStyle: "italic" as const,
  },
  verifiedSection: {
    backgroundColor: "rgba(29,155,240,0.07)",
    borderRadius: s(14, 10),
    padding: s(16, 12),
    marginBottom: s(20, 12),
    borderWidth: 1,
    borderColor: "rgba(29,155,240,0.2)",
    borderLeftWidth: 3,
    borderLeftColor: "#1d9bf0",
  },
  verifiedSectionHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(7, 5),
    marginBottom: s(8, 6),
    flexWrap: "wrap" as const,
  },
  verifiedSectionTitle: {
    fontSize: s(15, 12),
    fontFamily: "Poppins_700Bold",
    color: "#1d9bf0",
  },
  verifiedSectionBadge: {
    width: s(18, 15),
    height: s(18, 15),
    borderRadius: s(9, 8),
    backgroundColor: "#1d9bf0",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  verifiedSectionBadgeText: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  verifiedSectionBody: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: s(18, 15),
    marginBottom: s(12, 8),
  },
  verifiedSteps: {
    gap: s(10, 7),
    marginBottom: s(12, 8),
  },
  verifiedStep: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: s(10, 7),
  },
  verifiedStepNum: {
    width: s(22, 18),
    height: s(22, 18),
    borderRadius: s(11, 9),
    backgroundColor: "#1d9bf0",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginTop: 2,
  },
  verifiedStepNumText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  verifiedStepContent: {
    flex: 1,
  },
  verifiedStepTitle: {
    fontSize: s(13, 10),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  verifiedStepDesc: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginTop: 1,
  },
  verifiedBenefits: {
    gap: s(6, 4),
  },
  verifiedBenefit: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(8, 6),
  },
  verifiedBenefitText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  premiumHeaderRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(8, 6),
    marginBottom: s(12, 8),
    flexWrap: "wrap" as const,
  },
  premiumHeaderText: {
    fontSize: s(18, 14),
    fontFamily: "Poppins_700Bold",
    color: "#facc15",
  },
  liveCounter: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: "rgba(255, 107, 53, 0.15)",
    paddingHorizontal: s(10, 8),
    paddingVertical: s(4, 3),
    borderRadius: s(12, 8),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 53, 0.3)",
  },
  liveCounterText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_600SemiBold",
    color: "#ff6b35",
  },
  premiumBadgeGlow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(4, 3),
    backgroundColor: "rgba(250,204,21,0.15)",
    paddingHorizontal: s(8, 6),
    paddingVertical: s(3, 2),
    borderRadius: s(8, 5),
    shadowColor: "#facc15",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  fixedBottomBtn: {
    position: "absolute" as const,
    left: s(20, 16),
    right: s(20, 16),
    paddingVertical: s(16, 14),
    backgroundColor: Colors.dark.purpleLight,
    borderRadius: s(20, 16),
    alignItems: "center" as const,
    shadowColor: Colors.dark.purpleLight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
    zIndex: 100,
  },
  fixedBottomBtnText: {
    fontSize: s(18, 16),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    letterSpacing: 0.5,
  },
  shopTitleRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(8, 6),
    flexWrap: "wrap" as const,
  },
  shopPreview: {
    marginBottom: s(20, 12),
  },
  shopCards: {
    flexDirection: "row",
    gap: s(10, 6),
  },
  shopCard: {
    flex: 1,
    borderRadius: s(14, 8),
    backgroundColor: Colors.dark.surfaceElevated,
    borderWidth: 1,
    overflow: "hidden",
  },
  shopCardImage: {
    height: s(75, 55),
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    borderTopLeftRadius: s(13, 7),
    borderTopRightRadius: s(13, 7),
  },
  shopCardImg: {
    width: "100%",
    height: "100%",
  },
  shopBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  shopBadgeText: {
    fontSize: s(8, 6),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    letterSpacing: 0.3,
  },
  shopCardName: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
    paddingHorizontal: s(6, 4),
    paddingTop: s(6, 4),
  },
  shopCardPrice: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_700Bold",
    color: Colors.dark.purpleLight,
    paddingHorizontal: s(6, 4),
    paddingBottom: s(8, 5),
  },
  whySection: {
    marginBottom: s(20, 12),
    backgroundColor: "rgba(192, 132, 252, 0.06)",
    borderRadius: s(16, 10),
    padding: s(16, 12),
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.15)",
  },
  whySectionTitle: {
    fontSize: s(16, 13),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: s(12, 8),
  },
  whyGrid: {
    gap: s(10, 7),
  },
  whyItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(10, 7),
    paddingVertical: s(4, 2),
  },
  whyItemText: {
    fontSize: s(13, 11),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  partyModeSection: {
    marginBottom: s(20, 12),
    backgroundColor: "rgba(255, 140, 0, 0.08)",
    borderRadius: s(16, 10),
    padding: s(16, 12),
    borderWidth: 1,
    borderColor: "rgba(255, 140, 0, 0.2)",
  },
  partyModeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(8, 5),
    marginBottom: s(8, 5),
  },
  partyModeTitle: {
    fontSize: s(15, 12),
    fontFamily: "Poppins_700Bold",
    color: "#ff8c00",
    flex: 1,
  },
  partyModeBadge: {
    fontSize: s(9, 7),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    backgroundColor: "#ef4444",
    paddingHorizontal: s(8, 5),
    paddingVertical: s(2, 1),
    borderRadius: s(8, 5),
    overflow: "hidden",
  },
  partyModeTagline: {
    fontSize: s(13, 11),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
    lineHeight: s(20, 16),
    marginBottom: s(10, 7),
    textAlign: "center" as const,
  },
  partyEntryPreview: {
    gap: s(6, 4),
    marginBottom: s(12, 8),
  },
  partyEntryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(10, 7),
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: s(10, 7),
    paddingVertical: s(10, 7),
    paddingHorizontal: s(14, 10),
    borderWidth: 1,
    borderColor: "rgba(255, 140, 0, 0.15)",
  },
  partyEntryEmoji: {
    fontSize: s(16, 13),
  },
  partyEntryLabel: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  partyInsideTitle: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_600SemiBold",
    color: "#ff8c00",
    marginBottom: s(6, 4),
  },
  partyModeFeatures: {
    marginTop: s(6, 4),
    gap: s(8, 5),
  },
  partyFeature: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(8, 5),
  },
  partyFeatureEmoji: {
    fontSize: s(14, 12),
  },
  partyFeatureText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  partyHowItWorks: {
    marginTop: s(10, 7),
    backgroundColor: "rgba(255, 140, 0, 0.06)",
    borderRadius: s(10, 7),
    padding: s(12, 8),
    gap: s(8, 5),
  },
  partyHowTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: s(2, 1),
  },
  partyHowTitle: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_600SemiBold",
    color: "#ff8c00",
  },
  partyPremiumBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(4, 3),
    backgroundColor: "rgba(250, 204, 21, 0.12)",
    paddingHorizontal: s(8, 6),
    paddingVertical: s(3, 2),
    borderRadius: s(8, 5),
  },
  partyPremiumBadgeText: {
    fontSize: s(9, 7),
    fontFamily: "Poppins_700Bold",
    color: "#facc15",
  },
  partyStep: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: s(8, 6),
  },
  partyStepNum: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_700Bold",
    color: "#ff8c00",
    width: s(18, 15),
    height: s(18, 15),
    borderRadius: s(9, 8),
    backgroundColor: "rgba(255, 140, 0, 0.2)",
    textAlign: "center" as const,
    lineHeight: s(18, 15),
    overflow: "hidden" as const,
  },
  partyStepText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    flex: 1,
    lineHeight: s(16, 13),
  },
  partyHowFooter: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_500Medium",
    color: "rgba(255, 140, 0, 0.6)",
    textAlign: "center" as const,
    marginTop: s(6, 4),
    letterSpacing: 0.3,
  },
  partyViewSignals: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(6, 4),
    marginTop: s(10, 7),
    paddingVertical: s(8, 6),
    backgroundColor: "rgba(168, 85, 247, 0.08)",
    borderRadius: s(8, 6),
    borderWidth: 1,
    borderColor: "rgba(168, 85, 247, 0.15)",
  },
  partyViewSignalsText: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_500Medium",
    color: "rgba(200, 180, 255, 0.7)",
  },
  partyModeNote: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_500Medium",
    color: "rgba(255, 140, 0, 0.7)",
    textAlign: "center" as const,
    marginTop: s(8, 5),
    letterSpacing: 0.3,
  },
  findPremiumSection: {
    marginBottom: s(16, 10),
    backgroundColor: "rgba(34, 211, 238, 0.06)",
    borderRadius: s(12, 8),
    padding: s(14, 10),
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.15)",
  },
  findPremiumHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(6, 4),
    marginBottom: s(6, 4),
  },
  findPremiumTitle: {
    fontSize: s(14, 11),
    fontFamily: "Poppins_700Bold",
    color: "#22d3ee",
  },
  findPremiumDesc: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: s(18, 14),
    marginBottom: s(8, 5),
  },
  findPremiumBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(5, 3),
    alignSelf: "flex-start" as const,
    backgroundColor: "rgba(250, 204, 21, 0.1)",
    paddingHorizontal: s(10, 7),
    paddingVertical: s(4, 3),
    borderRadius: s(8, 5),
  },
  findPremiumBadgeText: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_600SemiBold",
    color: "#facc15",
  },
  ctaSection: {
    alignItems: "center",
    backgroundColor: "rgba(192, 132, 252, 0.08)",
    borderRadius: s(16, 10),
    padding: s(20, 12),
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.2)",
    marginBottom: s(24, 14),
  },
  ctaText: {
    fontSize: s(14, 11),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
    textAlign: "center",
  },
  ctaSubtext: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.magenta,
    fontStyle: "italic",
    marginTop: 2,
    marginBottom: s(14, 8),
  },
  ctaButton: {
    backgroundColor: Colors.dark.magenta,
    paddingHorizontal: s(24, 16),
    paddingVertical: s(12, 10),
    borderRadius: s(24, 20),
    width: "100%",
  },
  ctaButtonText: {
    fontSize: s(13, 11),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
  },
  footer: {
    paddingVertical: s(16, 10),
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
    gap: s(6, 4),
  },
  footerLogo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  footerLogoText: {
    fontSize: s(13, 10),
    fontFamily: "Poppins_700Bold",
    color: Colors.dark.purpleLight,
  },
  footerDesc: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    lineHeight: s(15, 12),
  },
  footerLinksGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: isNative ? "center" : "flex-start",
    marginTop: 4,
    gap: isNative ? 0 : 4,
  },
  footerLinkBtn: {
    width: isNative ? "50%" : "auto",
    paddingVertical: isNative ? 3 : 2,
    paddingHorizontal: isNative ? 2 : 0,
    alignItems: isNative ? "center" : "flex-start",
    marginRight: isNative ? 0 : 12,
  },
  footerLink: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_500Medium",
    color: "#22d3ee",
      },
  footerCopyright: {
    fontSize: s(9, 6),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginTop: 4,
    textAlign: isNative ? "center" : "left",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    alignItems: "center",
    justifyContent: "center",
    padding: s(24, 16),
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: s(20, 14),
    backgroundColor: Colors.dark.surface,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.3)",
  },
  modalImage: {
    width: "100%",
    height: s(220, 160),
  },
  modalInfo: {
    padding: s(16, 10),
    gap: s(6, 4),
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalName: {
    fontSize: s(17, 13),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  modalStyleBadge: {
    paddingHorizontal: s(10, 6),
    paddingVertical: s(4, 2),
    borderRadius: s(10, 6),
  },
  modalStyleText: {
    fontSize: s(10, 7),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    letterSpacing: 0.5,
  },
  modalDesc: {
    fontSize: s(13, 10),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
  },
  modalPrice: {
    fontSize: s(18, 14),
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.dark.purpleLight,
  },
  modalShopBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(8, 5),
    backgroundColor: Colors.dark.magenta,
    paddingVertical: s(14, 10),
    borderRadius: s(14, 10),
    marginTop: 3,
  },
  modalShopText: {
    fontSize: s(15, 11),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  modalClose: {
    position: "absolute",
    top: 8,
    right: 8,
    width: s(36, 28),
    height: s(36, 28),
    borderRadius: s(18, 14),
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
});
