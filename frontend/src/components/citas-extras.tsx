import { Linking, Platform, View } from "react-native";
import * as Calendar from "expo-calendar/legacy";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { API, Appointment, TravelPlan, api, tokenSync } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Display, Eyebrow, PressableScale, fmtDate, fmtLong } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

const ADDRESS = "Carrer de Joaquim Valls, 85, local 2, 08016 Barcelona";

export async function addToCalendar(a: Appointment) {
  if (Platform.OS === "web") return Linking.openURL(`${API}/appointments/${a.id}/ics?token=${encodeURIComponent(tokenSync() || "")}`);
  const [y, m, d] = a.date.split("-").map(Number);
  const at = (hhmm: string) => new Date(y, m - 1, d, Number(hhmm.slice(0, 2)), Number(hhmm.slice(3)));
  await Calendar.createEventInCalendarAsync({ title: `${a.service_name} · Montse Jiménez Estética`, startDate: at(a.start), endDate: at(a.end), location: ADDRESS, notes: `Con ${a.staff_name}` });
}

export const MODE_ICON: Record<string, any> = { car: "truck", moto: "wind", transit: "navigation", bike: "activity", foot: "map-pin" };

export function TravelCard({ a }: { a: Appointment }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const q = useApi<TravelPlan>(`/appointments/${a.id}/travel`);
  const p = q.data;
  const open = () => router.push({ pathname: "/trayecto", params: { id: a.id } });
  if (q.isLoading) return null;
  if (q.isError || !p) {
    return (
      <PressableScale testID="travel-card-error" onPress={() => q.refetch()} style={styles.travel}>
        <Feather name="refresh-cw" size={18} color={colors.brandSecondary} />
        <Body size={13} style={{ flex: 1, color: colors.onSurfaceInverse }}>No pudimos calcular tu trayecto. Toca para reintentar.</Body>
      </PressableScale>
    );
  }
  if (!p.configured) {
    return (
      <PressableScale testID="travel-card-setup" onPress={open} style={styles.travel}>
        <Feather name="navigation" size={18} color={colors.brandSecondary} />
        <View style={{ flex: 1 }}>
          <Body size={14} weight="600" style={{ color: colors.onSurfaceInverse }}>¿Desde dónde vienes?</Body>
          <Body size={12} style={{ color: colors.border }}>Dinos origen y transporte y te avisamos de a qué hora salir.</Body>
        </View>
        <Feather name="chevron-right" size={18} color={colors.onSurfaceInverse} />
      </PressableScale>
    );
  }
  return (
    <PressableScale testID="travel-card" onPress={open} style={styles.travel}>
      <Feather name={MODE_ICON[p.mode]} size={18} color={colors.brandSecondary} />
      <View style={{ flex: 1 }}>
        <Body size={15} weight="700" style={{ color: colors.onSurfaceInverse }} testID="travel-leave-at">Sal a las {p.leave_at}</Body>
        <Body size={12} style={{ color: colors.border }}>{p.mode_label} desde {p.origin_label.toLowerCase()} · {p.approximate ? "aprox. " : ""}{p.duration_min} min</Body>
        {p.incidents.length ? <Body size={12} weight="600" style={{ color: colors.brandSecondary }} testID="travel-incidents">{p.incidents.length === 1 ? "1 incidencia" : `${p.incidents.length} incidencias`} en tu ruta: sal {p.incident_margin_min ? `${p.incident_margin_min} min ` : ""}antes</Body> : null}
      </View>
      <Feather name="chevron-right" size={18} color={colors.onSurfaceInverse} />
    </PressableScale>
  );
}

export function PlanSection() {
  const styles = useStyles();
  const router = useRouter();
  const q = useApi<any[]>("/plan");
  if (!q.data?.length) return null;
  return (
    <View style={{ gap: spacing.md }} testID="plan-section">
      <Eyebrow>Tu plan de tratamiento</Eyebrow>
      {q.data.map((p) => (
        <View key={p.service_id} style={styles.card} testID={`plan-item-${p.service_id}`}>
          <Display size={20}>{p.service_name}</Display>
          <Body size={13} muted>Última sesión el {fmtDate(p.last_date)} · {p.sessions} {p.sessions === 1 ? "sesión" : "sesiones"} · ideal cada {p.repeat_days} días</Body>
          <Body size={13} weight="600">{p.days_left < 0 ? `Te tocaba hace ${-p.days_left} días` : p.days_left === 0 ? "Te toca hoy" : `Próxima sesión recomendada: ${fmtLong(p.ideal_date)}`}</Body>
          <Button testID={`plan-book-${p.service_id}`} title="Reservar siguiente sesión" icon="calendar" variant="secondary" onPress={() => router.push({ pathname: "/reservar", params: { service: p.service_id, date: p.next_date } })} style={styles.small} />
        </View>
      ))}
    </View>
  );
}

export function WaitlistSection() {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const q = useApi<any[]>("/waitlist");
  if (!q.data?.length) return null;
  const leave = async (id: string) => {
    await api(`/waitlist/${id}`, { method: "DELETE" }).catch(() => {});
    q.refetch();
  };
  return (
    <View style={{ gap: spacing.md }} testID="waitlist-section">
      <Eyebrow>Lista de espera</Eyebrow>
      {q.data.map((w) => (
        <View key={w.id} style={[styles.card, w.offer && styles.offer]} testID={`waitlist-item-${w.id}`}>
          <View style={styles.rowBetween}>
            <Body weight="600" style={{ flex: 1 }}>{w.service_name}</Body>
            <PressableScale testID={`waitlist-leave-${w.id}`} onPress={() => leave(w.id)} style={styles.x}><Feather name="x" size={16} color={colors.muted} /></PressableScale>
          </View>
          {w.offer ? (
            <>
              <Body size={13} weight="600" style={{ color: colors.onBrandTertiary }}>Se ha liberado un hueco: {fmtLong(w.offer.date)} a las {w.offer.start}</Body>
              <Button testID={`waitlist-book-${w.id}`} title="Ver y reservar" onPress={() => router.push({ pathname: "/reservar", params: { service: w.service_ids[0], date: w.offer.date } })} style={styles.small} />
            </>
          ) : (
            <Body size={13} muted>Te avisaremos si se libera un hueco antes del {fmtDate(w.date_to)}.</Body>
          )}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  travel: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderWidth: 1, borderColor: c.onSurfaceTertiary, borderRadius: radius.lg, padding: spacing.md, minHeight: 60 },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  offer: { backgroundColor: c.brandTertiary, borderWidth: 1, borderColor: c.borderStrong },
  small: { minHeight: 44, paddingHorizontal: spacing.lg, alignSelf: "flex-start", marginTop: spacing.sm },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  x: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
}));
