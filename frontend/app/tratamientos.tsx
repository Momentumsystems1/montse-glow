import { useState } from "react";
import { ImageBackground, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Service } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Chip, Display, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Tratamientos() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const q = useApi<Service[]>("/services");
  const cats = Array.from(new Set((q.data || []).map((s) => s.category)));
  const [cat, setCat] = useState<string | null>(null);
  const list = (q.data || []).filter((s) => !cat || s.category === cat);

  return (
    <View style={styles.root} testID="treatments-screen">
      <ImageBackground pointerEvents="none" source={require("../assets/montse-v1/background-green.jpg")} style={{position:"absolute",top:0,bottom:0,left:0,right:0}} imageStyle={{opacity:.18}} />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="treatments-back" onPress={() => router.back()} />
        <Body weight="600" size={15}>Tratamientos</Body>
        <View style={{ width: 44 }} />
      </View>
      {q.isLoading ? <Loading /> : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl, gap: spacing.lg }}>
          <View style={styles.padH}>
            <Eyebrow>Nuestra carta</Eyebrow>
            <Display size={34}>Tratamientos</Display>
            <Display size={34} italic style={{ color: colors.brand, marginTop: -8 }}>de cabina</Display>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
            {cats.map((c) => {
              const first = (q.data || []).find((s) => s.category === c)!;
              const n = (q.data || []).filter((s) => s.category === c).length;
              return (
                <PressableScale key={c} testID={`treatments-category-${c}`} onPress={() => setCat(cat === c ? null : c)} style={[styles.cat, cat === c && styles.catOn]}>
                  <Image source={{ uri: first.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
                  <LinearGradient colors={[colors.veil, colors.scrim]} style={StyleSheet.absoluteFill} />
                  <Display size={20} style={{ color: colors.onSurfaceInverse }}>{c}</Display>
                  <Body size={12} style={{ color: colors.onSurfaceInverse }}>{n} {n === 1 ? "tratamiento" : "tratamientos"}</Body>
                </PressableScale>
              );
            })}
          </ScrollView>
          <View style={[styles.padH, { flexDirection: "row" }]}>
            <Chip testID="treatments-all" label={cat ? `${cat} · ver todos` : "Todos los tratamientos"} selected={!cat} onPress={() => setCat(null)} />
          </View>
          <View style={[styles.padH, { gap: spacing.md }]}>
            {list.map((s) => (
              <PressableScale key={s.id} testID={`treatment-card-${s.id}`} onPress={() => router.push(`/tratamiento/${s.id}`)} style={styles.card}>
                <Image source={{ uri: s.image }} style={styles.img} contentFit="cover" transition={300} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Body size={11} muted style={{ letterSpacing: 1 }}>{s.category.toUpperCase()}</Body>
                  <Display size={20}>{s.name}</Display>
                  <Body size={13} muted numberOfLines={2}>{s.description}</Body>
                  <View style={styles.meta}>
                    <Feather name="clock" size={12} color={colors.muted} />
                    <Body size={12} muted>{s.duration} min</Body>
                    <Body size={14} weight="600" style={{ marginLeft: "auto" }}>{eur(s.price)}</Body>
                  </View>
                </View>
              </PressableScale>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  padH: { paddingHorizontal: spacing.xl },
  cats: { paddingHorizontal: spacing.xl, gap: spacing.md },
  cat: { width: 150, height: 190, borderRadius: radius.lg, overflow: "hidden", justifyContent: "flex-end", padding: spacing.md, backgroundColor: c.surfaceTertiary, borderWidth: 2, borderColor: c.surface },
  catOn: { borderColor: c.borderStrong },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.lg, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md },
  img: { width: 84, height: 104, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
}));
