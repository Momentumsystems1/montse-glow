import { useState } from "react";
import { RefreshControl, View } from "react-native";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Promotion, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Display, Eyebrow, Field, Loading, StatusPill } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

function PromoCard({ p, onDone }: { p: Promotion; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ title: p.title, description: p.description, code: p.code || "", discount_percent: String(p.discount_percent) });
  const save = async () => {
    await api(`/admin/promotions/${p.id}`, { method: "PUT", body: { ...f, discount_percent: parseInt(f.discount_percent || "0", 10), applies_to: p.applies_to } });
    setEdit(false);
    toast("Promoción guardada");
    onDone();
  };
  const action = async (a: string) => {
    await api(`/admin/promotions/${p.id}/${a}`, { method: "POST" });
    toast({ publish: "Publicada para todas tus clientas", unpublish: "Retirada", delete: "Eliminada" }[a] || "Hecho");
    onDone();
  };
  return (
    <View style={styles.card} testID={`promo-admin-${p.id}`}>
      <View style={styles.rowBetween}>
        {p.source === "ai" ? (
          <View style={styles.ai}><Feather name="aperture" size={11} color={colors.onBrandTertiary} /><Body size={11} weight="600" style={{ color: colors.onBrandTertiary }}>Propuesta de Ona</Body></View>
        ) : <View />}
        <StatusPill status={p.status} />
      </View>
      {edit ? (
        <View style={{ gap: spacing.sm }}>
          <Field testID={`promo-title-input-${p.id}`} label="Título" value={f.title} onChangeText={(v) => setF({ ...f, title: v })} />
          <Field testID={`promo-desc-input-${p.id}`} label="Descripción" value={f.description} onChangeText={(v) => setF({ ...f, description: v })} multiline />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <View style={{ flex: 1 }}><Field testID={`promo-code-input-${p.id}`} label="Código" value={f.code} autoCapitalize="characters" onChangeText={(v) => setF({ ...f, code: v })} /></View>
            <View style={{ width: 100 }}><Field testID={`promo-discount-input-${p.id}`} label="% desc." value={f.discount_percent} keyboardType="number-pad" onChangeText={(v) => setF({ ...f, discount_percent: v })} /></View>
          </View>
          <Button testID={`promo-save-${p.id}`} title="Guardar" onPress={save} />
        </View>
      ) : (
        <>
          <Display size={20}>{p.title} · -{p.discount_percent}%</Display>
          <Body muted>{p.description}</Body>
          {p.code ? <Body size={13} weight="700" style={{ letterSpacing: 1 }}>Código: {p.code}</Body> : null}
          {p.rationale ? <Body size={12} style={{ color: colors.brand }}>Por qué ahora: {p.rationale}</Body> : null}
        </>
      )}
      <View style={styles.actions}>
        {p.status === "published" ? (
          <Button testID={`promo-unpublish-${p.id}`} title="Retirar" variant="secondary" onPress={() => action("unpublish")} style={styles.btn} />
        ) : (
          <Button testID={`promo-publish-${p.id}`} title="Publicar" icon="send" onPress={() => action("publish")} style={styles.btn} />
        )}
        <Button testID={`promo-edit-${p.id}`} title={edit ? "Cancelar" : "Editar"} variant="secondary" onPress={() => setEdit(!edit)} style={styles.btn} />
        <Button testID={`promo-delete-${p.id}`} title="Borrar" variant="ghost" onPress={() => action("delete")} style={{ minHeight: 40, paddingHorizontal: spacing.sm }} />
      </View>
    </View>
  );
}

export function PromosPanel() {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const q = useApi<Promotion[]>("/admin/promotions");
  const [thinking, setThinking] = useState(false);
  const [tip, setTip] = useState({ title: "", body: "" });

  const suggest = async () => {
    setThinking(true);
    try {
      const r = await api("/admin/promotions-suggest", { method: "POST" });
      toast(`${r.length} propuestas listas para revisar`);
      q.refetch();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setThinking(false);
    }
  };
  const createManual = async () => {
    await api("/admin/promotions", { body: { title: "Nueva promoción", description: "Describe tu promoción", discount_percent: 10, applies_to: "all" } });
    q.refetch();
  };
  const saveTip = async () => {
    if (!tip.title || !tip.body) return toast("Completa el consejo", "error");
    await api("/admin/tips", { body: { ...tip, category: "Consejo de Montse", skin_types: ["all"] } });
    setTip({ title: "", body: "" });
    toast("Consejo publicado para tus clientas");
  };

  return (
    <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xl }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}>
      <View style={styles.hero}>
        <Feather name="aperture" size={22} color={colors.brandTertiary} />
        <Display size={22} style={{ color: colors.onSurfaceInverse }}>Promociones inteligentes</Display>
        <Body style={{ color: colors.brandTertiary }}>La plataforma analiza los huecos de tu agenda y las ventas de tu línea, y te propone promociones para fidelizar. Tú decides qué publicar.</Body>
        <Button testID="suggest-promos-button" title="Proponer promociones" icon="zap" onPress={suggest} loading={thinking} style={{ marginTop: spacing.sm }} />
      </View>
      <Button testID="create-promo-button" title="Crear promoción manual" variant="secondary" icon="plus" onPress={createManual} />
      {q.isLoading ? <Loading /> : (q.data || []).map((p) => <PromoCard key={p.id} p={p} onDone={() => q.refetch()} />)}

      <View style={[styles.card, { marginTop: spacing.md }]}>
        <Eyebrow>Publicar un consejo de cuidado</Eyebrow>
        <Field testID="tip-title-input" label="Título" value={tip.title} onChangeText={(v) => setTip({ ...tip, title: v })} placeholder="Ej. Exfolia una vez por semana" />
        <Field testID="tip-body-input" label="Consejo" value={tip.body} onChangeText={(v) => setTip({ ...tip, body: v })} multiline placeholder="Cuéntales cómo y por qué..." />
        <Button testID="tip-save-button" title="Publicar consejo" onPress={saveTip} />
      </View>
    </KeyboardAwareScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  hero: { backgroundColor: c.surfaceInverse, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.xs },
  card: { backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ai: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.brandTertiary, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  actions: { flexDirection: "row", gap: spacing.sm, alignItems: "center", marginTop: spacing.xs },
  btn: { minHeight: 40, paddingHorizontal: spacing.lg },
}));
