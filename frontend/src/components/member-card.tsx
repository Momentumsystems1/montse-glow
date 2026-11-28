// Tarjeta de socia estática. Sin rotaciones, contadores ni efectos animados.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Feather from "@/src/components/icon";
import { fonts, materials } from "@/src/theme";

const TIER_LABELS = ["Marfil", "Plata", "Oro", "Platino"];

export function MemberCard({ name, points, tier, since, testID }: {
  name: string;
  points: number;
  tier: string;
  since?: string;
  testID?: string;
}) {
  const level = TIER_LABELS.includes(tier) ? tier : "Marfil";
  const m = materials[level as keyof typeof materials];
  const titleColor = m.ink;
  const mutedColor = m.inkSoft;
  const memberSince = since && /^\\d{4}-\\d{2}/.test(since)
    ? `DESDE ${since.slice(5, 7)}/${since.slice(2, 4)}`
    : "MIEMBRO DEL CLUB";

  return (
    <View testID={testID} style={[styles.shell, { borderColor: m.edgeDark, shadowColor: m.shadow }]}>
      <LinearGradient
        colors={m.base as [string, string, string, string, string]}
        locations={[0, 0.25, 0.53, 0.77, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={[styles.innerBorder, { borderColor: m.edgeLight }]} />
      <View pointerEvents="none" style={[styles.accentLine, { backgroundColor: m.edgeDark, opacity: 0.55 }]} />
      <View pointerEvents="none" style={[styles.cornerArc, { borderColor: m.edgeLight }]} />

      <View style={styles.content}>
        <View style={styles.top}>
          <View style={styles.brandWrap}>
            <Text style={[styles.brand, { color: titleColor }]}>MONTSE JIMÉNEZ</Text>
            <Text style={[styles.subtitle, { color: mutedColor }]}>CLUB DE ESTÉTICA</Text>
          </View>
          <View style={[styles.seal, { borderColor: m.edgeDark, backgroundColor: m.sheenSoft }]}>
            <Text style={[styles.sealLetter, { color: titleColor }]}>M</Text>
            <View style={[styles.sealDot, { backgroundColor: titleColor }]} />
          </View>
        </View>

        <View style={styles.center}>
          <Text style={[styles.memberLabel, { color: mutedColor }]}>{memberSince}</Text>
          <Text testID="home-greeting" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.name, { color: titleColor }]}>
            {name}
          </Text>
        </View>

        <View style={styles.bottom}>
          <View>
            <Text style={[styles.smallLabel, { color: mutedColor }]}>SALDO DE PUNTOS</Text>
            <Text testID="home-points" style={[styles.points, { color: titleColor }]}>{Number(points || 0).toLocaleString("es-ES")}</Text>
          </View>
          <View testID="home-tier" style={styles.levelWrap}>
            <Feather name="award" size={16} color={titleColor} />
            <Text style={[styles.level, { color: titleColor }]}>{level}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    aspectRatio: 1.586,
    minHeight: 205,
    borderRadius: 19,
    borderWidth: 1,
    overflow: "hidden",
    shadowOpacity: 0.17,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
    backgroundColor: "#F5EBDD",
  },
  innerBorder: {
    position: "absolute",
    top: 6, right: 6, bottom: 6, left: 6,
    borderRadius: 14, borderWidth: 1, opacity: 0.75,
  },
  accentLine: {
    position: "absolute", bottom: 15, left: 20,
    width: 44, height: 2, borderRadius: 1,
  },
  cornerArc: {
    position: "absolute", top: -82, right: -74,
    width: 230, height: 230, borderWidth: 1,
    borderRadius: 115, opacity: 0.35,
  },
  content: {
    flex: 1, paddingTop: 21, paddingHorizontal: 23, paddingBottom: 21,
    justifyContent: "space-between",
  },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  brandWrap: { flexShrink: 1, paddingTop: 3 },
  brand: { fontFamily: fonts.text, fontSize: 12, fontWeight: "700", letterSpacing: 2.1 },
  subtitle: { fontFamily: fonts.text, fontSize: 8, letterSpacing: 2.5, marginTop: 5 },
  seal: {
    width: 51, height: 51, borderWidth: 1,
    borderRadius: 26, alignItems: "center", justifyContent: "center",
    marginLeft: 12,
  },
  sealLetter: { fontFamily: fonts.displaySemi, fontSize: 24, lineHeight: 27 },
  sealDot: { width: 3, height: 3, borderRadius: 2, marginTop: -4 },
  center: { paddingVertical: 6 },
  memberLabel: { fontFamily: fonts.text, fontSize: 9, letterSpacing: 1.7 },
  name: { fontFamily: fonts.displaySemi, fontSize: 30, lineHeight: 37, marginTop: 3 },
  bottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  smallLabel: { fontFamily: fonts.text, fontSize: 8, letterSpacing: 1.6 },
  points: { fontFamily: fonts.displaySemi, fontSize: 25, lineHeight: 29, marginTop: 1 },
  levelWrap: { flexDirection: "row", alignItems: "center", gap: 5, paddingBottom: 5 },
  level: { fontFamily: fonts.displayItalic, fontSize: 23, lineHeight: 26 },
});
