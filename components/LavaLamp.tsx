import React, { useEffect } from "react";
import { View, Dimensions } from "react-native";
import { Image } from "expo-image";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  withSequence,
  interpolate,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";

const lampBodyImage = require("@/assets/images/lava-lamp-body.png");
const SCREEN_W = Dimensions.get("window").width;
const SCREEN_H = Dimensions.get("window").height;
const PULSE_DURATION = 2800;

interface HeartBlobProps {
  delay: number;
  startX: number;
  size: number;
  color: string;
  duration: number;
  travelRange: number;
  centerY: number;
}

function HeartBlob({ delay, startX, size, color, duration, travelRange, centerY }: HeartBlobProps) {
  const progress = useSharedValue(0);
  const wobble = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration }),
        -1,
        true
      )
    );
    wobble.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: duration * 0.4 }),
          withTiming(-1, { duration: duration * 0.4 }),
          withTiming(0, { duration: duration * 0.2 })
        ),
        -1
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(progress.value, [0, 1], [travelRange * 0.35, -travelRange * 0.35]);
    const translateX = wobble.value * 8;
    const scale = interpolate(progress.value, [0, 0.3, 0.7, 1], [0.55, 1.1, 1, 0.6]);
    const opacity = interpolate(progress.value, [0, 0.08, 0.85, 1], [0.2, 0.92, 0.88, 0.2]);

    return {
      transform: [{ translateY }, { translateX: startX + translateX }, { scale }],
      opacity,
    };
  });

  return (
    <Animated.View style={[{
      position: "absolute" as const,
      alignSelf: "center",
      top: centerY,
    }, animatedStyle]}>
      <Ionicons name="heart" size={size} color={color} />
    </Animated.View>
  );
}

function RadarRing({ delay, maxScale, color, borderW }: {
  delay: number;
  maxScale: number;
  color: string;
  borderW: number;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: PULSE_DURATION, easing: Easing.out(Easing.quad) }),
        -1
      )
    );
  }, []);

  const style = useAnimatedStyle(() => {
    const scale = interpolate(pulse.value, [0, 1], [0.3, maxScale]);
    const opacity = interpolate(pulse.value, [0, 0.05, 0.4, 0.75, 1], [0, 0.5, 0.3, 0.1, 0]);
    return { transform: [{ scale }], opacity };
  });

  return (
    <Animated.View style={[{
      position: "absolute",
      width: 100,
      height: 100,
      borderRadius: 50,
      borderWidth: borderW,
      borderColor: color,
      backgroundColor: "transparent",
    }, style]} />
  );
}

interface LavaLampProps {
  availableHeight?: number;
  availableWidth?: number;
}

