// Tarjeta de socia: plástico brillante por nivel. Al tocarla gira 180° y muestra puntos, tratamientos y promociones.
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Feather from "@/src/components/icon";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { fonts, materials } from "@/src/theme";

const RATIO = 1.586;
type Props = { name: string; points: number; tier: string; since?: string; testID?: string; treatments?: { id: string; service_name: string; date: string }[]; promos?: number; onPromos?: () => void };

export function MemberCard({ name, points, tier, since, testID, treatments = [], promos = 0, onPromos }: Props) {
  const m = materials[tier as keyof typeof materials] || materials.Marfil;
  const [w, setW] = useState(0);
  const h = w / RATIO;
  const [back, setBack] = useState(false);
  const rot = useSharedValue(0);
  const shine = useSharedValue(0);
  useEffect(() => {
    shine.set(withDelay(500, withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }))); // brillo al abrir
  }, [shine]);
  const flip = () => {
    setBack(!back);
    rot.set(withTiming(back ? 0 : 180, { duration: 650, easing: Easing.inOut(Easing.cubic) }));
  };
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${rot.value}deg` }], opacity: rot.value < 90 ? 1 : 0 }));
  const rear = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${rot.value + 180}deg` }], opacity: rot.value >= 90 ? 1 : 0 }));
  const glare = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(shine.value, [0, 1], [-w, w * 1.2]) }, { rotate: "20deg" }] }));
  const emboss = { textShadowColor: m.emboss, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0.5 };
  const face = [styles.face, { width: w, height: h, borderColor: m.edgeLight, boxShadow: `0 16px 30px ${m.shadow}, 0 2px 5px ${m.shadow}` }];
  const base = (
    <>
      <LinearGradient colors={m.base as any} locations={[0, 0.28, 0.5, 0.76, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[m.sheen, m.sheenSoft, m.clear]} locations={[0, 0.35, 1]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { height: "48%" }]} />
    </>
  );
  return (
    <Pressable onLayout={(e) => setW(e.nativeEvent.layout.width)} onPress={flip} style={{ height: h || 200 }} testID={testID} accessibilityLabel="Tarjeta de socia. Toca para girarla">
      {w ? (
        <>
          <Animated.View style={[face, front]} pointerEvents={back ? "none" : "auto"}>
            {base}
            <Animated.View pointerEvents="none" style={[{ position: "absolute", top: -h * 0.5, bottom: -h * 0.5, left: 0, width: w * 0.35 }, glare]}>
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
              <View style={styles.rowBetween}>
                <Text style={[styles.points, { color: m.ink }, emboss]} testID="home-points">{points} <Text style={[styles.sub, { color: m.inkSoft }]}>PUNTOS</Text></Text>
                <View style={styles.tier}><Feather name="refresh-cw" size={12} color={m.inkSoft} /><Text style={[styles.sub, { color: m.inkSoft, marginTop: 0 }]}>TOCA PARA GIRAR</Text></View>
              </View>
            </View>
          </Animated.View>
          <Animated.View style={[face, styles.rear, rear]} pointerEvents={back ? "auto" : "none"} testID="member-card-back">
            {base}
            <View style={styles.content}>
              <View style={styles.rowBetween}>
                <Text style={[styles.points, { color: m.ink }]}>{points} <Text style={[styles.sub, { color: m.inkSoft }]}>PUNTOS</Text></Text>
                <Text style={[styles.sub, { color: m.inkSoft }]}>{treatments.length} TRATAMIENTOS</Text>
              </View>
              <View style={{ gap: 2 }}>
                {treatments.length === 0 ? <Text style={[styles.line, { color: m.inkSoft }]}>Aún no has realizado tratamientos.</Text> : null}
                {treatments.slice(0, 3).map((t) => <Text key={t.id} numberOfLines={1} style={[styles.line, { color: m.ink }]}>{t.date.slice(8, 10)}/{t.date.slice(5, 7)} · {t.service_name}</Text>)}
              </View>
              <Pressable testID="member-card-promos" onPress={onPromos} hitSlop={8} style={[styles.promo, { borderColor: m.ink }]}>
                <Feather name="gift" size={14} color={m.ink} />
                <Text style={[styles.line, { color: m.ink, fontWeight: "600" }]}>{promos ? `Ver mis ${promos} promociones` : "Ver mis promociones"}</Text>
              </Pressable>
            </View>
          </Animated.View>
        </>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: { borderRadius: 18, overflow: "hidden", borderWidth: 1.5 },
  rear: { position: "absolute", left: 0, top: 0 },
  content: { flex: 1, padding: 18, justifyContent: "space-between" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  brand: { fontFamily: fonts.text, fontSize: 11, letterSpacing: 3.2, fontWeight: "600" },
  sub: { fontFamily: fonts.text, fontSize: 8.5, letterSpacing: 1.8, marginTop: 2 },
  tier: { flexDirection: "row", alignItems: "center", gap: 5 },
  tierText: { fontFamily: fonts.displayItalic, fontSize: 24, lineHeight: 26 },
  points: { fontFamily: fonts.displaySemi, fontSize: 22, letterSpacing: -0.4 },
  name: { fontFamily: fonts.displaySemi, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  line: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18 },
  promo: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, minHeight: 36 },
});
