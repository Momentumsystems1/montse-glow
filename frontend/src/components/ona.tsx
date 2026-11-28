import { useEffect } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing, cancelAnimation, makeMutable, useAnimatedStyle, useSharedValue,
  withRepeat, withSequence, withSpring, withTiming
} from "react-native-reanimated";

// Ona is the golden geodesic sphere from the Montse mark, without its letter M.
// Keep tracking hooks compatible with the existing root layout.
export const pointer = { x: makeMutable(-1), y: makeMutable(-1) };
export const trackPointer = (x: number, y: number) => {
  pointer.x.value = x;
  pointer.y.value = y;
};
if (Platform.OS === "web" && typeof document !== "undefined") {
  const follow = (e: any) => trackPointer(e.clientX, e.clientY);
  document.addEventListener("pointerdown", follow, true);
  document.addEventListener("pointermove", follow, true);
}

export type OnaState = "idle" | "listening" | "thinking" | "speaking";

type Props = {
  size?: number;
  onPress?: () => void;
  testID?: string;
  state?: OnaState;
};

// Visible great-circle wireframe over a spherical silhouette.
// Vertices are fixed in the sphere. Animation changes light, not the geometry.
const rings = [-0.72, -0.36, 0, 0.36, 0.72].map((latitude, row) => {
  const y = Math.sin(latitude * Math.PI / 2);
  const radius = Math.cos(latitude * Math.PI / 2);
  const count = row === 0 || row === 2 || row === 4 ? 12 : 10;
  return Array.from({ length: count }, (_, i) => {
    const a = i / count * Math.PI * 2 + (row % 2 ? Math.PI / count : 0);
    return { x: 0.5 + 0.46 * radius * Math.cos(a), y: 0.5 + 0.46 * y, z: Math.sin(a), row, i };
  });
});

const lines: { x1: number; y1: number; x2: number; y2: number; alpha: number }[] = [];
for (let row = 0; row < rings.length; row++) {
  for (let i = 0; i < rings[row].length; i++) {
    const a = rings[row][i];
    const b = rings[row][(i + 1) % rings[row].length];
    lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, alpha: a.z < -0.25 ? 0.22 : 0.8 });
    if (row < rings.length - 1) {
      const next = rings[row + 1];
      for (const index of [Math.floor(i * next.length / rings[row].length), Math.ceil(i * next.length / rings[row].length) % next.length]) {
        const c = next[index];
        lines.push({ x1: a.x, y1: a.y, x2: c.x, y2: c.y, alpha: Math.min(a.z, c.z) < -0.25 ? 0.18 : 0.65 });
      }
    }
  }
}

function Segment({ x1, y1, x2, y2, alpha, diameter }: (typeof lines)[number] & { diameter: number }) {
  const dx = (x2 - x1) * diameter;
  const dy = (y2 - y1) * diameter;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  return <View style={{
    position: "absolute",
    left: x1 * diameter, top: y1 * diameter,
    width: len, height: Math.max(0.65, diameter * 0.009),
    backgroundColor: "#FFC15B", opacity: alpha,
    shadowColor: "#FFAA32", shadowRadius: diameter * 0.035,
    transform: [{ translateY: -Math.max(0.65, diameter * 0.009) / 2 }, { rotate: `${angle}deg` }, { translateX: len / 2 - len / 2 }],
    transformOrigin: "left center"
  }} />;
}

export function OnaMascot({ size = 44, onPress, testID = "ona-mascot", state = "idle" }: Props) {
  const phase = useSharedValue(0);
  const tapScale = useSharedValue(1);
  const spin = useSharedValue(0);
  const active = state !== "idle";
  useEffect(() => {
    phase.value = withRepeat(withTiming(Math.PI * 2, { duration: state === "listening" ? 1700 : state === "speaking" ? 1200 : 4400, easing: Easing.linear }), -1, false);
    spin.value = withRepeat(withTiming(360, { duration: 23000, easing: Easing.linear }), -1, false);
    return () => { cancelAnimation(phase); cancelAnimation(spin); };
  }, [phase, spin, state]);

  const pulse = useAnimatedStyle(() => ({
    transform: [{ scale: tapScale.value * (1 + (active ? 0.07 : 0.025) * Math.sin(phase.value)) }],
    opacity: 0.89 + 0.11 * Math.sin(phase.value)
  }));
  const halo = useAnimatedStyle(() => ({
    opacity: (active ? 0.5 : 0.2) + 0.15 * (1 + Math.sin(phase.value)) / 2,
    transform: [{ scale: 1.08 + 0.08 * Math.sin(phase.value) }]
  }));
  const orbit = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }, { rotateX: "68deg" }]
  }));
  const orbitReverse = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-spin.value * 0.7}deg` }, { rotateY: "70deg" }]
  }));

  const diameter = size * 0.76;
  const margin = (size - diameter) / 2;
  const touch = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    tapScale.value = withSequence(withTiming(1.13, { duration: 140 }), withSpring(1, { damping: 9 }));
    onPress?.();
  };

  const sphere = (
    <View style={{ width: size, height: size, justifyContent: "center", alignItems: "center" }}>
      <Animated.View pointerEvents="none" style={[{
        position: "absolute", left: margin, top: margin, width: diameter, height: diameter,
        backgroundColor: "#F7A437", borderRadius: diameter / 2, shadowColor: "#FFB447",
        shadowOpacity: 0.9, shadowRadius: size * 0.17
      }, halo]} />
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: margin, top: margin, width: diameter, height: diameter }, pulse]}>
        <LinearGradient
          colors={["#FFE9B1", "#AB571B", "#31170F", "#FFB746"]}
          start={{ x: 0.16, y: 0.04 }} end={{ x: 0.9, y: 1 }}
          style={{ ...StyleSheet.absoluteFillObject, borderRadius: diameter / 2, borderWidth: 1, borderColor: "#FFCA74" }}
        />
        {lines.map((l, i) => <Segment key={i} {...l} diameter={diameter} />)}
        {rings.flat().filter(p => p.z >= -0.2).map((p, i) => (
          <View key={i} style={{
            position: "absolute", left: p.x * diameter - 1.2, top: p.y * diameter - 1.2,
            width: Math.max(2, diameter * 0.026), height: Math.max(2, diameter * 0.026),
            borderRadius: diameter * 0.02, backgroundColor: "#FFF0C3",
            shadowColor: "#FFFFFF", shadowRadius: size * 0.05
          }} />
        ))}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{
        position: "absolute", left: margin * 0.4, top: margin * 0.8,
        width: size - margin * 0.8, height: diameter * 0.83,
        borderRadius: size, borderWidth: Math.max(1, size * 0.017),
        borderColor: "#FFBF63", opacity: 0.72
      }, orbit]} />
      <Animated.View pointerEvents="none" style={[{
        position: "absolute", left: margin * 0.4, top: margin * 0.9,
        width: size - margin * 0.8, height: diameter * 0.9,
        borderRadius: size, borderWidth: Math.max(0.8, size * 0.012),
        borderColor: "#FFD99F", opacity: 0.45
      }, orbitReverse]} />
    </View>
  );

  return onPress ? (
    <Pressable testID={testID} onPress={touch} accessibilityRole="button" accessibilityLabel="Ona, asistente virtual">
      {sphere}
    </Pressable>
  ) : <View testID={testID} accessibilityLabel="Ona, asistente virtual">{sphere}</View>;
}
