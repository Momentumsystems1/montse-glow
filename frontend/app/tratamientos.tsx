import { useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@/src/components/icon";
import { Service } from "@/src/api";
import { useApi } from "@/src/use-api";
import { CATEGORY_PHOTOS } from "@/src/brand";
import { TEAM_PORTRAIT } from "@/src/brand-assets";
import { Body, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { makeStyles, spacing, useTheme } from "@/src/theme";

// Selección por necesidad: se relaciona con el nombre o la categoría del tratamiento.
const NEEDS = [
  { key: "luz", label: "Luminosidad", icon: "sun", match: /mancha|luminos/i },
  { key: "hidra", label: "Hidratación", icon: "droplet", match: /hidrata/i },
  { key: "pureza", label: "Pureza", icon: "wind", match: /higiene|limpieza/i },
  { key: "silueta", label: "Silueta", icon: "activity", match: /Corporales/i },
  { key: "calma", label: "Bienestar", icon: "feather", match: /Rituales|relax/i },
  { key: "suave", label: "Piel suave", icon: "scissors", match: /Depilación|láser/i },
];

export default function Tratamientos() {
  const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const q = useApi<Service[]>("/services");
  const all = q.data || [];
  const cats = Array.from(new Set(all.map((x) => x.category)));
  const params = useLocalSearchParams<{ category?: string; staff?: string }>();
  const [cat, setCat] = useState<string | null>(params.category || null);
  const [need, setNeed] = useState<string | null>(null);
  const n = NEEDS.find((x) => x.key === need);
  const list = all.filter((x) => (!cat || x.category === cat) && (!n || n.match.test(`${x.name} ${x.category}`)));
  const cardW = (Math.min(width, 520) - spacing.xl * 2 - spacing.md) / 2;
  const open = (id: string) => router.push({ pathname: "/tratamiento/[id]", params: params.staff ? { id, staff: params.staff } : { id } });
  const book = (id: string) => router.push({ pathname: "/reservar", params: params.staff ? { service: id, staff: params.staff } : { service: id } });

  return (
    <View style={s.root} testID="treatments-screen">
      <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="treatments-back" onPress={() => router.back()} />
        <Body style={s.brand}>MONTSE JIMÉNEZ</Body>
        <View style={{ width: 44 }} />
      </View>
      {q.isLoading ? <Loading /> : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }} stickyHeaderIndices={[2]}>
          <View style={s.hero} testID="treatments-hero">
            <Image source={{ uri: TEAM_PORTRAIT }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={300} />
            <LinearGradient colors={[colors.veil, colors.photoScrim]} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
            <View style={s.heroCopy}>
              <Body style={s.heroEyebrow}>TRATAMIENTOS DE CABINA</Body>
              <Body style={s.heroTitle}>{"Encuentra tu\ntratamiento"}</Body>
              <Body size={13} style={{ color: colors.inverseMuted }}>Elige por necesidad o por zona. Montse adapta cada protocolo a tu piel.</Body>
            </View>
          </View>

          <View style={s.needsBlock}>
            <Eyebrow>¿Qué necesita tu piel?</Eyebrow>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.needs}>
              {NEEDS.map((x) => {
                const on = need === x.key;
                return (
                  <PressableScale key={x.key} testID={`treatments-need-${x.key}`} onPress={() => setNeed(on ? null : x.key)} style={s.need}>
                    <View style={[s.needIcon, on && s.needIconOn]}><Feather name={x.icon as any} size={20} color={on ? colors.onSurfaceInverse : colors.header} /></View>
                    <Body size={12} weight={on ? "600" : "400"} style={{ textAlign: "center" }}>{x.label}</Body>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>

          <View style={s.tabsWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>
              {[null, ...cats].map((c) => {
                const on = cat === c;
                return (
                  <PressableScale key={c || "all"} testID={c ? `treatments-category-${c}` : "treatments-all"} onPress={() => setCat(c)} style={[s.tab, on && s.tabOn]}>
                    <Body size={12} weight={on ? "600" : "400"} style={{ letterSpacing: 1.2, color: on ? colors.header : colors.muted }}>{(c || "Todos").toUpperCase()}</Body>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>

          <View style={s.resultRow}>
            <Body size={12} muted testID="treatments-count">{list.length} {list.length === 1 ? "tratamiento" : "tratamientos"}</Body>
            {need || cat ? <PressableScale testID="treatments-clear" onPress={() => { setNeed(null); setCat(null); }} style={s.clear}><Body size={12} weight="600" style={{ textDecorationLine: "underline" }}>Borrar filtros</Body></PressableScale> : null}
          </View>

          <View style={s.grid}>
            {list.map((x, k) => (
              <Animated.View key={x.id} entering={FadeInDown.delay(k * 50).duration(350)} style={{ width: cardW }}>
                <PressableScale testID={`treatment-card-${x.id}`} onPress={() => open(x.id)} style={s.card}>
                  <View style={s.imgWrap}>
                    <Image source={{ uri: x.image || CATEGORY_PHOTOS[x.category] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
                    <View style={s.badge}><Feather name="clock" size={10} color={colors.header} /><Body size={10} weight="600" style={{ color: colors.header }}>{x.duration} min</Body></View>
                  </View>
                  <View style={s.cardBody}>
                    <Body size={10} muted style={{ letterSpacing: 1.4 }}>{x.category.toUpperCase()}</Body>
                    <Body size={15} weight="500" numberOfLines={2} style={{ lineHeight: 19, color: colors.header }}>{x.name}</Body>
                    <Body size={12} muted numberOfLines={2}>{x.description}</Body>
                    <Body size={14} weight="600" style={{ marginTop: 4 }}>{eur(x.price)}</Body>
                  </View>
                </PressableScale>
                <PressableScale testID={`treatment-book-${x.id}`} onPress={() => book(x.id)} style={s.bookBtn}>
                  <Body size={11} weight="600" style={{ color: colors.onSurfaceInverse, letterSpacing: 1.4 }}>RESERVAR</Body>
                </PressableScale>
              </Animated.View>
            ))}
          </View>
          {list.length === 0 ? <Body muted style={{ textAlign: "center", padding: spacing.xl }} testID="treatments-empty">No hay tratamientos con este filtro.</Body> : null}
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.backgroundPearl },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: c.backgroundPearl, borderBottomWidth: 1, borderBottomColor: c.border },
  brand: { color: c.header, fontSize: 13, letterSpacing: 5, fontWeight: "500" },
  hero: { height: 300, justifyContent: "flex-end", backgroundColor: c.surfaceTertiary },
  heroCopy: { padding: spacing.xl, gap: 8 },
  heroEyebrow: { color: c.brandSecondary, fontSize: 10, letterSpacing: 2.4 },
  heroTitle: { color: c.onSurfaceInverse, fontSize: 32, lineHeight: 36, fontWeight: "300", letterSpacing: -0.6 },
  needsBlock: { paddingTop: spacing.xl, paddingBottom: spacing.lg, gap: spacing.md, backgroundColor: c.sectionWarm, paddingLeft: spacing.xl },
  needs: { gap: spacing.md, paddingRight: spacing.xl },
  need: { width: 76, alignItems: "center", gap: 8 },
  needIcon: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", backgroundColor: c.backgroundPearl, borderWidth: 1, borderColor: c.borderStrong },
  needIconOn: { backgroundColor: c.header, borderColor: c.header },
  tabsWrap: { backgroundColor: c.backgroundPearl, borderBottomWidth: 1, borderBottomColor: c.border },
  tabs: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  tab: { minHeight: 48, justifyContent: "center", paddingHorizontal: spacing.sm, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabOn: { borderBottomColor: c.header },
  resultRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, minHeight: 52 },
  clear: { minHeight: 44, justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, paddingHorizontal: spacing.xl, rowGap: spacing.xl },
  card: { gap: 10 },
  imgWrap: { aspectRatio: 0.82, backgroundColor: c.surfaceTertiary, overflow: "hidden" },
  badge: { position: "absolute", top: 8, left: 8, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.glass, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 2 },
  cardBody: { gap: 3 },
  bookBtn: { marginTop: 10, minHeight: 44, alignItems: "center", justifyContent: "center", backgroundColor: c.header },
}));
