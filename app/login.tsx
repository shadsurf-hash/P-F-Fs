import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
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
import { APP_NAME } from "@/constants/brand";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { showAppAlert } from "@/components/AppAlert";
import { openWebPath } from "@/lib/links";

WebBrowser.maybeCompleteAuthSession();

function authFailureMessage(message: string, mode: "sign-in" | "sign-up") {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login") || lower.includes("invalid credentials")) {
    return mode === "sign-in"
      ? "No account matches that email and password. Tap Create one, and use a name like wajahatShaw with no spaces."
      : message;
  }
  if (lower.includes("not confirmed")) {
    return "Supabase is still waiting for an email confirmation. Turn off Confirm email under Authentication, then create the account again.";
  }
  return message;
}

function googleClientId() {
  if (Platform.OS === "ios") return process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (Platform.OS === "android") return process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
}

function GoogleSignInButton({ onSignedIn }: { onSignedIn: () => void }) {
  const clientId = googleClientId();
  const [, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    const idToken = response?.type === "success" ? response.params.id_token : "";
    if (!idToken) return;
    supabase.auth.signInWithIdToken({ provider: "google", token: idToken }).then(({ error }) => {
      if (error) {
        showAppAlert("Sign in failed", "Google sign in did not complete.");
        return;
      }
      onSignedIn();
    }).catch(() => {
      showAppAlert("Sign in failed", "Google sign in did not complete.");
    });
  }, [response, onSignedIn]);

  return (
    <Pressable onPress={() => promptAsync()} style={styles.socialButton}>
      <Ionicons name="logo-google" size={22} color="#fff" />
    </Pressable>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { needsUsername, setUsername, isLoggedIn, isAgeVerified, profileReady, ageReady } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [username, setUsernameValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const onSocialSignedIn = useCallback(() => setIsLoading(true), []);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1, { duration: 2000 }), withTiming(0, { duration: 2000 })), -1);
  }, [pulse]);

  useEffect(() => {
    if (!isLoading || !isLoggedIn || !profileReady || !ageReady) return;
    if (needsUsername) {
      setIsLoading(false);
      return;
    }
    const nextRoute = isAgeVerified ? "/(tabs)" : "/age-verify";
    if (router.canDismiss()) router.dismissTo(nextRoute);
    else router.replace(nextRoute);
  }, [isLoading, isLoggedIn, profileReady, ageReady, needsUsername, isAgeVerified]);

  const glowStyle = useAnimatedStyle(() => ({ opacity: interpolate(pulse.value, [0, 1], [0.2, 0.5]) }));

  const clearFieldErrors = () => {
    setNameError(null);
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
  };

  const submitPassword = async () => {
    clearFieldErrors();
    let hasError = false;
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Enter your email");
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Enter a valid email address");
      hasError = true;
    }
    if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      hasError = true;
    }
    if (mode === "sign-up" && !/^[a-zA-Z0-9_]{3,20}$/.test(name.trim())) {
      setNameError("Use 3 to 20 letters, numbers, or underscores");
      hasError = true;
    }
    if (hasError) return;

    setIsLoading(true);
    let signedIn = false;
    try {
      const credentials = { email: email.trim(), password };
      const result = mode === "sign-in"
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp(credentials);
      if (result.error) {
        setFormError(authFailureMessage(result.error.message, mode));
        return;
      }
      if (!result.data.session) {
        setFormError("Confirm email is still on in Supabase. Turn it off, then create the account again.");
        return;
      }
      if (mode === "sign-up") {
        await setUsername(name.trim());
        if (router.canDismiss()) router.dismissTo("/age-verify");
        else router.replace("/age-verify");
        return;
      }
      signedIn = true;
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Try again");
    } finally {
      if (!signedIn) setIsLoading(false);
    }
  };

  const signInWithApple = async () => {
    if (Platform.OS !== "ios") return;
    setFormError(null);
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!credential.identityToken) return;
    const { error } = await supabase.auth.signInWithIdToken({ provider: "apple", token: credential.identityToken });
    if (error) {
      setFormError(error.message);
      return;
    }
    setIsLoading(true);
  };

  const saveUsername = async () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setUsernameError(null);
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username.trim())) {
      setUsernameError("Use 3 to 20 letters, numbers, or underscores");
      return;
    }
    setIsLoading(true);
    try {
      await setUsername(username.trim());
      if (router.canDismiss()) router.dismissTo("/age-verify");
      else router.replace("/age-verify");
    } catch (error) {
      setUsernameError(error instanceof Error ? error.message : "Try another username");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Pressable
        testID="login-back"
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
        style={[styles.backButton, { top: topPad + 8 }]}
      >
        <Ionicons name="chevron-back" size={24} color={Colors.dark.textSecondary} />
      </Pressable>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: topPad + 60 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.logoSection}>
          <View style={styles.logoContainer}>
            <Animated.View style={[styles.logoGlow, glowStyle]} />
            <View style={styles.logoIcon}>
              <Ionicons name="flash" size={32} color={Colors.dark.purpleLight} />
            </View>
          </View>
          <Text style={styles.appName}>{APP_NAME}</Text>
        </View>

        {needsUsername && mode !== "sign-up" ? (
          <View style={styles.form}>
            <View>
              <View style={[styles.inputGroup, usernameError ? styles.inputGroupError : null]}>
                <Ionicons name="person-outline" size={20} color={Colors.dark.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="Username"
                  placeholderTextColor={Colors.dark.textMuted}
                  accessibilityLabel="Username"
                  testID="login-username"
                  value={username}
                  onChangeText={(value) => {
                    setUsernameValue(value);
                    if (usernameError) setUsernameError(null);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              {usernameError ? (
                <Text style={styles.fieldError}>{usernameError}</Text>
              ) : (
                <Text style={styles.fieldHint} testID="login-username-hint">
                  Use 3 to 20 letters, numbers, or underscores
                </Text>
              )}
            </View>
            <Pressable onPress={saveUsername} disabled={isLoading} style={styles.submitButton}>
              <Text style={styles.submitText}>{isLoading ? "Please wait..." : "Continue"}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.form}>
              {mode === "sign-up" ? (
                <View>
                  <View style={[styles.inputGroup, nameError ? styles.inputGroupError : null]}>
                    <Ionicons name="person-outline" size={20} color={Colors.dark.textMuted} />
                    <TextInput
                      style={styles.input}
                      placeholder="Username"
                      placeholderTextColor={Colors.dark.textMuted}
                      accessibilityLabel="Username"
                      testID="login-signup-username"
                      value={name}
                      onChangeText={(value) => {
                        setName(value);
                        if (nameError) setNameError(null);
                      }}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                  {nameError ? (
                    <Text style={styles.fieldError}>{nameError}</Text>
                  ) : (
                    <Text style={styles.fieldHint} testID="login-signup-username-hint">
                      Use 3 to 20 letters, numbers, or underscores
                    </Text>
                  )}
                </View>
              ) : null}
              <View>
                <View style={[styles.inputGroup, emailError ? styles.inputGroupError : null]}>
                  <Ionicons name="mail-outline" size={20} color={Colors.dark.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="Email"
                    placeholderTextColor={Colors.dark.textMuted}
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value);
                      if (emailError) setEmailError(null);
                    }}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoCorrect={false}
                  />
                </View>
                {emailError ? <Text style={styles.fieldError}>{emailError}</Text> : null}
              </View>
              <View>
                <View style={[styles.inputGroup, passwordError ? styles.inputGroupError : null]}>
                  <Ionicons name="lock-closed-outline" size={20} color={Colors.dark.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor={Colors.dark.textMuted}
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      if (passwordError) setPasswordError(null);
                    }}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
                {passwordError ? <Text style={styles.fieldError}>{passwordError}</Text> : null}
              </View>
              {formError ? <Text style={styles.formError}>{formError}</Text> : null}
              <Pressable onPress={submitPassword} disabled={isLoading} style={styles.submitButton}>
                <Text style={styles.submitText}>{isLoading ? "Please wait..." : mode === "sign-in" ? "Sign in" : "Create account"}</Text>
              </Pressable>
              <Pressable
                testID="login-switch-mode"
                onPress={() => {
                  clearFieldErrors();
                  setMode(mode === "sign-in" ? "sign-up" : "sign-in");
                }}
              >
                <Text style={styles.switchText}>{mode === "sign-in" ? "Need an account? Create one" : "Already have an account? Sign in"}</Text>
              </Pressable>
            </View>
            <View style={styles.socialRow}>
              {Platform.OS === "ios" ? (
                <Pressable onPress={signInWithApple} style={styles.socialButton}>
                  <Ionicons name="logo-apple" size={22} color="#fff" />
                </Pressable>
              ) : null}
              {googleClientId() ? <GoogleSignInButton onSignedIn={onSocialSignedIn} /> : null}
            </View>
          </>
        )}
        <Text style={[styles.termsText, { paddingBottom: bottomPad + 16 }]}>
          By continuing, you agree to our{" "}
          <Text
            testID="login-terms-link"
            accessibilityRole="link"
            style={styles.termsLink}
            onPress={() => openWebPath("/terms")}
          >
            Terms of Service
          </Text>
          {" "}and{" "}
          <Text
            testID="login-privacy-link"
            accessibilityRole="link"
            style={styles.termsLink}
            onPress={() => openWebPath("/privacy-policy")}
          >
            Privacy{"\u00A0"}Policy
          </Text>
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  backButton: { position: "absolute", left: 16, zIndex: 10, width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  content: { flexGrow: 1, paddingHorizontal: 24 },
  logoSection: { alignItems: "center", marginBottom: 32 },
  logoContainer: { width: 80, height: 80, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  logoGlow: { position: "absolute", width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.dark.neonGlow },
  logoIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: "rgba(192, 132, 252, 0.15)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(192, 132, 252, 0.3)" },
  appName: { fontSize: 26, fontFamily: "Poppins_800ExtraBold", color: "#fff" },
  form: { gap: 14, marginBottom: 24 },
  inputGroup: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.dark.surfaceElevated, borderRadius: 14, paddingHorizontal: 16, height: 52, gap: 12, borderWidth: 1, borderColor: Colors.dark.border },
  inputGroupError: { borderColor: "#ef4444" },
  input: { flex: 1, fontSize: 15, fontFamily: "Poppins_400Regular", color: "#fff" },
  fieldError: { marginTop: 6, marginLeft: 4, fontSize: 12, fontFamily: "Poppins_500Medium", color: "#ef4444" },
  fieldHint: { marginTop: 6, marginLeft: 4, fontSize: 12, fontFamily: "Poppins_400Regular", color: Colors.dark.textMuted },
  formError: { fontSize: 13, fontFamily: "Poppins_500Medium", color: "#ef4444", textAlign: "center", lineHeight: 18 },
  submitButton: { backgroundColor: Colors.dark.magenta, paddingVertical: 16, borderRadius: 14, alignItems: "center", marginTop: 4 },
  submitText: { fontSize: 16, fontFamily: "Poppins_700Bold", color: "#fff" },
  switchText: { fontSize: 13, fontFamily: "Poppins_500Medium", color: Colors.dark.textSecondary, textAlign: "center" },
  socialRow: { flexDirection: "row", justifyContent: "center", gap: 16, marginBottom: 24 },
  socialButton: { width: 56, height: 56, borderRadius: 16, backgroundColor: Colors.dark.surfaceElevated, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Colors.dark.border },
  termsText: { fontSize: 11, fontFamily: "Poppins_400Regular", color: Colors.dark.textMuted, textAlign: "center", lineHeight: 16 },
  termsLink: { fontFamily: "Poppins_600SemiBold", color: Colors.dark.purpleLight, textDecorationLine: "underline" },
});
