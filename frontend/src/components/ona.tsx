import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { Easing, makeMutable, useAnimatedStyle, useSharedValue, SharedValue, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { onaMoods, useTheme } from "@/src/theme";

// Último punto de la pantalla que ha tocado la clienta
export const pointer = { x: makeMutable(-1), y: makeMutable(-1) };
export const trackPointer = (x: number, y: number) => {
  pointer.x.value = x;
  pointer.y.value = y;
};
if (Platform.OS === "web" && typeof document !== "undefined") {
  document.addEventListener("pointerdown", (e: any) => trackPointer(e.clientX, e.clientY), true);
}

// Geometría del diamante (talla brillante vista desde arriba): vértices en radios 1, 0.68 y 0.38
function diamond(size: number) {
  const c = size / 2;
  const R = size * 0.46;
  const pt = (r: number, deg: number): [number, number] => [c + Math.cos((deg * Math.PI) / 180) * R * r, c + Math.sin((deg * Math.PI) / 180) * R * r];
  const verts: [number, number][] = [];
  for (let i = 0; i < 16; i++) verts.push(pt(1, i * 22.5 - 90)); // 0-15 filetín
  for (let j = 0; j < 8; j++) verts.push(pt(0.68, j * 45 - 67.5)); // 16-23 corona
  for (let i = 0; i < 8; i++) verts.push(pt(0.38, i * 45 - 90)); // 24-31 tabla
  const edges: [number, number][] = [];
  for (let i = 0; i < 16; i++) edges.push([i, (i + 1) % 16]);
  for (let i = 0; i < 8; i++) {
    edges.push([24 + i, 24 + ((i + 1) % 8)], [24 + i, 16 + i], [24 + i, 16 + ((i + 7) % 8)], [24 + i, 2 * i]);
    edges.push([16 + i, 2 * i + 1], [16 + i, 2 * i], [16 + i, (2 * i + 2) % 16]);
  }
  const adj: number[][] = verts.map(() => []);
  edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  return { verts, edges, adj };
}

// Trazo de luz que fluye por una arista y salta a la siguiente, al azar
function Tracer({ g, size, start, fast, energy }: { g: ReturnType<typeof diamond>; size: number; start: number; fast: React.MutableRefObject<boolean>; energy: SharedValue<number> }) {
  const { colors } = useTheme();
  const p = useSharedValue(0);
  const [seg, setSeg] = useState({ x: 0, y: 0, len: 0, ang: 0 });
  useEffect(() => {
    let cur = start;
    let prev = -1;
    let timer: any;
    const step = () => {
      const opts = g.adj[cur].filter((n) => n !== prev);
      const nxt = opts[Math.floor(Math.random() * opts.length)];
      const [x1, y1] = g.verts[cur];
      const [x2, y2] = g.verts[nxt];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const d = (len / size) * (fast.current ? 500 : 2600) + 120;
      setSeg({ x: x1, y: y1, len, ang: Math.atan2(y2 - y1, x2 - x1) });
      p.set(0);
      p.set(withTiming(1, { duration: d, easing: Easing.inOut(Easing.sin) }));
      prev = cur;
      cur = nxt;
      timer = setTimeout(step, d);
    };
    step();
    return () => clearTimeout(timer);
  }, [g, size, start, fast, p]);
  const h = Math.max(1.5, size * 0.03);
  const st = useAnimatedStyle(() => ({
    opacity: Math.sin(Math.PI * p.value) * (0.75 + energy.value * 0.25),
    transform: [{ rotate: `${seg.ang}rad` }, { scaleX: 0.15 + p.value * 0.85 }, { scaleY: 1 + energy.value * 1.2 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: seg.x, top: seg.y - h / 2, width: seg.len, height: h, borderRadius: h, transformOrigin: "0% 50%", boxShadow: `0 0 ${h * 3}px ${h * 0.6}px ${colors.brandPrimary}` }, st]}>
      <LinearGradient colors={[colors.veil, colors.brandSecondary, colors.onSurfaceInverse]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[StyleSheet.absoluteFill, { borderRadius: h }]} />
    </Animated.View>
  );
}

// Masa de luz que gira despacio dentro del orbe; varias superpuestas dan el movimiento orgánico
function Blob({ size, color, r, s, ms, dir, energy }: { size: number; color: string; r: number; s: number; ms: number; dir: number; energy: SharedValue<number> }) {
  const t = useSharedValue(0);
  const pulse = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1, false));
    pulse.set(withRepeat(withTiming(1, { duration: ms * 0.37, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [t, pulse, ms]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${dir * (t.value * 360 + energy.value * 300)}deg` }] }));
  const blob = useAnimatedStyle(() => ({ opacity: 0.55 + pulse.value * 0.3 + energy.value * 0.15, transform: [{ scale: 0.8 + pulse.value * 0.35 + energy.value * 0.5 }] }));
  const d = size * s;
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: size, height: size }, spin]}>
      <Animated.View style={[{ position: "absolute", left: size / 2 - d / 2 + size * r, top: size / 2 - d / 2, width: d, height: d, borderRadius: d, backgroundColor: color, boxShadow: `0 0 ${d * 0.9}px ${d * 0.45}px ${color}` }, blob]} />
    </Animated.View>
  );
}

// Ona, la asistente inteligente de Montse: un orbe vivo (luz líquida que respira) bajo la geometría quieta del diamante.
export function OnaMascot({ size = 44, onPress, testID = "ona-mascot", mood }: { size?: number; onPress?: () => void; testID?: string; mood?: keyof typeof onaMoods }) {
  const { colors } = useTheme();
  const g = useMemo(() => diamond(size), [size]);
  const fast = useRef(false);
  const [touched, setTouched] = useState<keyof typeof onaMoods | null>(null);
  const pal = onaMoods[touched || mood || "calm"];
  const breathe = useSharedValue(0);
  const energy = useSharedValue(0);
  const burst = useSharedValue(0);
  const press = useSharedValue(1);

  useEffect(() => {
    breathe.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [breathe]);

  const aura = useAnimatedStyle(() => ({ opacity: 0.3 + breathe.value * 0.3 + energy.value * 0.4, transform: [{ scale: 1 + breathe.value * 0.06 + energy.value * 0.18 }] }));
  const orb = useAnimatedStyle(() => ({ transform: [{ scale: press.value * (1 + breathe.value * 0.025) }] }));
  const core = useAnimatedStyle(() => ({ opacity: energy.value * 0.85, transform: [{ scale: 0.5 + energy.value * 0.9 }] }));
  const wave = useAnimatedStyle(() => ({ opacity: burst.value > 0 ? 0.8 * (1 - burst.value) : 0, transform: [{ scale: 0.3 + burst.value }] }));

  const tap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    fast.current = true;
    setTouched("alive");
    setTimeout(() => setTouched("think"), 900);
    setTimeout(() => { fast.current = false; setTouched(null); }, 2200);
    press.set(withSequence(withTiming(0.9, { duration: 110 }), withSpring(1, { damping: 6, stiffness: 140 })));
    energy.set(withSequence(withTiming(1, { duration: 350, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 1700, easing: Easing.inOut(Easing.quad) })));
    burst.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 0 })));
    if (onPress) setTimeout(onPress, 700);
  };

  const w = Math.max(0.5, size * 0.008);
  const body = (
    <View style={{ width: size, height: size }}>
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: size * 0.08, top: size * 0.08, width: size * 0.84, height: size * 0.84, borderRadius: size, boxShadow: `0 0 ${size * 0.4}px ${size * 0.1}px ${pal[0]}, 0 0 ${size * 0.25}px ${size * 0.04}px ${pal[1]}` }, aura]} />
      <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, overflow: "hidden" }, orb]}>
        <LinearGradient colors={[colors.orbTop, colors.orbBottom]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        <Blob size={size} color={pal[0]} r={0.2} s={0.34} ms={9000} dir={1} energy={energy} />
        <Blob size={size} color={pal[1]} r={0.24} s={0.28} ms={13000} dir={-1} energy={energy} />
        <Blob size={size} color={pal[2]} r={0.14} s={0.36} ms={17000} dir={1} energy={energy} />
        <Blob size={size} color={pal[3]} r={0.27} s={0.22} ms={11000} dir={-1} energy={energy} />
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: size * 0.3, top: size * 0.3, width: size * 0.4, height: size * 0.4, borderRadius: size, backgroundColor: colors.onSurfaceInverse, boxShadow: `0 0 ${size * 0.3}px ${size * 0.12}px ${colors.brandSecondary}` }, core]} />
        <View pointerEvents="none" style={{ position: "absolute", left: size * 0.04, top: size * 0.04, width: size * 0.92, height: size * 0.92, borderRadius: size, borderWidth: w, borderColor: colors.brandSecondary, opacity: 0.7 }} />
        {g.edges.map(([a, b], i) => {
          const [x1, y1] = g.verts[a];
          const [x2, y2] = g.verts[b];
          const len = Math.hypot(x2 - x1, y2 - y1);
          return <View key={i} pointerEvents="none" style={{ position: "absolute", left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - w / 2, width: len, height: w, backgroundColor: colors.brandSecondary, opacity: 0.5, transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }] }} />;
        })}
        {(size >= 60 ? [0, 4, 9, 13, 18, 22, 27] : [0, 9, 18, 27]).map((s) => <Tracer key={s} g={g} size={size} start={s} fast={fast} energy={energy} />)}
        <LinearGradient pointerEvents="none" colors={[colors.sheen, colors.veil]} start={{ x: 0.3, y: 0 }} end={{ x: 0.6, y: 0.6 }} style={StyleSheet.absoluteFill} />
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: size, height: size, borderRadius: size / 2, borderWidth: size * 0.05, borderColor: colors.brandSecondary }, wave]} />
      </Animated.View>
    </View>
  );

  if (!onPress && size < 60) return <View testID={testID}>{body}</View>;
  return (
    <Pressable testID={testID} onPress={tap} hitSlop={8} accessibilityRole="button" accessibilityLabel="Ona, la asistente de Montse">
      {body}
    </Pressable>
  );
}
