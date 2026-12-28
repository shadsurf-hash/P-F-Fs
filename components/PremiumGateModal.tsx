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
import { useSubscription, REVENUECAT_ENTITLEMENT_IDENTIFIER, REVENUECAT_VERIFIED_ENTITLEMENT } from "@/lib/revenuecat";
import { useAuth } from "@/contexts/AuthContext";
import { syncEntitlementsToServer } from "@/lib/entitlements";
import { APP_NAME } from "@/constants/brand";

const isNative = Platform.OS !== "web";
const s = (web: number, native: number) => (isNative ? native : web);

const FEATURES = [
  { icon: "location", color: "#22d3ee", text: "Find nearby users" },
  { icon: "flame", color: "#ff8c00", text: "Join LAVA Party Mode" },
  { icon: "flash", color: "#facc15", text: "Send unlimited signals" },
  { icon: "sparkles", color: "#a855f7", text: "Access premium visual effects" },
] as const;

export default function PremiumGateModal() {
  const { showPremiumGate, setShowPremiumGate, setPremiumGateFeature } = useFindPass();
  const { offerings, purchase, restore, isPurchasing, isRestoring, offeringsLoaded } = useSubscription();
  const { refreshMe } = useAuth();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const scrollOffset = useRef(0);
  const closingRef = useRef(false);
  const dismissRef = useRef<() => void>(() => undefined);

  const currentOffering = offerings?.current;
  const packageToPurchase = currentOffering?.availablePackages[0];
  const price = packageToPurchase?.product.priceString;
  const priceLoaded = !!price;
  const pricingUnavailable = (offeringsLoaded || timedOut) && !priceLoaded;

  useEffect(() => {
    if (showPremiumGate && !priceLoaded) {
      setTimedOut(false);
      timerRef.current = setTimeout(() => setTimedOut(true), 5000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [showPremiumGate, priceLoaded]);

  const handleSubscribe = async () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setError(null);

    if (!packageToPurchase) {
      setError("No subscription available. Please try again later.");
      return;
    }

    try {
      const customerInfo = await purchase(packageToPurchase);
      const isPremium =
        customerInfo?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_IDENTIFIER] !== undefined;
      const isVerified =
        customerInfo?.entitlements?.active?.[REVENUECAT_VERIFIED_ENTITLEMENT] !== undefined;
      await syncEntitlementsToServer({ isPremium, isVerified }).catch(() => undefined);
      await refreshMe();
      setShowPremiumGate(false);
      setPremiumGateFeature(null);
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
      await syncEntitlementsToServer({ isPremium, isVerified }).catch(() => undefined);
      await refreshMe();
      setShowPremiumGate(false);
      setPremiumGateFeature(null);
    } catch (e: any) {
      setError("Could not restore purchases. Please try again.");
    }
  };

  const handleClose = () => {
    setShowPremiumGate(false);
    setPremiumGateFeature(null);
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
    if (!showPremiumGate) return;
    dragY.setValue(0);
    scrollOffset.current = 0;
    closingRef.current = false;
  }, [showPremiumGate, dragY]);

  const isProcessing = isPurchasing || isRestoring;

  if (!showPremiumGate) return null;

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

          <View style={styles.gateCallout}>
            <Ionicons name="lock-closed" size={s(18, 14)} color="#facc15" />
            <View style={{ flex: 1 }}>
              <Text style={styles.gateCalloutTitle}>This is a Premium feature</Text>
              <Text style={styles.gateCalloutDesc}>Unlock Party Mode and Find Nearby.</Text>
            </View>
          </View>

          <View style={styles.iconRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="diamond" size={s(32, 24)} color={Colors.dark.magenta} />
            </View>
          </View>

          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            Unlock {APP_NAME} Premium
          </Text>

          <View style={styles.featureList}>
            {FEATURES.map((f) => (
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
                <Text style={styles.pricingUnavailable}>Pricing unavailable — please try again later</Text>
              ) : (
                <ActivityIndicator size="small" color={Colors.dark.magenta} />
              )}
            </View>
          </View>

          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}

          <Pressable
            onPress={handleSubscribe}
            disabled={isProcessing || !priceLoaded}
            style={({ pressed }) => [styles.subscribeBtn, { opacity: pressed || isProcessing || !priceLoaded ? 0.7 : 1 }]}
            testID="button-subscribe-premium"
          >
            {isPurchasing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="diamond" size={s(16, 13)} color="#fff" />
                <Text style={styles.subscribeBtnText}>Start Premium</Text>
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
            testID="premium-maybe-later"
            accessibilityRole="button"
            accessibilityLabel="Maybe Later"
          >
            <Text style={styles.cancelText}>Maybe Later</Text>
          </Pressable>

          <Text style={styles.legalText} testID="premium-legal-text">
            Subscription renews automatically until you cancel. Price and period are shown above. Restore Purchases is available here. Terms and Privacy are in Settings.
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
    borderColor: "rgba(224,64,160,0.25)",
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
    backgroundColor: "rgba(224,64,160,0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(224,64,160,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: s(22, 16),
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    textAlign: "center",
    marginBottom: s(16, 12),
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
    flex: 1,
    fontSize: s(14, 12),
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  gateCallout: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(10, 8),
    backgroundColor: "rgba(250, 204, 21, 0.08)",
    borderRadius: s(12, 10),
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.15)",
    padding: s(12, 10),
    marginBottom: s(14, 10),
  },
  gateCalloutTitle: {
    fontSize: s(13, 11),
    fontFamily: "Poppins_700Bold",
    color: "#facc15",
  },
  gateCalloutDesc: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    marginTop: 1,
  },
  pricingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(16, 12),
    marginBottom: s(18, 12),
    paddingVertical: s(12, 8),
    backgroundColor: "rgba(224,64,160,0.07)",
    borderRadius: s(14, 10),
    borderWidth: 1,
    borderColor: "rgba(224,64,160,0.2)",
  },
  pricingOption: {
    alignItems: "center",
    flex: 1,
  },
  pricingAmount: {
    fontSize: s(22, 17),
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.dark.magenta,
  },
  pricingPeriod: {
    fontSize: s(11, 9),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
  },
  pricingUnavailable: {
    fontSize: s(13, 11),
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
    textAlign: "center",
    paddingHorizontal: s(8, 6),
  },
  subscribeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: s(8, 6),
    backgroundColor: Colors.dark.magenta,
    paddingVertical: s(14, 12),
    borderRadius: s(14, 10),
    marginBottom: s(10, 8),
    minHeight: s(48, 44),
  },
  subscribeBtnText: {
    fontSize: s(15, 13),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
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
    marginBottom: s(8, 6),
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
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: "rgba(255,255,255,0.82)",
    textAlign: "center",
    lineHeight: 18,
  },
});
