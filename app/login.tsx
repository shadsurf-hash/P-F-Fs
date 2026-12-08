import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const pulse = useSharedValue(0);

  React.useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000 }),
        withTiming(0, { duration: 2000 })
      ),
      -1
    );
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.2, 0.5]),
  }));

  const handleSubmit = async () => {
    if (!username.trim()) {
      Alert.alert("Required", "Please enter a username");
      return;
    }
    if (!password.trim()) {
      Alert.alert("Required", "Please enter a password");
      return;
    }
    if (!isLogin && !email.trim()) {
      Alert.alert("Required", "Please enter your email");
      return;
    }

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    setIsLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await login(username.trim());
      router.push("/age-verify");
    } catch (e) {
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <Pressable
        onPress={() => router.back()}
        style={[styles.backButton, { top: topPad + 8 }]}
      >
        <Ionicons name="chevron-back" size={24} color={Colors.dark.textSecondary} />
      </Pressable>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: topPad + 60 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoSection}>
          <View style={styles.logoContainer}>
            <Animated.View style={[styles.logoGlow, glowStyle]} />
            <View style={styles.logoIcon}>
              <Ionicons name="flash" size={32} color={Colors.dark.purpleLight} />
            </View>
          </View>
          <Text style={styles.appName}>Purple Flirt</Text>
          <Text style={styles.appTagline}>Lava Lamp of Love</Text>
        </View>

        <View style={styles.tabRow}>
          <Pressable
            onPress={() => setIsLogin(true)}
            style={[styles.tab, isLogin && styles.tabActive]}
          >
            <Text style={[styles.tabText, isLogin && styles.tabTextActive]}>
              Sign In
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setIsLogin(false)}
            style={[styles.tab, !isLogin && styles.tabActive]}
          >
            <Text style={[styles.tabText, !isLogin && styles.tabTextActive]}>
              Create Account
            </Text>
          </Pressable>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Ionicons name="person-outline" size={20} color={Colors.dark.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor={Colors.dark.textMuted}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {!isLogin ? (
            <View style={styles.inputGroup}>
              <Ionicons name="mail-outline" size={20} color={Colors.dark.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={Colors.dark.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Ionicons name="lock-closed-outline" size={20} color={Colors.dark.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={Colors.dark.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={Colors.dark.textMuted}
              />
            </Pressable>
          </View>

          {isLogin ? (
            <Pressable style={styles.forgotRow}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </Pressable>
          ) : null}

          <Pressable
            testID="submit-button"
            onPress={handleSubmit}
            disabled={isLoading}
            style={({ pressed }) => [
              styles.submitButton,
              { opacity: isLoading ? 0.6 : pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={styles.submitText}>
              {isLoading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or continue with</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.socialRow}>
          <Pressable style={styles.socialButton}>
            <Ionicons name="logo-apple" size={22} color="#fff" />
          </Pressable>
          <Pressable style={styles.socialButton}>
            <Ionicons name="logo-google" size={22} color="#fff" />
          </Pressable>
        </View>

        <Text style={[styles.termsText, { paddingBottom: bottomPad + 16 }]}>
          By continuing, you agree to our Terms of Service and Privacy Policy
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
  backButton: {
    position: "absolute",
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  logoSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  logoContainer: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  logoGlow: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.dark.neonGlow,
  },
  logoIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "rgba(192, 132, 252, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.3)",
  },
  appName: {
    fontSize: 26,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
  },
  appTagline: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
    letterSpacing: 1,
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    padding: 4,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 12,
  },
  tabActive: {
    backgroundColor: Colors.dark.surfaceElevated,
  },
  tabText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  tabTextActive: {
    color: Colors.dark.purpleLight,
    fontFamily: "Poppins_600SemiBold",
  },
  form: {
    gap: 14,
    marginBottom: 24,
  },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Poppins_400Regular",
    color: "#fff",
  },
  forgotRow: {
    alignItems: "flex-end",
  },
  forgotText: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.purpleLight,
  },
  submitButton: {
    backgroundColor: Colors.dark.magenta,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 4,
  },
  submitText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.dark.border,
  },
  dividerText: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
  },
  socialRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginBottom: 24,
  },
  socialButton: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.dark.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  termsText: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textAlign: "center",
    lineHeight: 16,
  },
});
