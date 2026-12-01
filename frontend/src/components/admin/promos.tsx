import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { Image } from "expo-image";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Promotion, api, apiUpload } from "@/src/api";
import { img } from "@/src/brand";
import { usePhotoPicker } from "@/src/photo-picker";
import { useApi } from "@/src/use-api";
import { Body, Button, Chip, Display, Eyebrow, Field, Loading, StatusPill } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type ClientLite = { id: string; name: string };

function PromoCard({ p, clients, onDone }: { p: Promotion; clients: ClientLite[]; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ title: p.title, description: p.description, code: p.code || "", discount_percent: String(p.discount_percent) });
  const [ids, setIds] = useState<string[]>(p.client_ids || []);
  const [priv, setPriv] = useState((p.client_ids || []).length > 0);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const picker = usePhotoPicker(async (ph) => {
    setUploading(true);
    try {
      await apiUpload(`/admin/promo-photo/${p.id}`, {}, { photo: { uri: ph.uri, name: ph.fileName || "promo.jpg", mimeType: ph.mimeType || "image/jpeg" } });
      toast("Foto añadida a la promoción");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setUploading(false);
    }
  }, "Elige la foto que verán tus clientas en la promoción.");
  const names = (p.client_ids || []).map((id) => clients.find((c) => c.id === id)?.name).filter(Boolean);
  const q = search.trim().toLowerCase();
  const found = clients.filter((c) => !ids.includes(c.id) && (!q || c.name.toLowerCase().includes(q))).slice(0, 6);
  const save = async () => {
    if (priv && ids.length === 0) return toast("Elige al menos una clienta o marca «Todas»", "error");
    await api(`/admin/promotions/${p.id}`, { method: "PUT", body: { ...f, discount_percent: parseInt(f.discount_percent || "0", 10), applies_to: p.applies_to, image: p.image || null, client_ids: priv ? ids : [] } });
    setEdit(false);
    toast("Promoción guardada");
    onDone();
  };
  const action = async (a: string) => {
    await api(`/admin/promotions/${p.id}/${a}`, { method: "POST" });
    toast({ publish: names.length ? `Enviada en privado a ${names.length} ${names.length === 1 ? "clienta" : "clientas"}` : "Publicada para todas tus clientas", unpublish: "Retirada", delete: "Eliminada" }[a] || "Hecho");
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
      {p.image ? <Image source={{ uri: img(p.image) }} style={styles.photo} contentFit="cover" transition={300} testID={`promo-photo-${p.id}`} /> : null}
      {edit ? (
        <View style={{ gap: spacing.sm }}>
          <Field testID={`promo-title-input-${p.id}`} label="Título" value={f.title} onChangeText={(v) => setF({ ...f, title: v })} />
          <Field testID={`promo-desc-input-${p.id}`} label="Descripción" value={f.description} onChangeText={(v) => setF({ ...f, description: v })} multiline />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <View style={{ flex: 1 }}><Field testID={`promo-code-input-${p.id}`} label="Código" value={f.code} autoCapitalize="characters" onChangeText={(v) => setF({ ...f, code: v })} /></View>
            <View style={{ width: 100 }}><Field testID={`promo-discount-input-${p.id}`} label="% desc." value={f.discount_percent} keyboardType="number-pad" onChangeText={(v) => setF({ ...f, discount_percent: v })} /></View>
          </View>
          <Eyebrow>¿Quién la ve?</Eyebrow>
          <View style={styles.tags}>
            <Chip testID={`promo-audience-all-${p.id}`} icon="users" label="Todas las clientas" selected={!priv} onPress={() => setPriv(false)} />
            <Chip testID={`promo-audience-private-${p.id}`} icon="lock" label="Privada" selected={priv} onPress={() => setPriv(true)} />
          </View>
          {priv ? (
            <>
              <View style={styles.tags}>
                {ids.map((id) => <Chip key={id} testID={`promo-client-on-${id}`} icon="x" label={clients.find((c) => c.id === id)?.name || "Clienta"} selected onPress={() => setIds(ids.filter((x) => x !== id))} />)}
              </View>
              <Field testID={`promo-client-search-${p.id}`} label="Añadir clienta" value={search} onChangeText={setSearch} placeholder="Busca por nombre" />
              <View style={styles.tags}>
                {found.map((c) => <Chip key={c.id} testID={`promo-client-add-${c.id}`} icon="plus" label={c.name} onPress={() => { setIds([...ids, c.id]); setSearch(""); }} />)}
              </View>
            </>
          ) : null}
          <Button testID={`promo-save-${p.id}`} title="Guardar" icon="check" onPress={save} />
        </View>
      ) : (
        <>
          <Display size={20}>{p.title} · -{p.discount_percent}%</Display>
          <Body muted>{p.description}</Body>
          {p.code ? <Body size={13} weight="700" style={{ letterSpacing: 1 }}>Código: {p.code}</Body> : null}
          <View style={styles.audience}><Feather name={names.length ? "lock" : "users"} size={13} color={colors.brand} /><Body size={12} weight="600" style={{ color: colors.brand, flex: 1 }} numberOfLines={2}>{names.length ? `Privada · solo para ${names.join(", ")}` : "Para todas las clientas"}</Body></View>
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
        <Button testID={`promo-photo-button-${p.id}`} title={p.image ? "Cambiar foto" : "Foto"} icon="image" variant="secondary" onPress={() => picker.ask("library")} loading={uploading} style={styles.btn} />
        <Button testID={`promo-delete-${p.id}`} title="Borrar" variant="ghost" onPress={() => action("delete")} style={{ minHeight: 44, paddingHorizontal: spacing.sm }} />
      </View>
      {picker.sheet}
    </View>
  );
}

export function PromosPanel() {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const q = useApi<Promotion[]>("/admin/promotions");
  const clients = useApi<ClientLite[]>("/admin/clients");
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
      {q.isLoading ? <Loading /> : (q.data || []).map((p) => <PromoCard key={p.id} p={p} clients={clients.data || []} onDone={() => q.refetch()} />)}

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
  card: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ai: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.brandTertiary, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center", marginTop: spacing.xs },
  photo: { height: 150, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  audience: { flexDirection: "row", alignItems: "center", gap: 8 },
  btn: { minHeight: 44, paddingHorizontal: spacing.md },
}));
