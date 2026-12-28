import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
  Animated,
  PanResponder,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useFindPass } from "@/contexts/FindPassContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription, REVENUECAT_ENTITLEMENT_IDENTIFIER, REVENUECAT_VERIFIED_ENTITLEMENT } from "@/lib/revenuecat";
import { syncEntitlementsToServer } from "@/lib/entitlements";

const isNative = Platform.OS !== "web";
const s = (web: number, native: number) => (isNative ? native : web);

const BLUE = "#1d9bf0";

function findVerifiedPackage(offerings: any) {
  const packages: any[] = [];
  const seen = new Set<string>();
  const add = (pkg: any) => {
    if (!pkg) return;
    const key = `${pkg.identifier || ""}:${pkg.product?.identifier || ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    packages.push(pkg);
  };
  for (const pkg of offerings?.current?.availablePackages || []) add(pkg);
  if (offerings?.all) {
    for (const offering of Object.values(offerings.all) as any[]) {
      for (const pkg of offering?.availablePackages || []) add(pkg);
    }
  }
  return packages.find((pkg) => {
    const packageId = String(pkg.identifier || "").toLowerCase();
    const productId = String(pkg.product?.identifier || "").toLowerCase();
    return (
      packageId === "$rc_verified" ||
      packageId === "verified" ||
      productId === "verified_monthly" ||
      productId.includes("verified")
    );
  });
}

const PERKS = [
  { icon: "checkmark-circle", color: BLUE, text: "Supporter badge on the map and in parties" },
  { icon: "flash", color: "#facc15", text: "Receive more flirt signals" },
  { icon: "star", color: "#a855f7", text: "Stand out in Find and Party" },
  { icon: "heart", color: "#22c55e", text: "A supporter badge. It is not an identity check." },
] as const;

export default function VerifiedGateModal() {
  const { showVerifiedGate, setShowVerifiedGate } = useFindPass();
  const { username, refreshMe } = useAuth();
  const { offerings, purchase, restore, isPurchasing, isRestoring, offeringsLoaded } = useSubscription();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const scrollOffset = useRef(0);
  const closingRef = useRef(false);
  const dismissRef = useRef<() => void>(() => undefined);

  const verifiedPkg = findVerifiedPackage(offerings);
  const price = verifiedPkg?.product?.priceString;
  const priceLoaded = !!price;
  const pricingUnavailable = (offeringsLoaded || timedOut) && !priceLoaded;
  const purchaseDisabled = isPurchasing || isRestoring || !priceLoaded;

  useEffect(() => {
    if (showVerifiedGate && !priceLoaded) {
      setTimedOut(false);
      timerRef.current = setTimeout(() => setTimedOut(true), 5000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [showVerifiedGate, priceLoaded]);

  const handleBuy = async () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setError(null);

    if (!verifiedPkg) {
      setError("Verification is not available right now. Please try again later.");
      return;
    }

    try {
      const customerInfo = await purchase(verifiedPkg);
      const isPremium =
        customerInfo?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_IDENTIFIER] !== undefined;
      const isVerified =
        customerInfo?.entitlements?.active?.[REVENUECAT_VERIFIED_ENTITLEMENT] !== undefined;
      if (isVerified || isPremium) {
        await syncEntitlementsToServer({ isPremium, isVerified }).catch(() => undefined);
        await refreshMe();
      }
      setShowVerifiedGate(false);
    } catch (e: any) {
      if (e?.userCancelled) return;
      setError(e?.message || "Purchase failed. Please try again.");
    }
  };

  const handleRestore = async () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setError(null);

    try {
      const customerInfo = await restore();
      const isPremium =
        customerInfo?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_IDENTIFIER] !== undefined;
      const isVerified =
        customerInfo?.entitlements?.active?.[REVENUECAT_VERIFIED_ENTITLEMENT] !== undefined;
      if (isVerified || isPremium) {
        await syncEntitlementsToServer({ isPremium, isVerified }).catch(() => undefined);
        await refreshMe();
      }
      setShowVerifiedGate(false);
    } catch {
      setError("Could not restore purchases. Please try again.");
    }
  };

  const handleClose = () => {
    setShowVerifiedGate(false);
    setError(null);
    dragY.setValue(0);
    closingRef.current = false;
  };

  const dismissSheet = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    Animated.timing(dragY, {
      toValue: height,
      duration: 180,
      useNativeDriver: true,
    }).start(() => handleClose());
  };

  dismissRef.current = dismissSheet;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        scrollOffset.current <= 0 && gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_, gesture) => {
        if (gesture.dy > 0) dragY.setValue(gesture.dy);
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > 110 || gesture.vy > 1.1) dismissRef.current();
        else Animated.spring(dragY, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
      },
    })
  ).current;

  useEffect(() => {
    if (!showVerifiedGate) return;
    dragY.setValue(0);
    scrollOffset.current = 0;
    closingRef.current = false;
  }, [showVerifiedGate, dragY]);

  const isProcessing = isPurchasing || isRestoring;

  if (!showVerifiedGate) return null;

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.backdrop} onPress={dismissSheet} />
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.card,
          {
            maxHeight: height - insets.top - 8,
            paddingBottom: Math.max(s(32, 28), insets.bottom + 12),
            transform: [{ translateY: dragY }],
          },
        ]}
      >
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(event) => {
            scrollOffset.current = event.nativeEvent.contentOffset.y;
          }}
        >
          <View style={styles.handleHit}>
            <View style={styles.handle} />
          </View>

          <View style={styles.iconRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="checkmark-circle" size={s(36, 28)} color={BLUE} />
            </View>
          </View>

          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            Supporter badge
          </Text>

          <View style={styles.previewRow}>
            <Text style={styles.previewName}>{username || "YourName"}</Text>
            <Ionicons name="checkmark-circle" size={s(18, 15)} color={BLUE} />
          </View>

          <View style={styles.featureList}>
            {PERKS.map((f) => (
              <View key={f.text} style={styles.featureRow}>
                <Ionicons name={f.icon as any} size={s(18, 14)} color={f.color} />
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            ))}
          </View>

          <View style={styles.pricingRow}>
            <View style={styles.pricingOption}>
              {priceLoaded ? (
                <>
                  <Text style={styles.pricingAmount}>{price}</Text>
                  <Text style={styles.pricingPeriod}>/ month</Text>
                </>
              ) : pricingUnavailable ? (
                <Text style={styles.pricingUnavailable} testID="verified-pricing-unavailable">
                  Pricing unavailable. Please try again later.
                </Text>
              ) : (
                <ActivityIndicator size="small" color={BLUE} />
              )}
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={handleBuy}
            disabled={purchaseDisabled}
            accessibilityRole="button"
            accessibilityState={{ disabled: purchaseDisabled }}
            accessibilityLabel={
              pricingUnavailable ? "Pricing unavailable" : priceLoaded ? "Get the badge" : "Loading price"
            }
            style={({ pressed }) => [
              styles.subscribeBtn,
              pricingUnavailable && styles.subscribeBtnUnavailable,
              !pricingUnavailable && pressed && priceLoaded ? { opacity: 0.85 } : null,
            ]}
            testID="button-buy-verified"
          >
            {isPurchasing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : pricingUnavailable ? (
              <Text style={styles.subscribeBtnUnavailableText}>Pricing unavailable</Text>
            ) : !priceLoaded ? (
              <>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.subscribeBtnText}>Loading price…</Text>
              </>
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={s(16, 13)} color="#fff" />
                <Text style={styles.subscribeBtnText}>Get the badge</Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={handleRestore}
            disabled={isProcessing}
            style={[styles.restoreBtn, { opacity: isProcessing ? 0.5 : 1 }]}
          >
            {isRestoring ? (
              <ActivityIndicator size="small" color={Colors.dark.textMuted} />
            ) : (
              <Text style={styles.restoreText}>Restore Purchases</Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [styles.cancelBtn, { opacity: pressed ? 0.75 : 1 }]}
            testID="verified-maybe-later"
            accessibilityRole="button"
            accessibilityLabel="Maybe Later"
          >
            <Text style={styles.cancelText}>Maybe Later</Text>
          </Pressable>

          <Text style={styles.legalText}>
            Verification is a monthly subscription.{"\n"}Cancel anytime.
          </Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 50,
    elevation: 50,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderTopLeftRadius: s(24, 20),
    borderTopRightRadius: s(24, 20),
    padding: s(28, 20),
    paddingBottom: s(32, 28),
    borderTopWidth: 1,
    borderColor: "rgba(29, 155, 240, 0.35)",
  },
  handleHit: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 2,
    paddingBottom: s(20, 14),
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.dark.border,
  },
  iconRow: {
    alignItems: "center",
    marginBottom: s(12, 8),
  },
  iconCircle: {
    width: s(64, 48),
    height: s(64, 48),
    borderRadius: s(32, 24),
    backgroundColor: "rgba(29, 155, 240, 0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(29, 155, 240, 0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: s(22, 16),
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    textAlign: "center",
    marginBottom: s(10, 8),
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(29, 155, 240, 0.08)",
    borderRadius: s(12, 10),
    borderWidth: 1,
    borderColor: "rgba(29, 155, 240, 0.2)",
    paddingVertical: s(10, 8),
    paddingHorizontal: s(16, 12),
    alignSelf: "center",
    marginBottom: s(16, 12),
  },
  previewName: {
    fontSize: s(15, 13),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  featureList: {
    gap: s(10, 8),
    marginBottom: s(18, 12),
    paddingHorizontal: s(4, 2),
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(10, 8),
  },
  featureText: {
    fontSize: s(14, 12),
    fontFamily: "Poppins_500Medium",
    color: "#fff",
    flex: 1,
  },
  pricingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(16, 12),
    marginBottom: s(18, 12),
    paddingVertical: s(12, 8),
    backgroundColor: "rgba(29, 155, 240, 0.07)",
    borderRadius: s(14, 10),
    borderWidth: 1,
    borderColor: "rgba(29, 155, 240, 0.2)",
  },
  pricingOption: {
    alignItems: "center",
    flex: 1,
  },
  pricingAmount: {
    fontSize: s(22, 17),
    fontFamily: "Poppins_800ExtraBold",
    color: BLUE,
  },
  pricingPeriod: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
  },
  pricingUnavailable: {
    fontSize: s(15, 14),
    fontFamily: "Poppins_600SemiBold",
    color: "#fecaca",
    textAlign: "center",
    paddingHorizontal: s(8, 6),
  },
  subscribeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(8, 6),
    backgroundColor: BLUE,
    paddingVertical: s(14, 12),
    borderRadius: s(14, 10),
    marginBottom: s(10, 8),
    minHeight: s(48, 44),
  },
  subscribeBtnUnavailable: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(254, 202, 202, 0.55)",
  },
  subscribeBtnText: {
    fontSize: s(15, 13),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  subscribeBtnUnavailableText: {
    fontSize: s(15, 14),
    fontFamily: "Poppins_700Bold",
    color: "#fecaca",
  },
  restoreBtn: {
    alignItems: "center",
    paddingVertical: s(8, 6),
    marginBottom: s(4, 2),
    minHeight: s(36, 32),
  },
  restoreText: {
    fontSize: s(13, 11),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
    textDecorationLine: "underline",
  },
  cancelBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: s(12, 10),
    paddingHorizontal: s(16, 12),
    marginBottom: s(6, 4),
    minHeight: 44,
  },
  cancelText: {
    fontSize: s(16, 15),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  errorText: {
    fontSize: s(12, 10),
    fontFamily: "Poppins_500Medium",
    color: "#ef4444",
    textAlign: "center",
    marginBottom: s(10, 8),
  },
  legalText: {
    fontSize: s(10, 8),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    lineHeight: s(14, 12),
    opacity: 0.7,
  },
});
