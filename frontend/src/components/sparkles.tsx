import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useTheme } from "@/src/theme";

// Puntos de luz posicionados sobre los vértices del emblema (porcentajes del contenedor).
const POINTS = [
  { x: 50, y: 13, s: 18, d: 0 }, { x: 22, y: 28, s: 14, d: 700 }, { x: 78, y: 26, s: 16, d: 1300 },
  { x: 14, y: 52, s: 12, d: 400 }, { x: 86, y: 50, s: 18, d: 1900 }, { x: 30, y: 72, s: 14, d: 1100 },
  { x: 70, y: 73, s: 12, d: 250 }, { x: 50, y: 84, s: 16, d: 1600 }, { x: 62, y: 40, s: 10, d: 2300 },
  { x: 38, y: 44, s: 10, d: 900 },
];

function Sparkle({ x, y, s, d }: { x: number; y: number; s: number; d: number }) {
  const { colors: c } = useTheme();
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(d, withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 1500, easing: Easing.in(Easing.quad) })), -1));
  }, [d, v]);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.4 + v.value * 0.8 }, { rotate: `${v.value * 45}deg` }] }));
  const ray = { position: "absolute" as const, backgroundColor: c.sparkle, borderRadius: 2 };
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: `${x}%`, top: `${y}%`, width: s * 2, height: s * 2, marginLeft: -s, marginTop: -s, alignItems: "center", justifyContent: "center" }, st]}>
      <View style={{ position: "absolute", width: s * 1.2, height: s * 1.2, borderRadius: s, backgroundColor: c.sparkleWarm, opacity: 0.35 }} />
      <View style={[ray, { width: 2, height: s * 2 }]} />
      <View style={[ray, { width: s * 2, height: 2 }]} />
      <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.sparkle }} />
    </Animated.View>
  );
}

// Haz de luz que barre lentamente la escena.
function Sweep() {
  const { colors: c } = useTheme();
  const t = useSharedValue(0);
  useEffect(() => { t.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true); }, [t]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: -160 + t.value * 420 }, { rotate: "18deg" }], opacity: 0.18 + t.value * 0.12 }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -60, bottom: -60, width: 70, backgroundColor: c.sparkle }, st]} />;
}

export function SparkleField({ testID }: { testID?: string }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]} testID={testID}>
      <Sweep />
      {POINTS.map((p, i) => <Sparkle key={i} {...p} />)}
    </View>
  );
}
