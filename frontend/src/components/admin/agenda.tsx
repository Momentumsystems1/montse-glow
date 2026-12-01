import { useMemo, useState } from "react";
import { Modal, Pressable, RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Appointment, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Chip, Display, Eyebrow, Loading, PressableScale, eur, fmtDate, fmtLong, isoLocal, DAYS } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const PX = 1.5; // píxeles por minuto del calendario
const toMin = (h: string) => parseInt(h.slice(0, 2), 10) * 60 + parseInt(h.slice(3), 10);
const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

type Staff = { id: string; name: string };
type Move = { appointment_id: string; client_name: string; service_name: string; price: number; from: { date: string; start: string; staff_name: string }; to: { date: string; start: string; end: string; staff_id: string; staff_name: string } };
type Option = { id: number; kind: string; title: string; reason: string; moves: Move[]; day_revenue: number; recommended: boolean };
type Seg = { kind: "free" | "appt"; start: number; end: number; a?: Appointment };

function segments(appts: Appointment[], open: number, close: number): Seg[] {
  const out: Seg[] = [];
  let cur = open;
  [...appts].sort((x, y) => x.start.localeCompare(y.start)).forEach((a) => {
    const s = Math.max(toMin(a.start), cur);
    const e = Math.max(toMin(a.end), s + 15);
    if (s > cur) out.push({ kind: "free", start: cur, end: s });
    out.push({ kind: "appt", start: s, end: e, a });
    cur = e;
  });
  if (close > cur) out.push({ kind: "free", start: cur, end: close });
  return out;
}

