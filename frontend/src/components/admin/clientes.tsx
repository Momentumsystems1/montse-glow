import { useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { CONCERNS, SKIN_TYPES } from "@/src/brand";
import { Avatar, Body, Button, Chip, Display, ErrorState, Eyebrow, Field, Loading, StatusPill, eur, fmtDate } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type ClientRow = { id: string; name: string; email: string; phone?: string; points: number; tier: string; skin_type?: string; skin_validated: boolean; treatments: number; last_visit?: string; professional: { id: string; name: string; assigned: boolean } };

const label = (list: readonly { id: string; label: string }[], id?: string | null) => list.find((x) => x.id === id)?.label || id || "—";

function ScanRow({ sc, onDone }: { sc: any; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(sc.review?.note || "");
  const save = async () => {
    try {
      await api(`/admin/scans/${sc.id}/review`, { body: { note } });
      toast("Análisis revisado: la clienta ya lo ve como validado");
      setOpen(false);
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <View style={styles.line} testID={`client-scan-${sc.id}`}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Body weight="600" numberOfLines={1}>{sc.product_name}</Body>
          <Body size={12} muted>Ona: {sc.score ?? "—"}/100 · {sc.review ? `Revisado por ${sc.review.by}` : "Sin revisar"}</Body>
        </View>
        <Pressable testID={`client-scan-review-${sc.id}`} onPress={() => setOpen(!open)} hitSlop={10} style={styles.iconBtn}>
          <Feather name={sc.review ? "check-circle" : "edit-3"} size={18} color={sc.review ? colors.success : colors.brand} />
        </Pressable>
      </View>
      {open ? (
        <View style={{ gap: spacing.sm }}>
          <Body size={13} muted>{sc.summary}</Body>
          <Field testID={`client-scan-note-${sc.id}`} label="Tu valoración para la clienta (opcional)" value={note} onChangeText={setNote} multiline />
          <Button testID={`client-scan-save-${sc.id}`} title="Marcar como revisado" icon="check" onPress={save} style={styles.smallBtn} />
        </View>
      ) : null}
    </View>
  );
}

function ClientDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const q = useApi<any>(`/admin/clients/${id}`);
  const [saving, setSaving] = useState(false);

  const assign = async (pid: string | null) => {
    setSaving(true);
    try {
      await api(`/admin/clients/${id}/professional`, { method: "PUT", body: { professional_id: pid } });
      toast(pid ? "Profesional asignada" : "Asignación automática");
      await q.refetch();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (q.isLoading) return <Loading label="Cargando ficha..." />;
  if (q.isError || !q.data) return <ErrorState onRetry={() => q.refetch()} />;
  const c = q.data;
  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />} keyboardShouldPersistTaps="handled">
      <Pressable testID="client-back" onPress={onBack} style={styles.back} hitSlop={10}>
        <Feather name="arrow-left" size={18} color={colors.onSurface} />
        <Body weight="600">Todas las clientas</Body>
      </Pressable>
      <View style={styles.head}>
        <Avatar name={c.name} size={52} dark />
        <View style={{ flex: 1 }}>
          <Display size={24} testID="client-name">{c.name}</Display>
          <Body size={13} muted>{c.email}{c.phone ? ` · ${c.phone}` : ""}</Body>
        </View>
      </View>
      <View style={styles.stats}>
        {[[c.tier, "Nivel"], [String(c.points), "Puntos"], [String(c.treatments), "Tratamientos"], [eur(c.spent), "Gastado"]].map(([v, l]) => (
          <View key={l} style={styles.stat}>
            <Body weight="700" size={15}>{v}</Body>
            <Body size={11} muted>{l}</Body>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Eyebrow>Profesional que lleva su cuenta</Eyebrow>
        <Body size={12} muted>{c.professional.assigned ? "Asignada por el centro." : `Automático: ahora es ${c.professional.name}, con quien más ha venido.`}</Body>
        <View style={[styles.tags, saving && { opacity: 0.5 }]}>
          <Chip testID="client-pro-auto" label="Automático" selected={!c.professional.assigned} onPress={() => assign(null)} />
          {c.staff.map((s: any) => <Chip key={s.id} testID={`client-pro-${s.id}`} label={s.name} selected={c.professional.assigned && c.professional.id === s.id} onPress={() => assign(s.id)} />)}
        </View>
      </View>

      <View style={styles.card}>
        <Eyebrow>Su piel</Eyebrow>
        <Body>Tipo: <Body weight="600">{label(SKIN_TYPES, c.skin_type)}</Body> · {c.skin_validated ? "validado por el centro" : "sin validar"}</Body>
        <Body size={13} muted>Preocupaciones: {(c.concerns || []).map((x: string) => label(CONCERNS, x)).join(", ") || "sin indicar"}</Body>
        <Body size={13} muted>Sensibilidad: {c.sensitivity || "sin indicar"}{c.birthday ? ` · Cumpleaños: ${fmtDate(c.birthday)}` : ""}</Body>
        {c.skin_analysis?.final?.note ? <Body size={13}>Tu nota: {c.skin_analysis.final.note}</Body> : null}
      </View>

      <View style={styles.card}>
        <Eyebrow>Historial de citas</Eyebrow>
        {c.appointments.length === 0 ? <Body muted size={13}>Aún no ha reservado.</Body> : null}
        {c.appointments.map((a: any) => (
          <View key={a.id} style={[styles.line, styles.rowBetween]}>
            <View style={{ flex: 1 }}>
              <Body weight="600" numberOfLines={1}>{a.service_name}</Body>
              <Body size={12} muted>{fmtDate(a.date)} · {a.start} · {a.staff_name}</Body>
            </View>
            <StatusPill status={a.status} />
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Eyebrow>Pedidos de producto</Eyebrow>
        {c.orders.length === 0 ? <Body muted size={13}>Sin pedidos.</Body> : null}
        {c.orders.map((o: any) => (
          <View key={o.id} style={[styles.line, styles.rowBetween]}>
            <View style={{ flex: 1 }}>
              <Body weight="600" numberOfLines={2}>{o.items.join(", ")}</Body>
              <Body size={12} muted>{fmtDate(o.created_at.slice(0, 10))} · {eur(o.total)}</Body>
            </View>
            <StatusPill status={o.status} />
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Eyebrow>Productos analizados por Ona</Eyebrow>
        <Body size={12} muted>La clienta los ve como orientativos hasta que los revisas.</Body>
        {c.scans.length === 0 ? <Body muted size={13}>No ha escaneado productos.</Body> : null}
        {c.scans.map((sc: any) => <ScanRow key={sc.id} sc={sc} onDone={() => q.refetch()} />)}
      </View>

      <View style={styles.card}>
        <Eyebrow>Movimientos de puntos</Eyebrow>
        {c.points_log.length === 0 ? <Body muted size={13}>Sin movimientos.</Body> : null}
        {c.points_log.map((p: any) => (
          <View key={p.id} style={[styles.line, styles.rowBetween]}>
            <Body size={13} style={{ flex: 1 }} numberOfLines={1}>{p.reason}</Body>
            <Body size={13} weight="700" style={{ color: p.points > 0 ? colors.success : colors.error }}>{p.points > 0 ? "+" : ""}{p.points}</Body>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function ClientesPanel() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const q = useApi<ClientRow[]>("/admin/clients");
  const [search, setSearch] = useState("");
  const [sel, setSel] = useState<string | null>(null);

  if (sel) return <ClientDetail id={sel} onBack={() => { setSel(null); q.refetch(); }} />;
  if (q.isLoading) return <Loading label="Cargando clientas..." />;
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  const s = search.trim().toLowerCase();
  const list = (q.data || []).filter((c) => !s || c.name.toLowerCase().includes(s) || c.email.toLowerCase().includes(s) || (c.phone || "").includes(s));
  return (
    <FlatList
      data={list}
      keyExtractor={(c) => c.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: spacing.xl, gap: spacing.sm, paddingBottom: insets.bottom + spacing.xl }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}
      ListHeaderComponent={<View style={{ marginBottom: spacing.sm }}><Field testID="clients-search" label={`${(q.data || []).length} clientas`} value={search} onChangeText={setSearch} placeholder="Buscar por nombre, email o teléfono" autoCapitalize="none" /></View>}
      ListEmptyComponent={<Body muted testID="clients-empty">No hay clientas que coincidan.</Body>}
      renderItem={({ item: c }) => (
        <Pressable style={styles.rowCard} testID={`client-row-${c.id}`} onPress={() => setSel(c.id)}>
          <Avatar name={c.name} size={40} />
          <View style={{ flex: 1 }}>
            <Body weight="700" numberOfLines={1}>{c.name}</Body>
            <Body size={12} muted numberOfLines={1}>{c.tier} · {c.points} pts · con {c.professional.name}</Body>
            <Body size={12} muted numberOfLines={1}>{c.last_visit ? `Última visita ${fmtDate(c.last_visit)} · ${c.treatments} tratamientos` : "Aún sin visitas"}</Body>
          </View>
          <Feather name="chevron-right" size={18} color={colors.muted} />
        </Pressable>
      )}
    />
  );
}

const useStyles = makeStyles((c) => ({
  rowCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, minHeight: 64 },
  back: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44 },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, backgroundColor: c.brandTertiary, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: "center", gap: 2 },
  card: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  line: { borderTopWidth: 1, borderTopColor: c.divider, paddingTop: spacing.sm, gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  smallBtn: { minHeight: 44 },
}));
