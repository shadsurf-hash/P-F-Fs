import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Colors from "@/constants/colors";

const isNative = Platform.OS !== "web";
const s = (web: number, native: number) => (isNative ? native : web);

const STORAGE_KEY = "@photosensitive_warned";

export default function PhotosensitiveWarningModal() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((val) => {
      if (!val) setVisible(true);
    });
  }, []);

  const handleDismiss = () => {
    AsyncStorage.setItem(STORAGE_KEY, "1");
    setVisible(false);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <Pressable style={styles.overlay} onPress={handleDismiss}>
        <View style={styles.card} onStartShouldSetResponder={() => true}>
          <View style={styles.iconCircle}>
            <Ionicons name="warning" size={s(32, 26)} color="#facc15" />
          </View>

          <Text style={styles.title} maxFontSizeMultiplier={1}>
            Photosensitive Warning
          </Text>

          <Text style={styles.body} maxFontSizeMultiplier={1}>
            This app contains flashing lights, colour sequences, and animated visual effects that may affect people with photosensitive epilepsy or other photosensitive conditions.
          </Text>

          <Text style={styles.body} maxFontSizeMultiplier={1}>
            If you or anyone in your household has a photosensitive condition, please consult a doctor before using this app.
          </Text>

          <Pressable
            onPress={handleDismiss}
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.85 : 1 }]}
            testID="button-photosensitive-ok"
          >
            <Text style={styles.btnText} maxFontSizeMultiplier={1}>I Understand</Text>
          </Pressable>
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
    padding: s(28, 22),
    alignItems: "center",
    gap: s(14, 10),
    borderWidth: 1.5,
    borderColor: "rgba(250,204,21,0.3)",
    width: "100%",
    maxWidth: 400,
  },
  iconCircle: {
    width: s(64, 52),
    height: s(64, 52),
    borderRadius: s(32, 26),
    backgroundColor: "rgba(250,204,21,0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(250,204,21,0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: s(4, 2),
  },
  title: {
    fontSize: s(19, 15),
    fontFamily: "Poppins_800ExtraBold",
    color: "#facc15",
    textAlign: "center",
  },
  body: {
    fontSize: s(13, 11),
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: s(20, 16),
  },
  btn: {
    marginTop: s(8, 4),
    backgroundColor: "#facc15",
    paddingVertical: s(13, 11),
    paddingHorizontal: s(40, 32),
    borderRadius: s(12, 10),
  },
  btnText: {
    fontSize: s(15, 13),
    fontFamily: "Poppins_700Bold",
    color: "#1a1a2e",
  },
});
