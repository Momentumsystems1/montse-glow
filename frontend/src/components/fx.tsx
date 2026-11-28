// Efectos visuales compartidos: fondo en movimiento, cristal, entradas escalonadas, contadores y celebración.
import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { Easing, FadeInDown, SharedValue, interpolate, makeMutable, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { fonts, radius, useTheme } from "@/src/theme";

// Desplazamiento de la pantalla activa: el fondo se mueve con él para dar profundidad.
export const scrollY = makeMutable(0);

export function useScrollDepth() {
  return useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
}

function Blob({ color, size, x, y, dx, dy, duration, depth }: { color: string; size: number; x: `${number}%`; y: `${number}%`; dx: number; dy: number; duration: number; depth: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [t, duration]);
  const st = useAnimatedStyle(() => ({
    transform: [{ translateX: t.value * dx }, { translateY: t.value * dy - Math.min(scrollY.value, 600) * depth }, { scale: 1 + t.value * 0.25 }],
  }));
  return <Animated.View style={[{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: color, boxShadow: `0 0 ${size}px ${size * 0.6}px ${color}` }, st]} />;
}

// Fondo «cristal luminoso»: degradado perla con luces doradas que se mueven despacio.
export function Aurora({ subtle }: { subtle?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: "hidden", opacity: subtle ? 0.6 : 1 }]} pointerEvents="none" testID="aurora-background">
      <LinearGradient colors={[colors.surface, colors.auroraMid, colors.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[colors.glowRose, colors.veil, colors.brandTertiary]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <Blob color={colors.glow} size={90} x="68%" y="6%" dx={-70} dy={60} duration={9000} depth={0.25} />
      <Blob color={colors.glowRose} size={80} x="4%" y="34%" dx={80} dy={-50} duration={12000} depth={0.4} />
      <Blob color={colors.glowSoft} size={100} x="56%" y="70%" dx={-90} dy={-70} duration={14000} depth={0.15} />
    </View>
  );
}

// Entrada escalonada: cada bloque sube y aparece con un pequeño retraso.
export function Rise({ index = 0, children, style, testID }: { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  return (
    <Animated.View testID={testID} style={style} entering={FadeInDown.delay(Math.min(index, 10) * 60).duration(450).easing(Easing.out(Easing.cubic))}>
      {children}
    </Animated.View>
  );
}

// Superficie de cristal con desenfoque (barra inferior, cabeceras).
export function Glass({ children, style, intensity = 60, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; intensity?: number; testID?: string }) {
  const { colors } = useTheme();
  return (
    <BlurView testID={testID} intensity={intensity} tint="light" style={[{ overflow: "hidden", backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassBorder }, style]}>
      {children}
    </BlurView>
  );
}

// Tarjeta protagonista: tinta profunda con luz dorada viva y un brillo que la recorre.
export function HeroCard({ children, style, outerStyle, testID }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; outerStyle?: StyleProp<ViewStyle>; testID?: string }) {
  const { colors } = useTheme();
  const t = useSharedValue(0);
  const sheen = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: 7000, easing: Easing.inOut(Easing.sin) }), -1, true));
    sheen.set(withRepeat(withDelay(2600, withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.quad) })), -1, false));
  }, [t, sheen]);
  const glow = useAnimatedStyle(() => ({ transform: [{ translateX: -t.value * 120 }, { translateY: t.value * 50 }, { scale: 1 + t.value * 0.4 }] }));
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(sheen.value, [0, 1], [-220, 520]) }, { rotate: "18deg" }] }));
  return (
    <View testID={testID} style={[{ borderRadius: radius.lg, overflow: "hidden", borderWidth: 1, borderColor: colors.borderStrong, boxShadow: `0 14px 30px ${colors.shadow}` }, outerStyle]}>
      <LinearGradient colors={[colors.inkTop, colors.surfaceInverse]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Animated.View pointerEvents="none" style={[{ position: "absolute", right: -10, top: -20, width: 70, height: 70, borderRadius: 35, backgroundColor: colors.glow, boxShadow: `0 0 90px 50px ${colors.glow}`, opacity: 0.55 }, glow]} />
      <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -60, bottom: -60, width: 70 }, sweep]}>
        <LinearGradient colors={[colors.veil, colors.sheen, colors.veil]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={style}>{children}</View>
    </View>
  );
}

