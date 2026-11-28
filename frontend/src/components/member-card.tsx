// Tarjeta de socia con material realista por nivel: marfil, plata, oro y platino.
import React, { useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Feather from "@/src/components/icon";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from "react-native-reanimated";
import { Counter } from "@/src/components/fx";
import { fonts, materials } from "@/src/theme";

const RATIO = 1.586; // proporción de una tarjeta real
const LINES = Array.from({ length: 54 }, (_, i) => {
  const r = ((Math.sin(i * 91.7) * 43758.5453) % 1 + 1) % 1;
  return { o: 0.25 + r * 0.75, light: i % 2 === 0, h: r > 0.8 ? 2 : 1 };
});
const SPRING = { damping: 14, stiffness: 120 };

export function MemberCard({ name, points, tier, since, testID }: { name: string; points: number; tier: string; since?: string; testID?: string }) {
  const m = materials[tier as keyof typeof materials] || materials.Marfil;
  const [w, setW] = useState(0);
  const h = w / RATIO;
  const idle = useSharedValue(0);
  const tx = useSharedValue(0); // inclinación por el dedo: -1..1
  const ty = useSharedValue(0);

  useEffect(() => {
    idle.set(withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [idle]);

  const tilt = (x: number, y: number) => {
    if (!w) return;
    tx.set(withSpring(Math.max(-1, Math.min(1, (x / w) * 2 - 1)), SPRING));
    ty.set(withSpring(Math.max(-1, Math.min(1, (y / h) * 2 - 1)), SPRING));
  };
  const rest = () => {
    tx.set(withSpring(0, SPRING));
    ty.set(withSpring(0, SPRING));
  };

  const card = useAnimatedStyle(() => {
    const sway = (idle.value - 0.5) * 2; // -1..1
    return { transform: [{ perspective: 900 }, { rotateY: `${tx.value * 12 + sway * 4}deg` }, { rotateX: `${-ty.value * 9 + sway * 1.5}deg` }] };
  });
  // El reflejo recorre la tarjeta según su inclinación, como la luz sobre un material real
  const glare = useAnimatedStyle(() => {
    const k = Math.max(-1, Math.min(1, tx.value + (idle.value - 0.5) * 1.4));
    return { transform: [{ translateX: interpolate(k, [-1, 1], [-w * 0.75, w * 0.75]) }, { rotate: "20deg" }], opacity: 0.55 + Math.abs(k) * 0.45 };
  });

  const emboss = { textShadowColor: m.emboss, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0.5 };
  const web: any = Platform.OS === "web" ? { onPointerMove: (e: any) => tilt(e.nativeEvent.offsetX, e.nativeEvent.offsetY), onPointerLeave: rest } : {};

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: h || 200 }}>
      {w ? (
        <Animated.View
          testID={testID}
          {...web}
          onTouchStart={(e) => tilt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
          onTouchMove={(e) => tilt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
          onTouchEnd={rest}
          onTouchCancel={rest}
          style={[{ width: w, height: h, borderRadius: 18, boxShadow: `0 18px 34px ${m.shadow}, 0 3px 6px ${m.shadow}` }, card]}
        >
          <View style={[styles.face, { borderTopColor: m.edgeLight, borderLeftColor: m.edgeLight, borderBottomColor: m.edgeDark, borderRightColor: m.edgeDark }]} pointerEvents="none">
            <LinearGradient colors={m.base as any} locations={[0, 0.28, 0.5, 0.76, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            {/* textura del material: cepillado del metal / veta del marfil */}
            <View style={[StyleSheet.absoluteFill, { justifyContent: "space-between", opacity: m.grain }]}>
              {LINES.map((l, i) => <View key={i} style={{ height: l.h, opacity: l.o, backgroundColor: l.light ? m.edgeLight : m.edgeDark }} />)}
            </View>
            <LinearGradient colors={[m.clear, m.sheenSoft, m.clear]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { height: "55%" }]} />
            <Animated.View style={[{ position: "absolute", top: -h * 0.5, bottom: -h * 0.5, left: w * 0.3, width: w * 0.4 }, glare]}>
              <LinearGradient colors={[m.clear, m.sheen, m.clear]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            </Animated.View>

            <View style={styles.content}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[styles.brand, { color: m.ink }, emboss]}>MONTSE JIMÉNEZ</Text>
                  <Text style={[styles.sub, { color: m.inkSoft }]}>CLUB DE ESTÉTICA</Text>
                </View>
                <View style={styles.tier} testID="home-tier">
                  <Feather name="award" size={15} color={m.ink} />
                  <Text style={[styles.tierText, { color: m.ink }, emboss]}>{tier}</Text>
                </View>
              </View>

              <View>
                <Text style={[styles.sub, { color: m.inkSoft, marginBottom: 2 }]}>SOCIA{since ? ` DESDE ${since.slice(5, 7)}/${since.slice(2, 4)}` : ""}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.name, { color: m.ink }, emboss]} testID="home-greeting">{name}</Text>
              </View>

              <View style={styles.points}>
                <Counter value={points} size={30} style={[{ color: m.ink }, emboss]} testID="home-points" />
                <Text style={[styles.sub, { color: m.inkSoft, marginBottom: 5 }]}>PUNTOS</Text>
              </View>
            </View>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, borderRadius: 18, overflow: "hidden", borderWidth: 1.5 },
  content: { flex: 1, padding: 18, justifyContent: "space-between" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  brand: { fontFamily: fonts.text, fontSize: 11, letterSpacing: 3.2, fontWeight: "600" },
  sub: { fontFamily: fonts.text, fontSize: 8.5, letterSpacing: 1.8, marginTop: 2 },
  tier: { flexDirection: "row", alignItems: "center", gap: 5 },
  tierText: { fontFamily: fonts.displayItalic, fontSize: 24, lineHeight: 26 },
  points: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  name: { fontFamily: fonts.displaySemi, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
});
