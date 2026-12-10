import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useFindPass } from "@/contexts/FindPassContext";
import {
  REVENUECAT_ENTITLEMENT_IDENTIFIER,
  REVENUECAT_VERIFIED_ENTITLEMENT,
  useSubscription,
} from "@/lib/revenuecat";
import { showAppAlert } from "@/components/AppAlert";

const isNative = Platform.OS !== "web";

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function storeLabel(store: string | undefined) {
  switch (store) {
    case "APP_STORE":
      return "App Store";
    case "PLAY_STORE":
      return "Google Play";
    case "TEST_STORE":
      return "Test Store";
    case "PROMOTIONAL":
      return "Promotional";
    default:
      return store || "Unknown";
  }
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const {
    isSubscribed,
    isVerifiedPurchased,
    customerInfo,
    restore,
    isRestoring,
  } = useSubscription();
  const { setShowPremiumGate, setPremiumGateFeature, setShowVerifiedGate } = useFindPass();

  const premium = customerInfo?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_IDENTIFIER];
  const verified = customerInfo?.entitlements?.active?.[REVENUECAT_VERIFIED_ENTITLEMENT];
  const managementURL =
    typeof customerInfo?.managementURL === "string" ? customerInfo.managementURL : null;

  const openExternalManage = useCallback(async () => {
    const fallbackURL =
      Platform.OS === "ios"
        ? "https://apps.apple.com/account/subscriptions"
        : Platform.OS === "android"
          ? "https://play.google.com/store/account/subscriptions"
          : null;
    const url = managementURL || fallbackURL;
    if (!url) {
      showAppAlert(
        "Manage outside the app",
        "Visit the App Store or Google Play to change or cancel your subscription."
      );
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      showAppAlert(
        "Could not open",
        "Open the App Store or Google Play subscriptions page manually."
      );
    }
  }, [managementURL]);

  const handleRestore = async () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await restore();
      showAppAlert(
        "Restore Purchases",
        "Your purchases have been checked. If you have an active subscription, your premium features will be restored."
      );
    } catch {
      showAppAlert("Error", "Could not restore purchases. Please try again.");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/settings"))}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Subscription</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomPad + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statusCard}>
          <View style={[styles.statusIcon, isSubscribed ? styles.statusIconActive : styles.statusIconInactive]}>
            <Ionicons
              name={isSubscribed ? "diamond" : "diamond-outline"}
              size={28}
              color="#fff"
            />
          </View>
          <Text style={styles.statusTitle}>
            {isSubscribed ? "Premium active" : "Free account"}
          </Text>
          <Text style={styles.statusSubtitle}>
            {isSubscribed
              ? "Party Mode, Find Nearby, and unlimited signals are unlocked."
              : "Upgrade to unlock Party Mode, Find Nearby, and unlimited signals."}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>Premium</Text>
        <View style={styles.section}>
          {isSubscribed && premium ? (
            <>
              <DetailRow label="Status" value={premium.willRenew ? "Active · renews" : "Active · ends"} />
              <DetailRow label="Product" value={premium.productIdentifier || "Premium"} />
              <DetailRow label="Store" value={storeLabel(premium.store)} />
              <DetailRow label="Started" value={formatDate(premium.originalPurchaseDate)} />
              <DetailRow
                label={premium.willRenew ? "Next renewal" : "Expires"}
                value={formatDate(premium.expirationDate)}
              />
              {premium.unsubscribeDetectedAt ? (
                <DetailRow label="Canceled" value={formatDate(premium.unsubscribeDetectedAt)} />
              ) : null}
              {premium.isSandbox ? <DetailRow label="Environment" value="Sandbox / Test" /> : null}
            </>
          ) : (
            <View style={styles.emptyBlock}>
              <Text style={styles.emptyText}>No active Premium subscription.</Text>
              <Pressable
                onPress={() => {
                  setPremiumGateFeature(null);
                  setShowPremiumGate(true);
                }}
                style={({ pressed }) => [styles.primaryBtn, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Text style={styles.primaryBtnText}>View Premium plans</Text>
              </Pressable>
            </View>
          )}
        </View>

        <Text style={styles.sectionLabel}>Supporter badge</Text>
        <View style={styles.section}>
          {isVerifiedPurchased && verified ? (
            <>
              <DetailRow label="Status" value="Active" />
              <DetailRow label="Product" value={verified.productIdentifier || "Verified"} />
              <DetailRow label="Store" value={storeLabel(verified.store)} />
              <DetailRow label="Purchased" value={formatDate(verified.latestPurchaseDate)} />
            </>
          ) : (
            <View style={styles.emptyBlock}>
              <Text style={styles.emptyText}>No supporter badge purchase.</Text>
              <Pressable
                onPress={() => setShowVerifiedGate(true)}
                style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Text style={styles.secondaryBtnText}>Get supporter badge</Text>
              </Pressable>
            </View>
          )}
        </View>

        <Text style={styles.sectionLabel}>Actions</Text>
        <View style={styles.section}>
          <Pressable
            onPress={handleRestore}
            disabled={isRestoring}
            style={({ pressed }) => [styles.actionRow, { opacity: pressed || isRestoring ? 0.7 : 1 }]}
          >
            <Ionicons name="refresh" size={18} color="#22c55e" />
            <Text style={styles.actionLabel}>{isRestoring ? "Restoring…" : "Restore purchases"}</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.dark.textMuted} />
          </Pressable>
          <Pressable
            onPress={openExternalManage}
            style={({ pressed }) => [styles.actionRow, styles.actionRowLast, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="open-outline" size={18} color="#a855f7" />
            <Text style={styles.actionLabel}>
              {Platform.OS === "android" ? "Manage in Google Play" : "Manage in App Store"}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.dark.textMuted} />
          </Pressable>
        </View>

        <Text style={styles.footerNote}>
          Subscriptions renew automatically unless canceled in the store. Test Store purchases are for development only.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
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
  statusCard: {
    margin: 16,
    padding: 20,
    backgroundColor: Colors.dark.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
  },
  statusIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  statusIconActive: {
    backgroundColor: Colors.dark.magenta,
  },
  statusIconInactive: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  statusTitle: {
    fontSize: 20,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  statusSubtitle: {
    marginTop: 6,
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 18,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginLeft: 20,
    marginTop: 12,
    marginBottom: 8,
  },
  section: {
    marginHorizontal: 16,
    backgroundColor: Colors.dark.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    overflow: "hidden",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  emptyBlock: {
    padding: 16,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
  },
  primaryBtn: {
    backgroundColor: Colors.dark.magenta,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  secondaryBtn: {
    backgroundColor: "#1d9bf0",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryBtnText: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  actionRowLast: {
    borderBottomWidth: 0,
  },
  actionLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  footerNote: {
    marginTop: 20,
    marginHorizontal: 24,
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    lineHeight: 17,
  },
});
