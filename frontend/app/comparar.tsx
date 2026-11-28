import { ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { Scan } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Display, Eyebrow, IconButton, Loading, OnaNote, PressableScale, fmtDate } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { VERDICT } from "./escaner";
import { scoreTone } from "./escaner-resultado";

const norm = (s: string) => s.trim().toLowerCase();

export default function Comparar() {
  const { a, b } = useLocalSearchParams<{ a?: string; b?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const A = useApi<Scan>(a ? `/scans/${a}` : null);
  const B = useApi<Scan>(b ? `/scans/${b}` : null);
  const list = useApi<Scan[]>(!b ? "/scans" : null);

  const Header = (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <IconButton name="arrow-left" testID="compare-back" onPress={() => router.back()} />
      <Body weight="600" size={15}>Comparar productos</Body>
      <View style={{ width: 44 }} />
    </View>
  );

  if (!b) {
    const others = (list.data || []).filter((s) => s.id !== a);
    return (
      <View style={styles.root} testID="compare-pick-screen">
        <TechnicalBackground />
        {Header}
        <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.md }}>
          <Display size={28}>¿Con cuál lo comparamos?</Display>
          {list.isLoading ? <Loading /> : others.length === 0 ? <Body muted testID="compare-empty">Escanea otro producto para poder compararlos.</Body> : null}
          {others.map((s) => (
            <PressableScale key={s.id} testID={`compare-pick-${s.id}`} onPress={() => router.setParams({ b: s.id })} style={styles.pick}>
              <View style={{ flex: 1 }}>
                <Body weight="600" numberOfLines={1}>{s.product_name}</Body>
                <Body size={12} muted>{[s.brand, fmtDate(s.created_at.slice(0, 10))].filter(Boolean).join(" · ")}</Body>
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </PressableScale>
          ))}
        </ScrollView>
      </View>
    );
  }

  const x = A.data, y = B.data;
  if (!x || !y) return <View style={styles.root}>{Header}<Loading /></View>;
  const nx = new Set(x.ingredients.map((i) => norm(i.name)));
  const ny = new Set(y.ingredients.map((i) => norm(i.name)));
  const shared = x.ingredients.filter((i) => ny.has(norm(i.name)));
  const best = (x.score ?? 0) === (y.score ?? 0) ? null : (x.score ?? 0) > (y.score ?? 0) ? x : y;

  const Col = ({ s, other }: { s: Scan; other: Set<string> }) => {
    const v = VERDICT[s.verdict] || VERDICT.precaucion;
    const flagged = s.ingredients.filter((i) => i.verdict !== "ok");
    const only = s.ingredients.filter((i) => !other.has(norm(i.name)));
    return (
      <View style={styles.col} testID={`compare-col-${s.id}`}>
        <Body size={11} muted numberOfLines={1} style={{ letterSpacing: 1 }}>{(s.brand || " ").toUpperCase()}</Body>
        <Body weight="700" size={14} numberOfLines={3} style={{ minHeight: 54 }}>{s.product_name}</Body>
        <View style={[styles.score, { borderColor: colors[scoreTone(s.score)] }]}><Display size={26}>{s.score ?? "—"}</Display></View>
        <Body size={12} weight="700" style={{ color: colors[v.tone], textAlign: "center" }}>{v.label}</Body>
        <View style={styles.line} />
        <Body size={11} muted style={styles.caps}>ACTIVOS PRINCIPALES</Body>
        {(s.key_actives || []).map((k) => <Body key={k} size={13}>· {k}</Body>)}
        <View style={styles.line} />
        <Body size={11} muted style={styles.caps}>A VIGILAR · {flagged.length}</Body>
        {flagged.length === 0 ? <Body size={13} muted>Nada destacable</Body> : flagged.slice(0, 6).map((i) => (
          <PressableScale key={i.name} onPress={() => router.push({ pathname: "/ingrediente", params: { name: i.name } })}><Body size={13} style={{ color: colors[i.verdict === "evitar" ? "error" : "warning"] }}>· {i.common || i.name}</Body></PressableScale>
        ))}
        <View style={styles.line} />
        <Body size={11} muted style={styles.caps}>SOLO EN ESTE · {only.length}</Body>
        {only.slice(0, 8).map((i) => <Body key={i.name} size={12} muted numberOfLines={1}>· {i.common || i.name}</Body>)}
      </View>
    );
  };

  return (
    <View style={styles.root} testID="compare-screen">
      <TechnicalBackground />
      {Header}
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}>
        <View testID="compare-winner">
          <Eyebrow>Para tu piel</Eyebrow>
          <Display size={26}>{best ? `Encaja mejor: ${best.product_name}` : "Los dos encajan por igual"}</Display>
        </View>
        <View style={styles.cols}>
          <Col s={x} other={ny} />
          <Col s={y} other={nx} />
        </View>
        <View style={styles.shared} testID="compare-shared">
          <Eyebrow>{shared.length} ingredientes en común</Eyebrow>
          <Body size={13} muted>{shared.slice(0, 14).map((i) => i.common || i.name).join(", ") || "Ninguno"}</Body>
        </View>
        <OnaNote text="Comparación orientativa de Ona. No es definitiva hasta que Montse la apruebe." />
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  pick: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 64, ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg },
  cols: { flexDirection: "row", gap: spacing.md },
  col: { flex: 1, ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  score: { width: 72, height: 72, borderRadius: 36, borderWidth: 4, alignItems: "center", justifyContent: "center", alignSelf: "center", backgroundColor: c.surface, marginVertical: spacing.xs },
  line: { height: 1, backgroundColor: c.border, marginVertical: spacing.xs },
  caps: { letterSpacing: 1 },
  shared: { gap: spacing.xs },
}));