export default function LavaLamp({ availableHeight, availableWidth }: LavaLampProps) {
  let lampHeight: number;
  if (availableHeight) {
    lampHeight = Math.min(Math.max(availableHeight * 0.95, 220), 750);
  } else {
    lampHeight = 400;
  }
  const lampWidth = availableWidth
    ? Math.min(lampHeight * 0.55, availableWidth)
    : lampHeight * 0.55;

  const glowPulse = useSharedValue(0);

  useEffect(() => {
    glowPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: PULSE_DURATION * 0.45, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: PULSE_DURATION * 0.55, easing: Easing.in(Easing.quad) })
      ),
      -1
    );
  }, []);

  const lampPulseStyle = useAnimatedStyle(() => {
    const opacity = interpolate(glowPulse.value, [0, 1], [0.75, 1]);
    return { opacity };
  });

  const outerGlowStyle = useAnimatedStyle(() => {
    const opacity = interpolate(glowPulse.value, [0, 1], [0.03, 0.8]);
    const scale = interpolate(glowPulse.value, [0, 1], [0.85, 1.15]);
    return { opacity, transform: [{ scale }] };
  });

  const stripePulseStyle = useAnimatedStyle(() => {
    const opacity = interpolate(glowPulse.value, [0, 1], [0.02, 0.35]);
    return { opacity };
  });

  const bgPulseStyle = useAnimatedStyle(() => {
    const opacity = interpolate(glowPulse.value, [0, 1], [0, 0.12]);
    return { opacity };
  });

  const heartScale = Math.max(lampHeight / 300, 0.5);
  const glassCenter = lampHeight * 0.38;
  const travelRange = lampHeight * 0.35;

  const hearts: HeartBlobProps[] = [
    { delay: 0, startX: -3, size: Math.round(26 * heartScale), color: "#ff69b4", duration: 5500, travelRange, centerY: glassCenter },
    { delay: 500, startX: 6, size: Math.round(14 * heartScale), color: "#c084fc", duration: 6800, travelRange, centerY: glassCenter },
    { delay: 1000, startX: -8, size: Math.round(20 * heartScale), color: "#22d3ee", duration: 5200, travelRange, centerY: glassCenter },
    { delay: 1500, startX: 2, size: Math.round(30 * heartScale), color: "#e040a0", duration: 6200, travelRange, centerY: glassCenter },
    { delay: 2000, startX: -5, size: Math.round(12 * heartScale), color: "#ef4444", duration: 4800, travelRange, centerY: glassCenter },
    { delay: 250, startX: 8, size: Math.round(24 * heartScale), color: "#ff8c00", duration: 5800, travelRange, centerY: glassCenter },
    { delay: 750, startX: -6, size: Math.round(10 * heartScale), color: "#9b59b6", duration: 7200, travelRange, centerY: glassCenter },
    { delay: 1250, startX: 4, size: Math.round(18 * heartScale), color: "#ef4444", duration: 5400, travelRange, centerY: glassCenter },
  ];

  const maxRingScale = Math.max(SCREEN_W, SCREEN_H) / 50;

  return (
    <View
      pointerEvents="none"
      style={{
      alignItems: "center",
      justifyContent: "center",
      width: lampWidth,
      height: lampHeight,
      overflow: "visible",
    }}>
      <Animated.View style={[{
        position: "absolute",
        width: Math.max(SCREEN_W, SCREEN_H) * 1.5,
        height: Math.max(SCREEN_W, SCREEN_H) * 1.5,
        borderRadius: Math.max(SCREEN_W, SCREEN_H) * 0.75,
        backgroundColor: "rgba(120, 50, 220, 1)",
      }, bgPulseStyle]} />

      <Animated.View style={[{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: -SCREEN_W * 0.5,
        right: -SCREEN_W * 0.5,
        flexDirection: "row",
        justifyContent: "space-evenly",
        alignItems: "stretch",
      }, stripePulseStyle]}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
          <View
            key={i}
            style={{
              width: i % 2 === 0 ? 5 : 3,
              height: "100%",
              backgroundColor: i % 3 === 0 ? "#a855f7" : i % 3 === 1 ? "#3b82f6" : "#7c3aed",
              borderRadius: 2,
            }}
          />
        ))}
      </Animated.View>

      <RadarRing delay={0} maxScale={maxRingScale} color="rgba(168, 85, 247, 0.5)" borderW={2.5} />
      <RadarRing delay={PULSE_DURATION * 0.25} maxScale={maxRingScale} color="rgba(56, 189, 248, 0.4)" borderW={2} />
      <RadarRing delay={PULSE_DURATION * 0.5} maxScale={maxRingScale} color="rgba(224, 64, 160, 0.4)" borderW={2} />
      <RadarRing delay={PULSE_DURATION * 0.75} maxScale={maxRingScale} color="rgba(168, 85, 247, 0.35)" borderW={1.5} />

      <Animated.View style={[{
        position: "absolute" as const,
        width: lampWidth + 50,
        height: lampHeight + 30,
        borderRadius: (lampWidth + 50) / 2,
        backgroundColor: "rgba(120, 50, 220, 0.25)",
      }, outerGlowStyle]} />

      <Animated.View style={[{
        width: lampWidth,
        height: lampHeight,
        alignItems: "center",
        justifyContent: "center",
      }, lampPulseStyle]}>
        <Image
          source={lampBodyImage}
          style={{
            width: lampWidth,
            height: lampHeight,
            position: "absolute",
          }}
          contentFit="contain"
          cachePolicy="memory-disk"
        />

        <View style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: "center",
          overflow: "hidden",
        }}>
          {hearts.map((heart, i) => (
            <HeartBlob key={i} {...heart} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}
