import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { Service } from "@/src/api";
import { useApi } from "@/src/use-api";
import { CATEGORY_PHOTOS } from "@/src/brand";
import { Body, Chip, Display, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Tratamientos() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const q = useApi<Service[]>("/services");
  const cats = Array.from(new Set((q.data || []).map((s) => s.category)));
  const params = useLocalSearchParams<{ category?: string }>();
  const [cat, setCat] = useState<string | null>(params.category || null);
  const list = (q.data || []).filter((s) => !cat || s.category === cat);

  return (
    <View style={styles.root} testID="treatments-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="treatments-back" onPress={() => router.back()} />
        <Body weight="600" size={15}>Tratamientos</Body>
        <View style={{ width: 44 }} />
      </View>
      {q.isLoading ? <Loading /> : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl, gap: spacing.lg }}>
          <View style={styles.padH}>
            <Eyebrow>Nuestra carta</Eyebrow>
            <Display size={26}>Tratamientos</Display>
            <Display size={26} italic style={{ color: colors.brand, marginTop: -6 }}>de cabina</Display>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
            {cats.map((c) => {
              const first = (q.data || []).find((s) => s.category === c)!;
              const n = (q.data || []).filter((s) => s.category === c).length;
              return (
                <PressableScale key={c} testID={`treatments-category-${c}`} onPress={() => setCat(cat === c ? null : c)} style={[styles.cat, cat === c && styles.catOn]}>
                  <Image source={{ uri: CATEGORY_PHOTOS[c] || first.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
                  <LinearGradient colors={[colors.veil, colors.photoScrim]} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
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
  cat: { width: 112, height: 108, borderRadius: radius.lg, overflow: "hidden", justifyContent: "flex-end", padding: spacing.md, backgroundColor: c.surfaceTertiary, borderWidth: 2, borderColor: c.surface },
  catOn: { borderColor: c.borderStrong },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.sm },
  img: { width: 68, height: 72, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
}));
