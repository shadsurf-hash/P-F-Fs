import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Platform,
  ActivityIndicator,
} from "react-native";
import Colors from "@/constants/colors";

const isNative = Platform.OS !== "web";
const s = (web: number, native: number) => (isNative ? native : web);

export type AppAlertButton = {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => unknown | Promise<unknown>;
  loadingText?: string;
  testID?: string;
};

export type AppAlertOptions = {
  title: string;
  message?: string;
  buttons?: AppAlertButton[];
};

type Listener = (options: AppAlertOptions | null) => void;

let listener: Listener | null = null;

export function showAppAlert(
  title: string,
  message?: string,
  buttons?: AppAlertButton[]
) {
  listener?.({
    title,
    message,
    buttons: buttons?.length ? buttons : [{ text: "OK" }],
  });
}

export function AppAlertHost() {
  const [options, setOptions] = useState<AppAlertOptions | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("Please wait...");

  useEffect(() => {
    listener = setOptions;
    return () => {
      listener = null;
    };
  }, []);

  useEffect(() => {
    if (!options) {
      setLoading(false);
      setLoadingText("Please wait...");
    }
  }, [options]);

  const close = () => {
    if (loading) return;
    setOptions(null);
  };

  const handlePress = async (button: AppAlertButton) => {
    if (loading) return;
    if (button.loadingText) {
      setLoadingText(button.loadingText);
      setLoading(true);
      try {
        await button.onPress?.();
      } finally {
        setLoading(false);
        setOptions(null);
      }
      return;
    }
    setOptions(null);
    await button.onPress?.();
  };

  const buttons = options?.buttons ?? [];

  return (
    <Modal
      visible={!!options}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={close}
    >
      <Pressable style={styles.overlay} onPress={close}>
        <View style={styles.card} onStartShouldSetResponder={() => true}>
          <Text style={styles.title}>{options?.title}</Text>
          {options?.message && !loading ? (
            <Text style={styles.message}>{options.message}</Text>
          ) : null}

          {loading ? (
            <View style={styles.loading} testID="app-alert-loading">
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.loadingText}>{loadingText}</Text>
            </View>
          ) : (
            <View style={styles.buttons}>
              {buttons.map((button, index) => {
                const isDestructive = button.style === "destructive";
                const isCancel = button.style === "cancel";
                return (
                  <Pressable
                    key={`${button.text}-${index}`}
                    testID={button.testID}
                    disabled={loading}
                    onPress={() => {
                      void handlePress(button);
                    }}
                    style={({ pressed }) => [
                      styles.button,
                      isDestructive && styles.buttonDestructive,
                      isCancel && styles.buttonCancel,
                      !isDestructive && !isCancel && styles.buttonDefault,
                      { opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        isDestructive && styles.buttonTextDestructive,
                        isCancel && styles.buttonTextCancel,
                      ]}
                    >
                      {button.text}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: s(32, 24),
  },
  card: {
    backgroundColor: Colors.dark.surface,
    borderRadius: s(20, 16),
    padding: s(24, 20),
    width: "100%",
    maxWidth: 400,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: s(12, 10),
  },
  title: {
    fontSize: s(18, 16),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
  },
  message: {
    fontSize: s(14, 13),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: s(21, 19),
  },
  buttons: {
    marginTop: s(8, 6),
    gap: 8,
  },
  button: {
    paddingVertical: s(13, 12),
    borderRadius: s(12, 10),
    alignItems: "center",
  },
  buttonDefault: {
    backgroundColor: Colors.dark.magenta,
  },
  buttonCancel: {
    backgroundColor: Colors.dark.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  buttonDestructive: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.4)",
  },
  buttonText: {
    fontSize: s(15, 14),
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  buttonTextCancel: {
    color: Colors.dark.textSecondary,
    fontFamily: "Poppins_500Medium",
  },
  buttonTextDestructive: {
    color: "#ef4444",
  },
  loading: {
    marginTop: s(8, 6),
    minHeight: s(48, 44),
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: s(8, 6),
  },
  loadingText: {
    fontSize: s(14, 13),
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
    textAlign: "center",
  },
});