// Columna de una profesional: citas y huecos libres apilados en orden, con altura proporcional al tiempo
function StaffColumn({ appts, open, close, onOpen }: { appts: Appointment[]; open: number; close: number; onOpen: (a: Appointment) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.col}>
      {segments(appts, open, close).map((s, i) => {
        const h = (s.end - s.start) * PX;
        if (s.kind === "free") {
          const mins = s.end - s.start;
          return mins >= 30 ? (
            <View key={i} style={[styles.free, { height: h }]} testID="agenda-free-slot">
              <Body size={11} weight="600" style={{ color: colors.success }}>Libre · {toHHMM(s.start)}–{toHHMM(s.end)}</Body>
              {mins >= 45 ? <Body size={11} style={{ color: colors.success }}>{mins} min disponibles</Body> : null}
            </View>
          ) : <View key={i} style={{ height: h }} />;
        }
        const a = s.a!;
        const pend = a.status === "pending";
        const done = a.status === "completed";
        const fg = pend ? colors.onBrandSecondary : done ? colors.muted : colors.onSurfaceInverse;
        return (
          <Pressable key={a.id} testID={`agenda-appointment-${a.id}`} onPress={() => onOpen(a)} style={[styles.block, { height: h - 2 }, pend ? styles.blockPending : done ? styles.blockDone : styles.blockOk]}>
            <View style={styles.blockTop}>
              <Body size={11} weight="700" style={{ color: fg }}>{a.start}–{a.end}</Body>
              {pend ? <View style={styles.badge}><Body size={9} weight="700" style={{ color: colors.onBrand, letterSpacing: 0.6 }}>POR APROBAR</Body></View> : done ? <Feather name="check" size={12} color={fg} /> : null}
            </View>
            <Body size={12} weight="600" numberOfLines={1} style={{ color: fg }}>{a.client_name}</Body>
            {h >= 62 ? <Body size={11} numberOfLines={1} style={{ color: fg }}>{a.service_name} · {eur(a.price)}</Body> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function AppointmentSheet({ a, onClose, onDone }: { a: Appointment; onClose: () => void; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const [options, setOptions] = useState<Option[] | null>(null);

  const act = async (action: string) => {
    setBusy(action);
    try {
      await api(`/admin/appointments/${a.id}/${action}`, { body: {} });
      toast({ approve: "Cita confirmada", reject: "Cita rechazada", complete: "Cita completada · puntos sumados", noshow: "Marcada como no asistida" }[action] || "Hecho");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  };
  const findOptions = async () => {
    setBusy("options");
    try {
      setOptions((await api<{ options: Option[] }>(`/admin/agenda/alternatives/${a.id}`, { method: "POST" })).options);
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  };
  const apply = async (o: Option) => {
    setBusy(`apply-${o.id}`);
    try {
      await api("/admin/agenda/apply", { body: { moves: o.moves.map((m) => ({ appointment_id: m.appointment_id, date: m.to.date, start: m.to.start, staff_id: m.to.staff_id })) } });
      toast(o.moves.length > 1 ? "Citas recolocadas · clientas avisadas" : "Cita movida · clienta avisada");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
      setOptions(null);
    } finally {
      setBusy("");
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} testID="agenda-sheet">
        <ScrollView contentContainerStyle={{ gap: spacing.md }} showsVerticalScrollIndicator={false}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Eyebrow>{a.status === "pending" ? "Solicitud por aprobar" : a.status === "completed" ? "Cita completada" : "Cita confirmada"}</Eyebrow>
              <Display size={24}>{a.client_name}</Display>
            </View>
            <PressableScale testID="agenda-sheet-close" onPress={onClose} style={styles.close}><Feather name="x" size={18} color={colors.onSurface} /></PressableScale>
          </View>
          <View style={styles.info}>
            <Body weight="600">{a.service_name} · {eur(a.price)}</Body>
            <Body size={13} muted>{fmtLong(a.date)} · {a.start}–{a.end} · con {a.staff_name}</Body>
            {a.client_phone ? <Body size={13} muted>Tel. {a.client_phone}</Body> : null}
            {a.notes ? <Body size={13} style={{ color: colors.brand }}>Nota: {a.notes}</Body> : null}
          </View>

          {options === null && a.status !== "completed" ? (
            <>
              <View style={styles.actions}>
                {a.status === "pending" ? (
                  <>
                    <Button testID="agenda-approve" title="Aprobar" icon="check" onPress={() => act("approve")} loading={busy === "approve"} style={styles.flex} />
                    <Button testID="agenda-reject" title="Rechazar" icon="x" variant="secondary" onPress={() => act("reject")} loading={busy === "reject"} style={styles.flex} />
                  </>
                ) : (
                  <>
                    <Button testID="agenda-complete" title="Completada" icon="check" onPress={() => act("complete")} loading={busy === "complete"} style={styles.flex} />
                    <Button testID="agenda-noshow" title="No vino" icon="user-x" variant="secondary" onPress={() => act("noshow")} loading={busy === "noshow"} style={styles.flex} />
                  </>
                )}
              </View>
              <Button testID="agenda-other-option" title="No me va bien · buscar otra opción" icon="zap" variant="gold" onPress={findOptions} loading={busy === "options"} />
              <Body size={12} muted>La app busca el mejor cambio para no perder ingresos: si choca con una cita de menor valor, propone aplazar esa.</Body>
            </>
          ) : null}

          {options !== null ? (
            <>
              <Eyebrow>Opciones propuestas</Eyebrow>
              {options.length === 0 ? <Body muted testID="agenda-no-options">No hay huecos libres en los próximos días. Puedes rechazar la solicitud.</Body> : null}
              {options.map((o) => (
                <View key={o.id} style={[styles.option, o.recommended && styles.optionBest]} testID={`agenda-option-${o.id}`}>
                  {o.recommended ? <View style={styles.best}><Feather name="star" size={11} color={colors.onBrand} /><Body size={10} weight="700" style={{ color: colors.onBrand, letterSpacing: 0.6 }}>RECOMENDADA</Body></View> : null}
                  <Body weight="700">{o.title}</Body>
                  <Body size={13} muted>{o.reason}</Body>
                  {o.moves.map((m) => (
                    <View key={m.appointment_id} style={styles.move}>
                      <Body size={12} weight="600" numberOfLines={1}>{m.client_name} · {eur(m.price)}</Body>
                      <Body size={12} muted>{fmtDate(m.from.date)} {m.from.start} → {fmtDate(m.to.date)} {m.to.start} · {m.to.staff_name}</Body>
                    </View>
                  ))}
                  <Body size={12} weight="600" style={{ color: colors.success }}>{o.day_revenue > 0 ? `Mantienes ${eur(o.day_revenue)} ese día` : "El ingreso pasa a otro día"}</Body>
                  <Button testID={`agenda-apply-${o.id}`} title="Aplicar y avisar" icon="check" variant={o.recommended ? "primary" : "secondary"} onPress={() => apply(o)} loading={busy === `apply-${o.id}`} />
                </View>
              ))}
              <Button testID="agenda-options-back" title="Volver" variant="ghost" onPress={() => setOptions(null)} />
            </>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function AgendaPanel({ onChange }: { onChange: () => void }) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 720;
  const days = useMemo(() => Array.from({ length: 28 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }), []);
  const [day, setDay] = useState(isoLocal(days[0]));
  const [staffId, setStaffId] = useState<string | null>(null);
  const [sel, setSel] = useState<Appointment | null>(null);
  const pending = useApi<Appointment[]>("/admin/appointments/pending");
  const agenda = useApi<any>(`/admin/agenda?date=${day}`);
  const A = agenda.data;
  const staff: Staff[] = A?.staff || [];
  const current = staffId || staff[0]?.id;
  const pendDays = new Set((pending.data || []).map((a) => a.date));

  const refresh = () => {
    pending.refetch();
    agenda.refetch();
    onChange();
  };
  const approveAll = async () => {
    const r = await api("/admin/appointments/approve-all", { method: "POST" });
    toast(`${r.approved} citas confirmadas`);
    refresh();
  };
  const open = A?.open ? toMin(A.hours[0]) : 0;
  const close = A?.open ? toMin(A.hours[1]) : 0;
  const hours = A?.open ? Array.from({ length: Math.ceil((close - open) / 60) }, (_, i) => open + i * 60) : [];
  const of = (id: string): Appointment[] => (A?.appointments || []).filter((a: Appointment) => a.staff_id === id);
  const shown = wide ? staff : staff.filter((s) => s.id === current);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl, gap: spacing.md, paddingTop: spacing.lg }} refreshControl={<RefreshControl refreshing={agenda.isRefetching} onRefresh={refresh} tintColor={colors.brand} />}>
      {(pending.data || []).length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <View style={[styles.padH, styles.rowBetween]}>
            <Eyebrow>Por aprobar · {(pending.data || []).length}</Eyebrow>
            <Button testID="approve-all-button" title="Aprobar todas" variant="ghost" onPress={approveAll} style={{ minHeight: 32, paddingHorizontal: 0 }} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
            {(pending.data || []).map((a) => (
              <PressableScale key={a.id} testID={`pending-appointment-${a.id}`} onPress={() => { setDay(a.date); setStaffId(a.staff_id); setSel(a); }} style={styles.pend}>
                <Body size={13} weight="700" numberOfLines={1}>{a.client_name}</Body>
                <Body size={12} numberOfLines={1}>{a.service_name} · {eur(a.price)}</Body>
                <Body size={12} muted numberOfLines={1}>{fmtDate(a.date)} · {a.start} · {a.staff_name}</Body>
              </PressableScale>
            ))}
          </ScrollView>
        </View>
      ) : <View style={styles.padH}><Body muted testID="no-pending-appointments">Sin solicitudes pendientes. La agenda está al día.</Body></View>}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {days.map((d) => {
          const iso = isoLocal(d);
          const active = iso === day;
          return (
            <PressableScale key={iso} testID={`admin-day-${iso}`} onPress={() => setDay(iso)} style={[styles.day, active && styles.daySel]}>
              <Body size={10} style={{ color: active ? colors.onSurfaceInverse : colors.muted }}>{DAYS[d.getDay()].toUpperCase()}</Body>
              <Body size={17} weight="700" style={{ color: active ? colors.onSurfaceInverse : colors.onSurface }}>{d.getDate()}</Body>
              <View style={[styles.dot, pendDays.has(iso) && { backgroundColor: active ? colors.onSurfaceInverse : colors.brandPrimary }]} />
            </PressableScale>
          );
        })}
      </ScrollView>

      <View style={[styles.padH, styles.rowBetween]}>
        <Display size={20} style={{ textTransform: "capitalize" }}>{fmtLong(day)}</Display>
        {A?.open ? <Body size={12} muted testID="agenda-occupancy">{A.occupancy}% ocupado</Body> : null}
      </View>

      {!wide ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {staff.map((s) => {
            const n = of(s.id).filter((a) => a.status === "pending").length;
            return <Chip key={s.id} testID={`agenda-staff-${s.id}`} icon="user" label={n ? `${s.name} · ${n} por aprobar` : s.name} selected={current === s.id} onPress={() => setStaffId(s.id)} />;
          })}
        </ScrollView>
      ) : null}

      {agenda.isLoading || !A ? <Loading /> : !A.open ? (
        <View style={styles.padH}><Body muted testID="agenda-closed">El centro está cerrado este día.</Body></View>
      ) : (
        <View style={[styles.padH, { gap: spacing.sm }]}>
          <View style={styles.legend}>
            <View style={[styles.key, styles.blockOk]} /><Body size={11} muted>Confirmada</Body>
            <View style={[styles.key, styles.blockPending]} /><Body size={11} muted>Por aprobar</Body>
            <View style={[styles.key, styles.free]} /><Body size={11} muted>Libre</Body>
          </View>
          {wide ? (
            <View style={styles.gridRow}>
              <View style={styles.hoursCol} />
              {shown.map((s) => <View key={s.id} style={styles.colHead}><Body weight="700">{s.name}</Body></View>)}
            </View>
          ) : null}
          <View style={styles.gridRow} testID="agenda-calendar">
            <View style={styles.hoursCol}>
              {hours.map((h) => <View key={h} style={{ height: Math.min(60, close - h) * PX }}><Body size={11} muted>{toHHMM(h)}</Body></View>)}
            </View>
            {shown.map((s) => <StaffColumn key={s.id} appts={of(s.id)} open={open} close={close} onOpen={setSel} />)}
          </View>
          <Body size={12} muted>Toca una cita para aprobarla, completarla o pedir otra opción.</Body>
        </View>
      )}
      {sel ? <AppointmentSheet key={sel.id} a={sel} onClose={() => setSel(null)} onDone={() => { setSel(null); refresh(); }} /> : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  padH: { paddingHorizontal: spacing.xl },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  hList: { paddingHorizontal: spacing.xl, gap: spacing.sm },
  pend: { width: 210, ...glassCard(c), borderColor: c.borderStrong, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  day: { width: 46, height: 60, borderRadius: radius.md, ...glassCard(c), alignItems: "center", justifyContent: "center", gap: 1 },
  daySel: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: c.veil },
  legend: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  key: { width: 14, height: 14, borderRadius: 4, marginLeft: spacing.sm, padding: 0, paddingHorizontal: 0 },
  gridRow: { flexDirection: "row", gap: spacing.sm },
  hoursCol: { width: 40 },
  colHead: { flex: 1, alignItems: "center" },
  col: { flex: 1, backgroundColor: c.glass, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, padding: 4 },
  free: { borderRadius: 8, borderWidth: 1, borderStyle: "dashed", borderColor: c.success, backgroundColor: c.glass, paddingHorizontal: spacing.sm, justifyContent: "center" },
  block: { borderRadius: 8, paddingHorizontal: spacing.sm, paddingVertical: 4, marginBottom: 2, overflow: "hidden", justifyContent: "center" },
  blockOk: { backgroundColor: c.surfaceInverse },
  blockPending: { backgroundColor: c.brandSecondary, borderWidth: 1.5, borderColor: c.brandPrimary },
  blockDone: { backgroundColor: c.surfaceTertiary },
  blockTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4 },
  badge: { backgroundColor: c.brand, borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  scrim: { flex: 1, backgroundColor: c.scrim },
  sheet: { maxHeight: "82%", backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, marginTop: -radius.lg },
  close: { width: 44, height: 44, borderRadius: radius.md, ...glassCard(c), alignItems: "center", justifyContent: "center" },
  info: { ...glassCard(c), borderRadius: radius.md, padding: spacing.md, gap: 2 },
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  option: { ...glassCard(c), borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  optionBest: { borderColor: c.borderStrong, borderWidth: 1.5 },
  best: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", backgroundColor: c.brand, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2 },
  move: { borderLeftWidth: 2, borderLeftColor: c.brandPrimary, paddingLeft: spacing.sm },
}));