// Número que cuenta hasta su valor.
export function Counter({ value, size = 40, style, testID, ms = 1000 }: { value: number; size?: number; style?: StyleProp<TextStyle>; testID?: string; ms?: number }) {
  const { colors } = useTheme();
  const [n, setN] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = Date.now();
    const a = from.current;
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (Date.now() - start) / ms);
      setN(Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value, ms]);
  return <Text testID={testID} style={[{ fontFamily: fonts.displaySemi, fontSize: size * 0.72, lineHeight: size * 1.02, letterSpacing: -0.8, color: colors.onSurface }, style]}>{n}</Text>;
}

// Barra de progreso que se llena con animación.
export function Progress({ value, height = 6, track, delay = 250 }: { value: number; height?: number; track?: string; delay?: number }) {
  const { colors } = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(delay, withTiming(Math.max(0, Math.min(1, value || 0)), { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [p, value, delay]);
  const st = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track || colors.surfaceTertiary, overflow: "hidden" }}>
      <Animated.View style={[{ height, borderRadius: height / 2, overflow: "hidden" }, st]}>
        <LinearGradient colors={[colors.brandSecondary, colors.brandPrimary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const PARTS = Array.from({ length: 22 }, (_, i) => {
  const r = (k: number) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { angle: (i / 22) * Math.PI * 2 + r(1) * 0.5, dist: 90 + r(2) * 130, size: 6 + r(3) * 8, spin: 180 + r(4) * 540, round: r(5) > 0.5, tone: i % 3 };
});

function Particle({ p, part }: { p: SharedValue<number>; part: (typeof PARTS)[number] }) {
  const { colors } = useTheme();
  const st = useAnimatedStyle(() => {
    const e = 1 - Math.pow(1 - p.value, 3);
    return {
      opacity: p.value < 0.65 ? 1 : Math.max(0, (1 - p.value) / 0.35),
      transform: [{ translateX: Math.cos(part.angle) * part.dist * e }, { translateY: Math.sin(part.angle) * part.dist * e + 240 * p.value * p.value }, { rotate: `${p.value * part.spin}deg` }, { scale: 1 - p.value * 0.35 }],
    };
  });
  const color = [colors.brandPrimary, colors.brandSecondary, colors.brand][part.tone];
  return <Animated.View style={[{ position: "absolute", width: part.size, height: part.round ? part.size : part.size * 0.45, borderRadius: part.round ? part.size / 2 : 2, backgroundColor: color }, st]} />;
}

// Celebración: estallido de partículas doradas. Se lanza cada vez que cambia `fire` (> 0).
export function Celebration({ fire }: { fire: number }) {
  const p = useSharedValue(1);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!fire) return;
    setOn(true);
    p.set(0);
    p.set(withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const t = setTimeout(() => setOn(false), 1800);
    return () => clearTimeout(t);
  }, [fire, p]);
  if (!on) return null;
  return (
    <View pointerEvents="none" testID="celebration" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", zIndex: 50 }]}>
      {PARTS.map((part, i) => <Particle key={i} p={p} part={part} />)}
    </View>
  );
}

// Tarjeta que, al tocarla, se encuadra (crece un poco) y gira para enseñar su reverso.
export function FlipCard({ front, back, style, testID }: { front: React.ReactNode; back: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const [flipped, setFlipped] = useState(false);
  const rot = useSharedValue(0);
  const frame = useSharedValue(1);
  const toggle = () => {
    Haptics.selectionAsync().catch(() => {});
    setFlipped(!flipped);
    frame.set(withSequence(withTiming(1.05, { duration: 160 }), withSpring(1, { damping: 12 })));
    rot.set(withTiming(flipped ? 0 : 180, { duration: 600, easing: Easing.inOut(Easing.cubic) }));
  };
  const a = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { scale: frame.value }, { rotateY: `${rot.value}deg` }], opacity: rot.value < 90 ? 1 : 0 }));
  const b = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { scale: frame.value }, { rotateY: `${rot.value + 180}deg` }], opacity: rot.value >= 90 ? 1 : 0 }));
  return (
    <Pressable testID={testID} onPress={toggle}>
      <Animated.View style={[style, a]} pointerEvents={flipped ? "none" : "auto"}>{front}</Animated.View>
      <Animated.View style={[style, StyleSheet.absoluteFill, b]} pointerEvents={flipped ? "auto" : "none"}>{back}</Animated.View>
    </Pressable>
  );
}
