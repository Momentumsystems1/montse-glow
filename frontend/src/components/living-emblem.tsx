import { useEffect, useState } from "react";
import { LayoutChangeEvent, Platform, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { DeviceMotion } from "expo-sensors";
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useTheme } from "@/src/theme";

// Tamaño original de la foto del emblema y puntos de luz reales (vértices, «M» y reflejo del suelo).
const IMG = { w: 1195, h: 1316 };
const FLARES = [
  { x: 597, y: 300, s: 26, d: 0 }, { x: 790, y: 383, s: 22, d: 900 }, { x: 410, y: 392, s: 20, d: 1600 },
  { x: 295, y: 290, s: 18, d: 500 }, { x: 885, y: 292, s: 20, d: 2200 }, { x: 418, y: 700, s: 18, d: 1200 },
  { x: 783, y: 692, s: 20, d: 300 }, { x: 597, y: 770, s: 24, d: 2600 }, { x: 500, y: 420, s: 14, d: 1900 },
  { x: 690, y: 420, s: 14, d: 700 }, { x: 590, y: 945, s: 28, d: 1400 }, { x: 597, y: 1030, s: 34, d: 400 },
  { x: 597, y: 135, s: 18, d: 2900 }, { x: 330, y: 1015, s: 16, d: 2000 }, { x: 870, y: 1015, s: 16, d: 1100 },
];

function Flare({ x, y, s, d, c }: { x: number; y: number; s: number; d: number; c: ReturnType<typeof useTheme>["colors"] }) {
  const v = useSharedValue(0);
  useEffect(() => {
    // Destello irregular: subida rápida, pico, caída lenta y pausa, como la luz en el cristal.
    v.value = withDelay(d, withRepeat(withSequence(
      withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }),
      withTiming(0.55, { duration: 500 }),
      withTiming(0.9, { duration: 400 }),
      withTiming(0, { duration: 1600, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: 1200 + (d % 900) }),
    ), -1));
  }, [d, v]);
  const glow = useAnimatedStyle(() => ({ opacity: v.value * 0.55, transform: [{ scale: 0.6 + v.value * 0.6 }] }));
  const star = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.3 + v.value * 0.9 }, { rotate: `${v.value * 12}deg` }] }));
  const streak = useAnimatedStyle(() => ({ opacity: v.value * 0.35, transform: [{ scaleX: 0.4 + v.value * 1.1 }] }));
  const box = { position: "absolute" as const, left: x - s * 3, top: y - s * 3, width: s * 6, height: s * 6, alignItems: "center" as const, justifyContent: "center" as const };
  return (
    <View pointerEvents="none" style={box}>
      <Animated.View style={[{ position: "absolute", width: s * 2.4, height: s * 2.4, borderRadius: s * 1.2, backgroundColor: c.sparkleWarm }, glow]} />
      <Animated.View style={[{ position: "absolute", width: s * 6, height: 1.5, borderRadius: 1, backgroundColor: c.sparkle }, streak]} />
      <Animated.View style={[{ position: "absolute", alignItems: "center", justifyContent: "center" }, star]}>
        <View style={{ position: "absolute", width: 2, height: s * 2.2, borderRadius: 1, backgroundColor: c.sparkle }} />
        <View style={{ position: "absolute", width: s * 2.2, height: 2, borderRadius: 1, backgroundColor: c.sparkle }} />
        <View style={{ position: "absolute", width: 1.5, height: s * 1.1, borderRadius: 1, backgroundColor: c.sparkle, transform: [{ rotate: "45deg" }] }} />
        <View style={{ position: "absolute", width: 1.5, height: s * 1.1, borderRadius: 1, backgroundColor: c.sparkle, transform: [{ rotate: "-45deg" }] }} />
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.sparkle }} />
      </Animated.View>
    </View>
  );
}

// Ondas de luz sobre el reflejo del suelo.
function Caustic({ x, y, k, c, delay }: { x: number; y: number; k: number; c: ReturnType<typeof useTheme>["colors"]; delay: number }) {
  const w = 720 * k; const h = 100 * k;
  const v = useSharedValue(0);
  useEffect(() => { v.value = withDelay(delay, withRepeat(withTiming(1, { duration: 4200, easing: Easing.out(Easing.quad) }), -1)); }, [delay, v]);
  const st = useAnimatedStyle(() => ({ opacity: (1 - v.value) * 0.45, transform: [{ scaleX: 0.5 + v.value * 1.3 }, { scaleY: 0.5 + v.value * 1.3 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: w / 2, borderWidth: 2, borderColor: c.sparkle }, st]} />;
}

function useTilt(): [SharedValue<number>, SharedValue<number>] {
  const tx = useSharedValue(0); const ty = useSharedValue(0);
  useEffect(() => {
    if (Platform.OS === "web") return;
    let sub: { remove: () => void } | undefined;
    DeviceMotion.isAvailableAsync().then((ok) => {
      if (!ok) return;
      DeviceMotion.setUpdateInterval(60);
      sub = DeviceMotion.addListener(({ rotation }) => {
        if (!rotation) return;
        tx.value = withSpring(Math.max(-1, Math.min(1, rotation.gamma)) * 14, { damping: 18 });
        ty.value = withSpring(Math.max(-1, Math.min(1, rotation.beta - 0.6)) * 10, { damping: 18 });
      });
    }).catch(() => undefined);
    return () => sub?.remove();
  }, [tx, ty]);
  return [tx, ty];
}

// Foto a pantalla completa con luz viva: zoom lento, destellos sobre los vértices, ondas y paralaje al inclinar el móvil.
export function LivingEmblem({ uri, testID }: { uri: string; testID?: string }) {
  const { colors: c } = useTheme();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const breathe = useSharedValue(0);
  const [tx, ty] = useTilt();
  useEffect(() => { breathe.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin) }), -1, true); }, [breathe]);
  const k = box.w ? Math.max(box.w / IMG.w, box.h / IMG.h) * 1.06 : 0;
  const ox = (box.w - IMG.w * k) / 2; const oy = (box.h - IMG.h * k) / 2;
  const scene = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: 1 + breathe.value * 0.035 }] }));
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: -box.w * 0.6 + breathe.value * box.w * 1.6 }, { rotate: "20deg" }], opacity: 0.1 + breathe.value * 0.1 }));
  return (
    <View testID={testID} style={[StyleSheet.absoluteFill, { overflow: "hidden", backgroundColor: c.emblemTone }]} onLayout={(e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {k > 0 && (
        <Animated.View style={[{ position: "absolute", left: ox, top: oy, width: IMG.w * k, height: IMG.h * k }, scene]}>
          <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="fill" transition={500} />
          <Caustic x={597 * k} y={1020 * k} k={k} c={c} delay={0} />
          <Caustic x={597 * k} y={1020 * k} k={k} c={c} delay={2100} />
          {FLARES.map((f, i) => <Flare key={i} x={f.x * k} y={f.y * k} s={Math.max(9, f.s * k * 1.5)} d={f.d} c={c} />)}
        </Animated.View>
      )}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -120, bottom: -120, width: 90, backgroundColor: c.sparkle }, sweep]} />
    </View>
  );
}
