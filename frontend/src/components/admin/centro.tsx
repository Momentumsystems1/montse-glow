import { useEffect, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useQueryClient } from "@tanstack/react-query";
import { Product, Service, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Chip, Eyebrow, Field, Loading, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const CATEGORIES = ["Faciales", "Corporales", "Rituales", "Depilación"];
type Detail = { intro: string; for_whom: string[]; benefits: string[]; steps: string[]; aftercare: string[]; not_recommended: string[]; frequency: string; reviewed?: boolean };
type AdminService = Service & { active: boolean; repeat_days?: number | null; detail?: Detail };
const DETAIL_LISTS: [keyof Detail, string][] = [["for_whom", "Para quién es"], ["benefits", "Beneficios"], ["steps", "Cómo es la sesión"], ["aftercare", "Cuidados posteriores"], ["not_recommended", "Cuándo no es recomendable"]];
const num = (v: string) => parseFloat(v.replace(",", ".")) || 0;

// ---------------------------------------------------------------- Tratamientos
function ServiceForm({ svc, onDone }: { svc?: AdminService; onDone: () => void }) {
  const styles = useStyles();
  const toast = useToast();
  const [f, setF] = useState({ name: svc?.name || "", category: svc?.category || "Faciales", duration: String(svc?.duration || 45), price: String(svc?.price ?? ""), description: svc?.description || "", repeat: svc?.repeat_days ? String(svc.repeat_days) : "", active: svc?.active ?? true });
  const [busy, setBusy] = useState(false);
  const id = svc?.id || "new";
  const save = async () => {
    setBusy(true);
    try {
      const body = { name: f.name.trim(), category: f.category, duration: parseInt(f.duration, 10) || 0, price: num(f.price), description: f.description.trim(), repeat_days: f.repeat ? parseInt(f.repeat, 10) : null, active: f.active };
      await api(svc ? `/admin/services/${svc.id}` : "/admin/services", { method: svc ? "PUT" : "POST", body });
      toast(svc ? "Tratamiento guardado" : "Tratamiento creado");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <Field testID={`svc-name-${id}`} label="Nombre" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
      <View style={styles.tags}>{CATEGORIES.map((c) => <Chip key={c} testID={`svc-cat-${id}-${c}`} label={c} selected={f.category === c} onPress={() => setF({ ...f, category: c })} />)}</View>
      <View style={styles.cols}>
        <View style={{ flex: 1 }}><Field testID={`svc-duration-${id}`} label="Minutos" value={f.duration} keyboardType="number-pad" onChangeText={(v) => setF({ ...f, duration: v })} /></View>
        <View style={{ flex: 1 }}><Field testID={`svc-price-${id}`} label="Precio €" value={f.price} keyboardType="decimal-pad" onChangeText={(v) => setF({ ...f, price: v })} /></View>
        <View style={{ flex: 1 }}><Field testID={`svc-repeat-${id}`} label="Repetir (días)" value={f.repeat} keyboardType="number-pad" placeholder="auto" onChangeText={(v) => setF({ ...f, repeat: v })} /></View>
      </View>
      <Field testID={`svc-desc-${id}`} label="Descripción breve" value={f.description} onChangeText={(v) => setF({ ...f, description: v })} multiline />
      <View style={styles.tags}><Chip testID={`svc-active-${id}`} icon={f.active ? "eye" : "eye-off"} label={f.active ? "Visible para clientas" : "Oculto"} selected={f.active} onPress={() => setF({ ...f, active: !f.active })} /></View>
      <Button testID={`svc-save-${id}`} title="Guardar" onPress={save} loading={busy} style={styles.btn} />
    </View>
  );
}

function DetailForm({ svc, onDone }: { svc: AdminService; onDone: () => void }) {
  const toast = useToast();
  const styles = useStyles();
  const [d, setD] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const det: Detail = svc.detail || (await api<AdminService>(`/services/${svc.id}/detail`)).detail!;
        if (!alive) return;
        const out: Record<string, string> = { intro: det.intro || "", frequency: det.frequency || "" };
        DETAIL_LISTS.forEach(([k]) => { out[k] = ((det[k] as string[]) || []).join("\n"); });
        setD(out);
      } catch (e: any) {
        if (alive) setError(e.message);
      }
    })();
    return () => { alive = false; };
  }, [svc]);
  const approve = async () => {
    if (!d) return;
    setBusy(true);
    try {
      const body: any = { intro: d.intro.trim(), frequency: d.frequency.trim() };
      DETAIL_LISTS.forEach(([k]) => { body[k] = d[k].split("\n").map((x) => x.trim()).filter(Boolean); });
      await api(`/admin/services/${svc.id}/detail`, { method: "PUT", body });
      toast("Ficha aprobada: tus clientas ya la ven como definitiva");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  if (error) return <Body size={13} muted testID={`svc-detail-error-${svc.id}`}>{svc.active ? error : "Activa el tratamiento para que Ona prepare su ficha."}</Body>;
  if (!d) return <Loading label="Ona está preparando la ficha..." />;
  return (
    <View style={{ gap: spacing.sm }}>
      <Body size={12} muted>{svc.detail?.reviewed ? "Ficha aprobada. Puedes corregirla y volver a guardarla." : "Borrador de Ona. Corrígelo y apruébalo; una línea por punto."}</Body>
      <Field testID={`svc-detail-intro-${svc.id}`} label="Introducción" value={d.intro} onChangeText={(v) => setD({ ...d, intro: v })} multiline />
      {DETAIL_LISTS.map(([k, l]) => <Field key={k} testID={`svc-detail-${k}-${svc.id}`} label={l} value={d[k]} onChangeText={(v) => setD({ ...d, [k]: v })} multiline style={styles.tall} />)}
      <Field testID={`svc-detail-frequency-${svc.id}`} label="Frecuencia recomendada" value={d.frequency} onChangeText={(v) => setD({ ...d, frequency: v })} multiline />
      <Button testID={`svc-detail-approve-${svc.id}`} title="Aprobar ficha" icon="check" onPress={approve} loading={busy} style={styles.btn} />
    </View>
  );
}

function ServiceCard({ svc, onDone }: { svc: AdminService; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [mode, setMode] = useState<"" | "edit" | "detail">("");
  const done = () => { setMode(""); onDone(); };
  const ficha = svc.detail?.reviewed ? "Ficha aprobada" : svc.detail ? "Ficha de Ona pendiente de aprobar" : "Sin ficha";
  return (
    <View style={[styles.card, !svc.active && { opacity: 0.6 }]} testID={`svc-card-${svc.id}`}>
      <Body weight="700" size={15}>{svc.name}{svc.active ? "" : " (oculto)"}</Body>
      <Body size={13} muted>{svc.category} · {svc.duration} min · {eur(svc.price)}</Body>
      <Body size={12} style={{ color: svc.detail?.reviewed ? colors.success : colors.brand }}>{ficha}</Body>
      <View style={styles.actions}>
        <Button testID={`svc-edit-${svc.id}`} title={mode === "edit" ? "Cerrar" : "Editar"} variant="secondary" onPress={() => setMode(mode === "edit" ? "" : "edit")} style={styles.half} />
        <Button testID={`svc-detail-${svc.id}`} title={mode === "detail" ? "Cerrar" : "Ficha"} variant="secondary" icon="file-text" onPress={() => setMode(mode === "detail" ? "" : "detail")} style={styles.half} />
      </View>
      {mode === "edit" ? <ServiceForm svc={svc} onDone={done} /> : null}
      {mode === "detail" ? <DetailForm svc={svc} onDone={done} /> : null}
    </View>
  );
}

function Tratamientos() {
  const styles = useStyles();
  const qc = useQueryClient();
  const q = useApi<AdminService[]>("/admin/services");
  const [adding, setAdding] = useState(false);
  const done = () => { setAdding(false); q.refetch(); qc.invalidateQueries({ queryKey: ["/services"] }); };
  if (q.isLoading) return <Loading label="Cargando tratamientos..." />;
  return (
    <>
      <Button testID="svc-add" title={adding ? "Cancelar" : "Nuevo tratamiento"} variant="secondary" icon={adding ? "x" : "plus"} onPress={() => setAdding(!adding)} />
      {adding ? <View style={styles.card}><ServiceForm onDone={done} /></View> : null}
      {(q.data || []).map((s) => <ServiceCard key={s.id} svc={s} onDone={done} />)}
    </>
  );
}

// ---------------------------------------------------------------- Productos
function ProductForm({ p, onDone }: { p?: Product; onDone: () => void }) {
  const styles = useStyles();
  const toast = useToast();
  const [f, setF] = useState({ name: p?.name || "", tagline: p?.tagline || "", description: p?.description || "", size: p?.size || "", price: String(p?.price ?? ""), stock: String(p?.stock ?? 0) });
  const [busy, setBusy] = useState(false);
  const id = p?.id || "new";
  const save = async () => {
    setBusy(true);
    try {
      const body = { name: f.name.trim(), tagline: f.tagline.trim(), description: f.description.trim(), size: f.size.trim(), price: num(f.price), stock: parseInt(f.stock, 10) || 0 };
      await api(p ? `/admin/products/${p.id}` : "/admin/products", { method: p ? "PUT" : "POST", body });
      toast(p ? "Producto guardado" : "Producto creado");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <Field testID={`prod-name-${id}`} label="Nombre" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
      <Field testID={`prod-tagline-${id}`} label="Frase corta" value={f.tagline} onChangeText={(v) => setF({ ...f, tagline: v })} />
      <Field testID={`prod-desc-${id}`} label="Descripción" value={f.description} onChangeText={(v) => setF({ ...f, description: v })} multiline />
      <View style={styles.cols}>
        <View style={{ flex: 1 }}><Field testID={`prod-size-${id}`} label="Tamaño" value={f.size} placeholder="50 ml" onChangeText={(v) => setF({ ...f, size: v })} /></View>
        <View style={{ flex: 1 }}><Field testID={`prod-price-${id}`} label="Precio €" value={f.price} keyboardType="decimal-pad" onChangeText={(v) => setF({ ...f, price: v })} /></View>
        <View style={{ flex: 1 }}><Field testID={`prod-stock-${id}`} label="Stock" value={f.stock} keyboardType="number-pad" onChangeText={(v) => setF({ ...f, stock: v })} /></View>
      </View>
      <Button testID={`prod-save-${id}`} title="Guardar" onPress={save} loading={busy} style={styles.btn} />
    </View>
  );
}

function ProductCard({ p, onDone }: { p: Product; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const toggle = async (key: "active" | "featured") => {
    try {
      await api(`/admin/products/${p.id}`, { method: "PUT", body: { [key]: !p[key] } });
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <View style={[styles.card, !p.active && { opacity: 0.6 }]} testID={`prod-card-${p.id}`}>
      <Body weight="700" size={15}>{p.name}</Body>
      <Body size={13} muted>{p.size ? `${p.size} · ` : ""}{eur(p.price)} · <Body size={13} weight="600" style={{ color: p.stock <= 3 ? colors.error : colors.onSurface }}>{p.stock} en stock</Body></Body>
      <View style={styles.tags}>
        <Chip testID={`prod-active-${p.id}`} icon={p.active ? "eye" : "eye-off"} label={p.active ? "En tienda" : "Oculto"} selected={p.active} onPress={() => toggle("active")} />
        <Chip testID={`prod-featured-${p.id}`} icon="star" label="Destacado" selected={p.featured} onPress={() => toggle("featured")} />
        <Chip testID={`prod-edit-${p.id}`} icon="edit-2" label={edit ? "Cerrar" : "Editar"} onPress={() => setEdit(!edit)} />
      </View>
      {edit ? <ProductForm p={p} onDone={() => { setEdit(false); onDone(); }} /> : null}
    </View>
  );
}

function Productos() {
  const styles = useStyles();
  const qc = useQueryClient();
  const q = useApi<Product[]>("/admin/products");
  const [adding, setAdding] = useState(false);
  const done = () => { setAdding(false); q.refetch(); qc.invalidateQueries({ queryKey: ["/products"] }); };
  if (q.isLoading) return <Loading label="Cargando productos..." />;
  return (
    <>
      <Button testID="prod-add" title={adding ? "Cancelar" : "Nuevo producto"} variant="secondary" icon={adding ? "x" : "plus"} onPress={() => setAdding(!adding)} />
      {adding ? <View style={styles.card}><ProductForm onDone={done} /></View> : null}
      {(q.data || []).map((p) => <ProductCard key={p.id} p={p} onDone={done} />)}
    </>
  );
}

// ---------------------------------------------------------------- Horario
type Day = { weekday: number; name: string; open: string | null; close: string | null };

function Horario() {
  const styles = useStyles();
  const toast = useToast();
  const q = useApi<{ days: Day[] }>("/admin/hours");
  const [days, setDays] = useState<Day[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (q.data) setDays(q.data.days); }, [q.data]);
  if (!days) return <Loading label="Cargando horario..." />;
  const upd = (i: number, patch: Partial<Day>) => setDays(days.map((d) => (d.weekday === i ? { ...d, ...patch } : d)));
  const save = async () => {
    setBusy(true);
    try {
      const r = await api<{ days: Day[] }>("/admin/hours", { method: "PUT", body: { days: days.map((d) => ({ weekday: d.weekday, open: d.open || null, close: d.close || null })) } });
      setDays(r.days);
      toast("Horario guardado: los huecos de reserva ya lo usan");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.card}>
      <Eyebrow>Horario de apertura</Eyebrow>
      <Body size={12} muted>Las clientas solo pueden reservar dentro de este horario. Formato 24 h, por ejemplo 10:00.</Body>
      {days.map((d) => {
        const open = d.open !== null;
        return (
          <View key={d.weekday} style={styles.dayRow} testID={`hours-day-${d.weekday}`}>
            <Body weight="600" style={{ width: 82, textTransform: "capitalize" }}>{d.name}</Body>
            <Chip testID={`hours-toggle-${d.weekday}`} label={open ? "Abierto" : "Cerrado"} selected={open} onPress={() => upd(d.weekday, open ? { open: null, close: null } : { open: "10:00", close: "20:00" })} />
            {open ? (
              <View style={[styles.cols, { flex: 1 }]}>
                <View style={{ flex: 1 }}><Field testID={`hours-open-${d.weekday}`} label="Abre" value={d.open || ""} onChangeText={(v) => upd(d.weekday, { open: v })} keyboardType="numbers-and-punctuation" maxLength={5} /></View>
                <View style={{ flex: 1 }}><Field testID={`hours-close-${d.weekday}`} label="Cierra" value={d.close || ""} onChangeText={(v) => upd(d.weekday, { close: v })} keyboardType="numbers-and-punctuation" maxLength={5} /></View>
              </View>
            ) : null}
          </View>
        );
      })}
      <Button testID="hours-save" title="Guardar horario" onPress={save} loading={busy} />
    </View>
  );
}

const SECTIONS = [["tratamientos", "Tratamientos"], ["productos", "Productos"], ["horario", "Horario"]] as const;

export function CentroPanel() {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const qc = useQueryClient();
  const [sec, setSec] = useState<(typeof SECTIONS)[number][0]>("tratamientos");
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith("/admin/") });
    setRefreshing(false);
  };
  return (
    <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.xl, gap: spacing.md, paddingBottom: insets.bottom + spacing.xxl }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}>
      <View style={styles.tags}>{SECTIONS.map(([k, l]) => <Chip key={k} testID={`centro-section-${k}`} label={l} selected={sec === k} onPress={() => setSec(k)} />)}</View>
      {sec === "tratamientos" ? <Tratamientos /> : sec === "productos" ? <Productos /> : <Horario />}
    </KeyboardAwareScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  card: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  cols: { flexDirection: "row", gap: spacing.sm },
  actions: { flexDirection: "row", gap: spacing.sm },
  half: { flex: 1, minHeight: 44 },
  btn: { minHeight: 44 },
  tall: { minHeight: 96, textAlignVertical: "top" },
  dayRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderTopWidth: 1, borderTopColor: c.divider, paddingTop: spacing.sm, minHeight: 56 },
}));
