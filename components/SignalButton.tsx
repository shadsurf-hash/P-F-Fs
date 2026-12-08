import React, { useRef } from "react";
import {
  Pressable,
  Text,
  View,
  Platform,
  Linking,
  Alert,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useFindPass } from "@/contexts/FindPassContext";
import { useSignalLimit } from "@/contexts/SignalLimitContext";

export type SignalType = "go" | "maybe" | "stop" | "flirt" | "lava" | "wink" | "fc" | "party" | "find" | "premium" | "sos";

interface SignalConfig {
  label: string;
  color: string;
  borderColor: string;
  bgColor: string;
  iconType: "circle" | "square" | "triangle" | "ionicon";
  iconName?: string;
}

const SIGNAL_CONFIGS: Record<SignalType, SignalConfig> = {
  go: {
    label: "Go",
    color: "#84cc16",
    borderColor: "rgba(132, 204, 22, 0.5)",
    bgColor: "rgba(132, 204, 22, 0.2)",
    iconType: "ionicon",
    iconName: "flash",
  },
  maybe: {
    label: "Maybe",
    color: "#facc15",
    borderColor: "rgba(250, 204, 21, 0.5)",
    bgColor: "rgba(250, 204, 21, 0.2)",
    iconType: "ionicon",
    iconName: "help-circle",
  },
  stop: {
    label: "Stop",
    color: "#ef4444",
    borderColor: "rgba(239, 68, 68, 0.5)",
    bgColor: "rgba(239, 68, 68, 0.2)",
    iconType: "ionicon",
    iconName: "hand-left",
  },
  flirt: {
    label: "Flirt",
    color: "#a855f7",
    borderColor: "rgba(168, 85, 247, 0.5)",
    bgColor: "rgba(168, 85, 247, 0.2)",
    iconType: "ionicon",
    iconName: "heart",
  },
  lava: {
    label: "Lava",
    color: "#ff6b35",
    borderColor: "rgba(255, 107, 53, 0.5)",
    bgColor: "rgba(255, 107, 53, 0.2)",
    iconType: "ionicon",
    iconName: "flame",
  },
  wink: {
    label: "Wink",
    color: "#f472b6",
    borderColor: "rgba(244, 114, 182, 0.5)",
    bgColor: "rgba(244, 114, 182, 0.2)",
    iconType: "ionicon",
    iconName: "eye",
  },
  fc: {
    label: "Fs",
    color: "#fb923c",
    borderColor: "rgba(251, 146, 60, 0.6)",
    bgColor: "rgba(251, 146, 60, 0.2)",
    iconType: "ionicon",
    iconName: "flash",
  },
  party: {
    label: "Party",
    color: "#ff8c00",
    borderColor: "rgba(255, 140, 0, 0.6)",
    bgColor: "rgba(255, 140, 0, 0.2)",
    iconType: "ionicon",
    iconName: "people",
  },
  find: {
    label: "Find",
    color: "#22d3ee",
    borderColor: "rgba(34, 211, 238, 0.5)",
    bgColor: "rgba(34, 211, 238, 0.2)",
    iconType: "ionicon",
    iconName: "location",
  },
  premium: {
    label: "Premium",
    color: "#e040a0",
    borderColor: "rgba(224, 64, 160, 0.5)",
    bgColor: "rgba(224, 64, 160, 0.2)",
    iconType: "ionicon",
    iconName: "diamond",
  },
  sos: {
    label: "000",
    color: "#ff0000",
    borderColor: "rgba(255, 0, 0, 0.6)",
    bgColor: "rgba(255, 0, 0, 0.15)",
    iconType: "ionicon",
    iconName: "shield-checkmark",
  },
};

interface SignalButtonProps {
  type: SignalType;
  size?: number;
  compact?: boolean;
  onPress?: () => void;
  active?: boolean;
  onSignalFired?: (color: string) => void;
}

export default function SignalButton({ type, size, compact, onPress: customOnPress, active, onSignalFired }: SignalButtonProps) {
  const config = SIGNAL_CONFIGS[type];
  const btnSize = size || (compact ? 46 : 52);
  const iconSize = Math.max(12, Math.floor(btnSize * 0.36));
  const fontSize = Math.max(6, Math.floor(btnSize * 0.16));
  const { hasAccess, setShowPremiumGate, setPremiumGateFeature } = useFindPass();
  const { useSignal } = useSignalLimit();
  const isFiringRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const SIGNAL_TYPES: SignalType[] = ["go", "maybe", "stop", "flirt", "lava", "wink"];

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (customOnPress) {
      customOnPress();
      return;
    }
    if (type === "sos") {
      // 000 Emergency is free for every user — safety is never paywalled.
      Alert.alert(
        "Emergency Call",
        "This will call 000 Emergency Services. Continue?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Call 000",
            style: "destructive",
            onPress: () => {
              Linking.openURL("tel:000").catch(() => {
                Alert.alert("Unable to Call", "Phone calls are not supported on this device.");
              });
            },
          },
        ]
      );
      return;
    } else if (type === "fc") {
      router.push("/(tabs)/chat");
    } else if (type === "find") {
      if (hasAccess) {
        router.push("/find");
      } else {
        setPremiumGateFeature("find");
        setShowPremiumGate(true);
      }
    } else if (type === "premium") {
      setShowPremiumGate(true);
    } else if (type === "party") {
      if (hasAccess) {
        router.push("/party");
      } else {
        setPremiumGateFeature("party");
        setShowPremiumGate(true);
      }
    } else if (SIGNAL_TYPES.includes(type)) {
      if (isFiringRef.current) return;
      useSignal();
      isFiringRef.current = true;
      onSignalFired?.(config.color);
      timerRef.current = setTimeout(() => {
        isFiringRef.current = false;
        timerRef.current = null;
        router.push({ pathname: "/signal/[type]", params: { type } });
      }, 250);
      return;
    } else {
      router.push({ pathname: "/signal/[type]", params: { type } });
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        {
          width: btnSize,
          height: btnSize,
          borderRadius: Math.floor(btnSize * 0.22),
          borderWidth: 1.5,
          alignItems: "center" as const,
          justifyContent: "center" as const,
          gap: 1,
          borderColor: active ? config.color : config.borderColor,
          backgroundColor: active ? config.color : config.bgColor,
          transform: [{ scale: pressed ? 0.92 : 1 }],
          opacity: pressed ? 0.8 : 1,
        },
      ]}
      testID={`signal-${type}`}
    >
      <View style={{ alignItems: "center", justifyContent: "center", height: iconSize + 2 }}>
        <Ionicons name={config.iconName as any} size={iconSize} color={active ? "#fff" : config.color} />
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{ fontSize, fontFamily: "Poppins_700Bold", letterSpacing: 0.3, color: active ? "#fff" : config.color, maxWidth: btnSize - 6, textAlign: "center" as const }}
      >{config.label}</Text>
    </Pressable>
  );
}
