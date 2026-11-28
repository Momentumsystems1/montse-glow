import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { useQueryClient } from "@tanstack/react-query";
import { Product, ShelfItem, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { img } from "@/src/brand";
import { Body, Button, Chip, Display, Eyebrow, IconButton, Loading, OnaNote, PressableScale } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { SHELF, scoreTone } from "./escaner-resultado";

type Conflicts = { conflicts: { a: string; b: string; severity: string; reason: string; advice: string }[]; summary: string; count: number };

export default function Neceser() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const shelf = useApi<ShelfItem[]>("/shelf");
  const conflicts = useApi<Conflicts>("/shelf/conflicts");
  const products = useApi<Product[]>("/products");
  const [tab, setTab] = useState<string>("tengo");
  const [pick, setPick] = useState<string[]>([]);
  const items = (shelf.data || []).filter((i) => i.status === tab);
  const ownIds = new Set((shelf.data || []).map((i) => i.product_id));
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["/shelf"] });
    qc.invalidateQueries({ queryKey: ["/shelf/conflicts"] });
  };

  const remove = async (id: string) => {
    await api(`/shelf/${id}`, { method: "DELETE" }).catch((e) => toast(e.message, "error"));
    setPick((p) => p.filter((x) => x !== id));
    refresh();
  };
  const addOwn = async (p: Product) => {
    try {
      await api("/shelf", { body: { product_id: p.id, status: tab } });
      refresh();
      toast("Añadido a tu neceser");
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const togglePick = (i: ShelfItem) => {
    if (!i.scan_id) return toast("Solo se pueden comparar productos escaneados", "error");
    setPick((p) => (p.includes(i.scan_id!) ? p.filter((x) => x !== i.scan_id) : p.length >= 2 ? [p[1], i.scan_id!] : [...p, i.scan_id!]));
  };

  return (
    <View style={styles.root} testID="shelf-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="shelf-back" onPress={() => router.back()} />
        <Body weight="600" size={15}>Mi neceser</Body>
        <IconButton name="maximize" testID="shelf-scan-button" onPress={() => router.push("/escaner")} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}>
        <View>
          <Display size={32}>Conoce lo que usas,</Display>
          <Display size={32} italic style={{ color: colors.brand, marginTop: -6 }}>con criterio</Display>
        </View>

        <View style={styles.conf} testID="shelf-conflicts">
          <Eyebrow>Posibles incompatibilidades</Eyebrow>
          {conflicts.isLoading ? <Loading label="Ona está revisando tu neceser..." /> : conflicts.isError ? (
            <PressableScale testID="shelf-conflicts-retry" onPress={() => conflicts.refetch()}><Body muted>No pudimos revisarlo. Toca para reintentar.</Body></PressableScale>
          ) : (conflicts.data?.count ?? 0) < 2 ? (
            <Body muted size={13}>Guarda al menos dos productos en «Lo tengo» para comprobar posibles interacciones. La revisión no sustituye el criterio profesional.</Body>
          ) : conflicts.data!.conflicts.length === 0 ? (
            <View style={styles.row} testID="shelf-no-conflicts"><Feather name="check-circle" size={18} color={colors.success} /><Body style={{ flex: 1 }} size={14}>{conflicts.data!.summary || "No hemos identificado un conflicto en esta revisión preliminar. Eso no garantiza que la combinación sea segura."}</Body></View>
          ) : conflicts.data!.conflicts.map((c, i) => (
            <View key={i} style={styles.conflict} testID={`shelf-conflict-${i}`}>
              <View style={styles.row}><Feather name="alert-triangle" size={16} color={c.severity === "importante" ? colors.error : colors.warning} /><Body weight="700" size={14} style={{ flex: 1 }}>{c.a} + {c.b}</Body></View>
              <Body size={13} muted>{c.reason}</Body>
              <Body size={13} weight="500">{c.advice}</Body>
            </View>
          ))}
          {(conflicts.data?.count ?? 0) >= 2 ? <OnaNote text="Avisos automáticos provisionales: la ausencia de alertas no equivale a seguridad. Montse debe evaluar combinaciones, concentraciones y frecuencia de uso." /> : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
          {SHELF.map(([k, l]) => <Chip key={k} testID={`shelf-tab-${k}`} label={`${l} · ${(shelf.data || []).filter((i) => i.status === k).length}`} selected={tab === k} onPress={() => setTab(k)} />)}
        </ScrollView>

        {shelf.isLoading ? <Loading /> : items.length === 0 ? (
          <View style={styles.empty} testID="shelf-empty">
            <Body muted style={{ textAlign: "center" }}>Aún no hay productos aquí. Escanea uno o añade los de la línea Montse Jiménez.</Body>
            <Button testID="shelf-empty-scan" title="Escanear un producto" icon="maximize" onPress={() => router.push("/escaner")} />
          </View>
        ) : items.map((i) => {
          const picked = !!i.scan_id && pick.includes(i.scan_id);
          return (
            <View key={i.id} style={[styles.item, picked && styles.itemOn]} testID={`shelf-item-${i.id}`}>
              <PressableScale testID={`shelf-open-${i.id}`} onPress={() => (i.scan_id ? router.push({ pathname: "/escaner-resultado", params: { id: i.scan_id } }) : router.push(`/producto/${i.product_id}`))} style={styles.itemMain}>
                {i.own && i.image ? <Image source={{ uri: img(i.image) }} style={styles.thumb} contentFit="cover" /> : (
                  <View style={[styles.score, { borderColor: colors[scoreTone(i.score)] }]}><Body weight="700" size={15}>{i.score ?? "—"}</Body></View>
                )}
                <View style={{ flex: 1 }}>
                  <Body weight="600" numberOfLines={1}>{i.name}</Body>
                  <Body size={12} muted numberOfLines={1}>{i.brand}</Body>
                </View>
              </PressableScale>
              {i.scan_id ? <PressableScale testID={`shelf-pick-${i.id}`} onPress={() => togglePick(i)} style={styles.iconBtn}><Feather name={picked ? "check-square" : "square"} size={20} color={picked ? colors.brand : colors.muted} /></PressableScale> : null}
              <PressableScale testID={`shelf-remove-${i.id}`} onPress={() => remove(i.id)} style={styles.iconBtn}><Feather name="trash-2" size={18} color={colors.muted} /></PressableScale>
            </View>
          );
        })}
        {items.some((i) => i.scan_id) ? (
          <Button testID="shelf-compare-button" title={pick.length === 2 ? "Comparar los 2 seleccionados" : "Marca 2 productos para comparar"} icon="columns" variant="secondary" disabled={pick.length !== 2} onPress={() => router.push({ pathname: "/comparar", params: { a: pick[0], b: pick[1] } })} />
        ) : null}

        <View style={{ gap: spacing.md }}>
          <Eyebrow>Añadir de la línea Montse Jiménez</Eyebrow>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
            {(products.data || []).filter((p) => !ownIds.has(p.id)).map((p) => (
              <PressableScale key={p.id} testID={`shelf-add-own-${p.id}`} onPress={() => addOwn(p)} style={styles.own}>
                <Image source={{ uri: img(p.image) }} style={styles.ownImg} contentFit="cover" />
                <Body size={12} weight="600" numberOfLines={2}>{p.name}</Body>
                <View style={styles.row}><Feather name="plus" size={14} color={colors.brand} /><Body size={12} weight="600" style={{ color: colors.brand }}>Añadir</Body></View>
              </PressableScale>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  conf: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  conflict: { backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  empty: { gap: spacing.md, padding: spacing.lg },
  item: { flexDirection: "row", alignItems: "center", ...glassCard(c), borderRadius: radius.lg, paddingLeft: spacing.md },
  itemOn: { borderColor: c.borderStrong },
  itemMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  score: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: "center", justifyContent: "center", backgroundColor: c.surface },
  thumb: { width: 44, height: 52, borderRadius: radius.sm },
  iconBtn: { width: 44, height: 56, alignItems: "center", justifyContent: "center" },
  own: { width: 120, gap: 4 },
  ownImg: { width: 120, height: 150, borderRadius: radius.lg, ...glassCard(c) },
}));
