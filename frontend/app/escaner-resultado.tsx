import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { useQueryClient } from "@tanstack/react-query";
import { Scan, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { SKIN_TYPES, img, labelOf } from "@/src/brand";
import { Body, Button, Chip, Display, ErrorState, Eyebrow, IconButton, Loading, OnaNote, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { VERDICT } from "./escaner";

const ING = { ok: { label: "Adecuado", tone: "success" }, precaucion: { label: "Precaución", tone: "warning" }, evitar: { label: "Evitar", tone: "error" } } as const;
export const SHELF = [["tengo", "Lo tengo"], ["quiero", "Quiero probarlo"], ["no_me_fue", "No me fue bien"]] as const;
export const scoreTone = (n?: number | null) => (n == null ? "muted" : n >= 75 ? "success" : n >= 50 ? "warning" : "error");

export default function EscanerResultado() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useApi<Scan>(id ? `/scans/${id}` : null);
  const [filter, setFilter] = useState<"all" | "flag">("all");
  const s = q.data;
  const v = s ? VERDICT[s.verdict] || VERDICT.precaucion : null;
  const flagged = (s?.ingredients || []).filter((i) => i.verdict !== "ok");
  const list = filter === "flag" ? flagged : s?.ingredients || [];

  const shelve = async (status: string) => {
    try {
      await api("/shelf", { body: { scan_id: id, status } });
      qc.invalidateQueries({ queryKey: ["/shelf"] });
      qc.invalidateQueries({ queryKey: ["/shelf/conflicts"] });
      q.refetch();
      toast("Guardado en tu neceser");
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  return (
    <View style={styles.root} testID="scan-result-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="scan-result-back" onPress={() => router.back()} />
        <Body weight="600" size={15}>Análisis del producto</Body>
        <View style={{ width: 44 }} />
      </View>
      {q.isLoading ? <Loading /> : q.isError || !s || !v ? <ErrorState onRetry={() => q.refetch()} /> : (
        <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}>
          <View>
            {s.brand ? <Eyebrow>{s.brand}</Eyebrow> : null}
            <Display size={30} testID="scan-product-name">{s.product_name}</Display>
          </View>

          <View style={styles.scoreRow}>
            {s.score != null ? (
              <View style={[styles.score, { borderColor: colors[scoreTone(s.score)] }]} testID="scan-score">
                <Display size={34}>{s.score}</Display>
                <Body size={10} muted style={{ marginTop: -6 }}>de 100</Body>
              </View>
            ) : null}
            <View style={{ flex: 1, gap: 2 }} testID="scan-verdict">
              <Body size={11} weight="600" muted style={{ letterSpacing: 1 }}>PUNTUACIÓN PARA TU PIEL</Body>
              <View style={styles.row}>
                <Feather name={v.icon} size={18} color={colors[v.tone]} />
                <Body size={16} weight="700" style={{ color: colors[v.tone], flex: 1 }}>{v.label}</Body>
              </View>
              <Body size={12} muted>{s.profile?.skin_type ? `Valorado para piel ${labelOf(SKIN_TYPES, s.profile.skin_type).toLowerCase()}` : "Valoración general: aún no conocemos tu tipo de piel"}</Body>
            </View>
          </View>
          {s.review ? (
            <View style={styles.reviewed} testID="scan-reviewed">
              <Feather name="check-circle" size={18} color={colors.success} />
              <View style={{ flex: 1 }}>
                <Body weight="700" size={13}>Revisado por {s.review.by}</Body>
                {s.review.note ? <Body size={13}>{s.review.note}</Body> : null}
              </View>
            </View>
          ) : <OnaNote text="Soy Ona. Esta valoración es orientativa y no es definitiva hasta que Montse la apruebe. Si tienes dudas, pregúntale en tu próxima cita." />}
          <Body style={{ lineHeight: 22 }}>{s.summary}</Body>

          {(s.pros?.length || s.cons?.length) ? (
            <View style={styles.proscons} testID="scan-pros-cons">
              {(s.pros || []).map((p) => <View key={p} style={styles.li}><Feather name="plus-circle" size={16} color={colors.success} style={styles.liIcon} /><Body size={14} style={{ flex: 1 }}>{p}</Body></View>)}
              {(s.cons || []).map((p) => <View key={p} style={styles.li}><Feather name="minus-circle" size={16} color={colors.error} style={styles.liIcon} /><Body size={14} style={{ flex: 1 }}>{p}</Body></View>)}
            </View>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <Eyebrow>Guardar en mi neceser</Eyebrow>
            <View style={styles.chips}>
              {SHELF.map(([k, l]) => <Chip key={k} testID={`scan-shelf-${k}`} label={l} selected={s.shelf_status === k} onPress={() => shelve(k)} />)}
            </View>
            <Button testID="scan-compare-button" title="Comparar con otro producto" icon="columns" variant="secondary" onPress={() => router.push({ pathname: "/comparar", params: { a: s.id } })} />
          </View>

          {s.alternative ? (
            <PressableScale testID="scan-alternative" onPress={() => router.push(`/producto/${s.alternative!.id}`)} style={styles.alt}>
              <Image source={{ uri: img(s.alternative.image) }} style={styles.altImg} contentFit="cover" />
              <View style={{ flex: 1, gap: 2 }}>
                <Body size={11} weight="600" style={{ letterSpacing: 1, color: colors.onBrandTertiary }}>ALTERNATIVA MONTSE JIMÉNEZ</Body>
                <Body weight="600">{s.alternative.name}</Body>
                <Body size={12} muted>{s.alternative_reason}</Body>
                <Body size={13} weight="600">{eur(s.alternative.price)}</Body>
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </PressableScale>
          ) : null}

          <View style={styles.rowBetween}>
            <Eyebrow>{s.ingredients.length} ingredientes</Eyebrow>
            <Body size={12} muted>Toca uno para ver su ficha</Body>
          </View>
          <View style={styles.chips}>
            <Chip testID="scan-filter-all" label="Todos" selected={filter === "all"} onPress={() => setFilter("all")} />
            <Chip testID="scan-filter-flag" label={`A vigilar · ${flagged.length}`} selected={filter === "flag"} onPress={() => setFilter("flag")} />
          </View>
          {list.length === 0 ? <Body muted>Ningún ingrediente a vigilar para tu piel.</Body> : null}
          {list.map((i, idx) => {
            const t = ING[i.verdict] || ING.ok;
            return (
              <PressableScale key={`${i.name}-${idx}`} testID={`scan-ingredient-${idx}`} onPress={() => router.push({ pathname: "/ingrediente", params: { name: i.name } })} style={styles.ing}>
                <View style={[styles.dot, { backgroundColor: colors[t.tone] }]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Body size={15} weight="600">{i.common ? i.common[0].toUpperCase() + i.common.slice(1) : i.name}</Body>
                  <Body size={11} muted style={{ letterSpacing: 0.6 }}>{i.name.toUpperCase()} · {i.function}</Body>
                  <Body size={13} muted>{i.purpose}</Body>
                  {i.verdict !== "ok" && i.reason ? <Body size={13} weight="500" style={{ color: colors[t.tone] }}>{t.label}: {i.reason}</Body> : null}
                  {i.not_recommended_when ? <Body size={12} muted>No recomendable: {i.not_recommended_when}</Body> : null}
                </View>
                <Feather name="chevron-right" size={18} color={colors.muted} />
              </PressableScale>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  score: { width: 88, height: 88, borderRadius: 44, borderWidth: 4, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  reviewed: { flexDirection: "row", gap: spacing.sm, ...glassCard(c), borderRadius: radius.lg, padding: spacing.md },
  proscons: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  li: { flexDirection: "row", gap: spacing.sm },
  liIcon: { marginTop: 2 },
  alt: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: c.borderStrong },
  altImg: { width: 64, height: 80, borderRadius: radius.md, backgroundColor: c.surface },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  ing: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg },
  dot: { width: 10, height: 10, borderRadius: 5 },
}));
