import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Appointment, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Display, Eyebrow, Loading, PressableScale, StatusPill, eur, fmtDate, isoLocal, DAYS } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function AgendaPanel({ onChange }: { onChange: () => void }) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }).filter((d) => d.getDay() !== 0), []);
  const [day, setDay] = useState(isoLocal(days[0]));
  const pending = useApi<Appointment[]>("/admin/appointments/pending");
  const agenda = useApi<any>(`/admin/agenda?date=${day}`);

  const refresh = () => {
    pending.refetch();
    agenda.refetch();
    onChange();
  };

  const act = async (id: string, action: string) => {
    try {
      await api(`/admin/appointments/${id}/${action}`, { body: {} });
      toast({ approve: "Cita confirmada", reject: "Cita rechazada", complete: "Cita completada · puntos sumados", noshow: "Marcada como no asistida" }[action] || "Hecho");
      refresh();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  const approveAll = async () => {
    const r = await api("/admin/appointments/approve-all", { method: "POST" });
    toast(`${r.approved} citas confirmadas`);
    refresh();
  };

  const A = agenda.data;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }} refreshControl={<RefreshControl refreshing={agenda.isRefetching} onRefresh={refresh} tintColor={colors.brand} />}>
      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <Eyebrow>Solicitudes por aprobar</Eyebrow>
          {(pending.data || []).length > 1 ? <Button testID="approve-all-button" title="Aprobar todas" variant="ghost" onPress={approveAll} style={{ minHeight: 36, paddingHorizontal: 0 }} /> : null}
        </View>
        {pending.isLoading ? <Loading /> : (pending.data || []).length === 0 ? (
          <Body muted testID="no-pending-appointments">Sin solicitudes pendientes. La agenda está al día.</Body>
        ) : (
          (pending.data || []).map((a) => (
            <View key={a.id} style={styles.card} testID={`pending-appointment-${a.id}`}>
              <View style={styles.rowBetween}>
                <Body weight="600">{a.client_name}</Body>
                {a.optimal ? (
                  <View style={styles.tag}><Feather name="zap" size={11} color={colors.onBrandTertiary} /><Body size={11} weight="600" style={{ color: colors.onBrandTertiary }}>Hueco óptimo</Body></View>
                ) : null}
              </View>
              <Body>{a.service_name} · {eur(a.price)}</Body>
              <Body size={13} muted>{fmtDate(a.date)} · {a.start}–{a.end} · {a.staff_name}</Body>
              {a.notes ? <Body size={13} style={{ color: colors.brand }}>Nota: {a.notes}</Body> : null}
              <View style={styles.actions}>
                <Button testID={`approve-appointment-${a.id}`} title="Aprobar" icon="check" onPress={() => act(a.id, "approve")} style={{ flex: 1, minHeight: 44 }} />
                <Button testID={`reject-appointment-${a.id}`} title="Rechazar" variant="secondary" onPress={() => act(a.id, "reject")} style={{ flex: 1, minHeight: 44 }} />
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Eyebrow>Agenda del día</Eyebrow>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {days.map((d) => {
          const iso = isoLocal(d);
          const active = iso === day;
          return (
            <PressableScale key={iso} testID={`admin-day-${iso}`} onPress={() => setDay(iso)} style={[styles.day, active && styles.daySel]}>
              <Body size={11} style={{ color: active ? colors.brandTertiary : colors.muted }}>{DAYS[d.getDay()].toUpperCase()}</Body>
              <Display size={20} style={{ color: active ? colors.onSurfaceInverse : colors.onSurface }}>{d.getDate()}</Display>
            </PressableScale>
          );
        })}
      </ScrollView>

      {agenda.isLoading || !A ? <Loading /> : (
        <View style={styles.section}>
          <View style={styles.occ} testID="agenda-occupancy">
            <View style={{ flex: 1 }}>
              <Body size={12} muted>Ocupación · {fmtDate(day)}</Body>
              <Display size={34}>{A.occupancy}%</Display>
            </View>
            <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.min(A.occupancy, 100)}%` }]} /></View>
          </View>
          {A.staff.map((st: any) => {
            const list = A.appointments.filter((a: any) => a.staff_id === st.id);
            const gaps = A.gaps.filter((g: any) => g.staff_id === st.id);
            return (
              <View key={st.id} style={{ gap: spacing.sm }}>
                <Body weight="700">{st.name}</Body>
                {list.map((a: any) => (
                  <View key={a.id} style={styles.slot} testID={`agenda-appointment-${a.id}`}>
                    <Body weight="600" style={{ width: 52 }}>{a.start}</Body>
                    <View style={{ flex: 1 }}>
                      <Body>{a.service_name}</Body>
                      <Body size={12} muted>{a.client_name} · hasta {a.end}</Body>
                    </View>
                    {a.status === "confirmed" ? (
                      <View style={{ flexDirection: "row", gap: spacing.xs }}>
                        <PressableScale testID={`complete-appointment-${a.id}`} onPress={() => act(a.id, "complete")} style={styles.mini}><Feather name="check" size={16} color={colors.success} /></PressableScale>
                        <PressableScale testID={`noshow-appointment-${a.id}`} onPress={() => act(a.id, "noshow")} style={styles.mini}><Feather name="user-x" size={16} color={colors.error} /></PressableScale>
                      </View>
                    ) : <StatusPill status={a.status} />}
                  </View>
                ))}
                {gaps.map((g: any, i: number) => (
                  <View key={i} style={styles.gap}>
                    <Feather name="sun" size={14} color={colors.brand} />
                    <Body size={13} style={{ flex: 1, color: colors.onBrandTertiary }}>Hueco libre {g.start}–{g.end} ({g.minutes} min)</Body>
                  </View>
                ))}
                {!A.open ? <Body muted>Cerrado</Body> : null}
              </View>
            );
          })}
          {A.gaps.length > 0 ? <Body size={12} muted>Consejo: lanza una promoción desde la pestaña Promos para llenar los huecos libres.</Body> : null}
        </View>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  section: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, gap: spacing.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  card: { backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.brandTertiary, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  hList: { paddingHorizontal: spacing.xl, gap: spacing.sm, paddingTop: spacing.md },
  day: { width: 52, height: 62, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  daySel: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse },
  occ: { flexDirection: "row", alignItems: "center", gap: spacing.lg, backgroundColor: c.surfaceTertiary, borderRadius: radius.lg, padding: spacing.lg },
  bar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: c.surfaceSecondary, overflow: "hidden" },
  barFill: { height: 8, backgroundColor: c.brandPrimary },
  slot: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, padding: spacing.md },
  mini: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  gap: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: c.brandTertiary, borderRadius: radius.md, padding: spacing.md },
}));
