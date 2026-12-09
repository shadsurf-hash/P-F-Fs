import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { APP_NAME } from "@/constants/brand";
import { openWebPath } from "@/lib/links";
import { useAuth } from "@/contexts/AuthContext";
import { useFindPass } from "@/contexts/FindPassContext";
import { useSubscription } from "@/lib/revenuecat";

const isNative = Platform.OS !== "web";

function openLink(path: string) {
  openWebPath(path);
}

interface SettingsRowProps {
  icon: string;
  iconColor: string;
  label: string;
  onPress: () => void;
  badge?: string;
}

function SettingsRow({ icon, iconColor, label, onPress, badge }: SettingsRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.rowIconWrap, { backgroundColor: `${iconColor}20` }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      {badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={16} color={Colors.dark.textMuted} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { username, isVerified, logout, deleteAccount } = useAuth();
  const { isSubscribed, isVerifiedPurchased, restore } = useSubscription();
  const { setShowPremiumGate, setPremiumGateFeature, setShowVerifiedGate } = useFindPass();
  const userIsVerified = isVerified || isVerifiedPurchased;

  const handleRestorePurchases = async () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await restore();
      Alert.alert(
        "Restore Purchases",
        "Your purchases have been checked. If you have an active subscription, your premium features will be restored.",
        [{ text: "OK" }]
      );
    } catch {
      Alert.alert("Error", "Could not restore purchases. Please try again.", [{ text: "OK" }]);
    }
  };

  const handleGetVerified = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (userIsVerified) {
      Alert.alert("Already Verified", "You already have the verification badge!", [{ text: "OK" }]);
      return;
    }
    setShowVerifiedGate(true);
  };

  const handleManageSubscription = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isSubscribed) {
      if (Platform.OS === "ios") {
        import("expo-web-browser").then((m) =>
          m.openBrowserAsync("https://apps.apple.com/account/subscriptions")
        );
      } else if (Platform.OS === "android") {
        import("expo-web-browser").then((m) =>
          m.openBrowserAsync("https://play.google.com/store/account/subscriptions")
        );
      } else {
        Alert.alert("Manage Subscription", "Visit the App Store or Google Play to manage your subscription.");
      }
    } else {
      setPremiumGateFeature(null);
      setShowPremiumGate(true);
    }
  };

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
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomPad + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color={Colors.dark.purpleLight} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={styles.profileName}>{username || `${APP_NAME} user`}</Text>
              {userIsVerified && (
                <Ionicons name="checkmark-circle" size={16} color="#1d9bf0" />
              )}
            </View>
            <Text style={styles.profileStatus}>
              {isSubscribed ? "Premium Member" : "Free Account"}
              {userIsVerified ? " · Verified" : ""}
            </Text>
          </View>
          {isSubscribed && (
            <View style={styles.premiumBadge}>
              <Ionicons name="diamond" size={12} color="#fff" />
              <Text style={styles.premiumBadgeText}>PRO</Text>
            </View>
          )}
        </View>

        {!isSubscribed && (
          <Pressable
            onPress={() => {
              setPremiumGateFeature(null);
              setShowPremiumGate(true);
            }}
            style={({ pressed }) => [styles.upgradeBanner, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Ionicons name="diamond" size={18} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={styles.upgradeBannerTitle}>Go Premium</Text>
              <Text style={styles.upgradeBannerDesc}>Party Mode, Find Nearby & unlimited signals</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#fff" />
          </Pressable>
        )}

        {!userIsVerified && (
          <Pressable
            onPress={handleGetVerified}
            style={({ pressed }) => [styles.verifiedBanner, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Ionicons name="checkmark-circle" size={18} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={styles.upgradeBannerTitle}>Supporter badge</Text>
              <Text style={styles.upgradeBannerDesc}>Stand out with a verification badge & receive more signals</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#fff" />
          </Pressable>
        )}

        <Text style={styles.sectionLabel}>Account</Text>
        <View style={styles.section}>
          <SettingsRow
            icon="card"
            iconColor="#a855f7"
            label="Manage Subscription"
            onPress={handleManageSubscription}
            badge={isSubscribed ? "Active" : undefined}
          />
          <SettingsRow
            icon="refresh"
            iconColor="#22c55e"
            label="Restore Purchases"
            onPress={handleRestorePurchases}
          />
        </View>

        <Text style={styles.sectionLabel}>About</Text>
        <View style={styles.section}>
          <SettingsRow
            icon="help-circle"
            iconColor="#3b82f6"
            label="How It Works"
            onPress={() => router.push("/how-it-works")}
          />
        </View>

        <Text style={styles.sectionLabel}>Legal & Safety</Text>
        <View style={styles.section}>
          <SettingsRow
            icon="document-text"
            iconColor="#8b5cf6"
            label="Privacy Policy"
            onPress={() => openLink("/privacy-policy")}
          />
          <SettingsRow
            icon="document"
            iconColor="#6366f1"
            label="Terms of Service"
            onPress={() => openLink("/terms")}
          />
          <SettingsRow
            icon="shield-checkmark"
            iconColor="#22c55e"
            label="Community Safety"
            onPress={() => openLink("/community-safety")}
          />
          <SettingsRow
            icon="people"
            iconColor="#f59e0b"
            label="User Safety"
            onPress={() => openLink("/user-safety")}
          />
          <SettingsRow
            icon="mail"
            iconColor="#22d3ee"
            label="Contact"
            onPress={() => openLink("/contact")}
          />
        </View>

        <Text style={styles.sectionLabel}>Session</Text>
        <View style={styles.section}>
          <SettingsRow icon="log-out" iconColor="#f59e0b" label="Log out" onPress={() => logout().then(() => router.replace("/login"))} />
          <SettingsRow icon="trash" iconColor="#ef4444" label="Delete account" onPress={() => {
            Alert.alert("Delete account", "This removes your account and cannot be undone.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: () => deleteAccount().then(() => router.replace("/")) },
            ]);
          }} />
        </View>

        <Text style={styles.footerVersion}>{APP_NAME} v1.0.0</Text>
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
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    margin: 16,
    padding: 16,
    backgroundColor: Colors.dark.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(192, 132, 252, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.3)",
  },
  profileName: {
    fontSize: 16,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  profileStatus: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginTop: 2,
  },
  premiumBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.dark.magenta,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  premiumBadgeText: {
    fontSize: 10,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  upgradeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 14,
    backgroundColor: Colors.dark.magenta,
    borderRadius: 14,
  },
  verifiedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 14,
    backgroundColor: "#1d9bf0",
    borderRadius: 14,
  },
  upgradeBannerTitle: {
    fontSize: 14,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  upgradeBannerDesc: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: "rgba(255,255,255,0.8)",
    marginTop: 1,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginLeft: 20,
    marginTop: 20,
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  rowIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Poppins_500Medium",
    color: "#fff",
  },
  badge: {
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 4,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: "Poppins_600SemiBold",
    color: "#22c55e",
  },
  footerVersion: {
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginTop: 32,
    opacity: 0.6,
  },
});
