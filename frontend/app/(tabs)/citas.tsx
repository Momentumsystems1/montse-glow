import { useState } from "react";
import { ImageBackground, RefreshControl, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Appointment, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { todayIso } from "@/src/brand";
import { Body, Button, Chip, Display, ErrorState, Eyebrow, Loading, PressableScale, StatusPill, eur, fmtDate, fmtLong } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { PlanSection, TravelCard, WaitlistSection, addToCalendar } from "@/src/components/citas-extras";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { usesNativeTabs } from "@/src/navigation";

export default function Citas() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [tab, setTab] = useState<"next" | "past">("next");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const q = useApi<Appointment[]>("/appointments/mine");
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const today = todayIso();
  const all = q.data || [];
  const upcoming = all.filter((a) => ["pending", "confirmed"].includes(a.status) && a.date >= today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const past = all.filter((a) => !upcoming.includes(a));

  const cancel = async (id: string) => {
    try {
      await api(`/appointments/${id}/cancel`, { method: "POST" });
      toast("Cita cancelada. El hueco queda libre para otra clienta.");
      setConfirmId(null);
      q.refetch();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  const daysTo = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    const t = new Date();
    const n = Math.round((new Date(y, m - 1, d).getTime() - new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime()) / 86400000);
    return n === 0 ? "Hoy" : n === 1 ? "Mañana" : `En ${n} días`;
  };

  const Actions = ({ a, dark }: { a: Appointment; dark?: boolean }) =>
    confirmId === a.id ? (
      <View style={styles.actions}>
        <Body size={13} style={{ flex: 1, color: dark ? colors.onSurfaceInverse : colors.onSurface }}>¿Cancelar esta cita?</Body>
        <Button testID={`cancel-no-${a.id}`} title="No" variant={dark ? "gold" : "secondary"} onPress={() => setConfirmId(null)} style={styles.small} />
        <Button testID={`cancel-confirm-${a.id}`} title="Sí, cancelar" variant={dark ? "secondary" : "dark"} onPress={() => cancel(a.id)} style={styles.small} />
      </View>
    ) : (
      <View style={styles.actions}>
        <Button testID={`reschedule-appointment-${a.id}`} title="Cambiar" icon="refresh-cw" variant={dark ? "gold" : "secondary"} onPress={() => router.push({ pathname: "/reservar", params: { reschedule: a.id } })} style={[styles.small, { flex: 1 }]} />
        <Button testID={`cancel-appointment-${a.id}`} title="Cancelar" variant={dark ? "dark" : "ghost"} onPress={() => setConfirmId(a.id)} style={[styles.small, { flex: 1 }, dark && { borderWidth: 1, borderColor: colors.onSurfaceTertiary }]} />
      </View>
    );

  return (
    <View style={styles.root}>
      <ImageBackground pointerEvents="none" source={require("../../assets/montse-v1/background-champagne.jpg")} style={{position:"absolute",top:0,bottom:0,left:0,right:0}} imageStyle={{opacity:.18}} />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View>
          <Eyebrow>Agenda inteligente</Eyebrow>
          <Display size={36}>Mis citas</Display>
        </View>
        <PressableScale testID="new-appointment-button" onPress={() => router.push("/reservar")} style={styles.add}>
          <Feather name="plus" size={22} color={colors.onSurfaceInverse} />
        </PressableScale>
      </View>
      <View style={styles.chips}>
        <Chip testID="citas-tab-next" label={`Próximas · ${upcoming.length}`} selected={tab === "next"} onPress={() => setTab("next")} />
        <Chip testID="citas-tab-past" label="Historial" selected={tab === "past"} onPress={() => setTab("past")} />
      </View>
      {q.isLoading ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} label="Hubo un problema al cargar la agenda." />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: bottomChrome + spacing.xxl }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}
          showsVerticalScrollIndicator={false}
        >
          {tab === "next" && upcoming.length === 0 ? (
            <View style={styles.empty} testID="citas-empty">
              <View style={styles.emptyIcon}><Feather name="calendar" size={26} color={colors.brand} /></View>
              <Display size={26} style={{ textAlign: "center" }}>Aún no tienes citas</Display>
              <Body muted style={{ textAlign: "center" }}>Te proponemos el mejor momento según tu tratamiento y la agenda del centro.</Body>
              <Button testID="citas-empty-book-button" title="Reservar mi cita" onPress={() => router.push("/reservar")} style={{ alignSelf: "stretch", marginTop: spacing.md }} />
            </View>
          ) : null}

          {tab === "next" && upcoming.map((a, i) =>
            i === 0 ? (
              <Animated.View key={a.id} entering={FadeInDown.duration(400)} style={styles.ticket} testID={`appointment-card-${a.id}`}>
                <View style={styles.rowBetween}>
                  <Body size={12} weight="700" style={{ color: colors.brandSecondary, letterSpacing: 1.2 }}>{daysTo(a.date).toUpperCase()}</Body>
                  <StatusPill status={a.status} />
                </View>
                <Display size={32} style={{ color: colors.onSurfaceInverse }}>{a.service_name}</Display>
                <View style={styles.ticketGrid}>
                  <View style={{ flex: 1 }}>
                    <Body size={11} style={styles.ticketLabel}>FECHA</Body>
                    <Body size={15} weight="600" style={{ color: colors.onSurfaceInverse }}>{fmtLong(a.date)}</Body>
                  </View>
                  <View>
                    <Body size={11} style={styles.ticketLabel}>HORA</Body>
                    <Body size={15} weight="600" style={{ color: colors.onSurfaceInverse }}>{a.start}</Body>
                  </View>
                </View>
                <View style={styles.ticketGrid}>
                  <View style={{ flex: 1 }}>
                    <Body size={11} style={styles.ticketLabel}>PROFESIONAL</Body>
                    <Body size={15} weight="600" style={{ color: colors.onSurfaceInverse }}>{a.staff_name}</Body>
                  </View>
                  <View>
                    <Body size={11} style={styles.ticketLabel}>DURACIÓN</Body>
                    <Body size={15} weight="600" style={{ color: colors.onSurfaceInverse }}>{a.duration} min</Body>
                  </View>
                </View>
                {a.optimal ? <Body size={12} weight="600" style={{ color: colors.brandSecondary }}>Hueco recomendado · +{a.bonus_points} pts al asistir</Body> : null}
                {a.status === "pending" ? <Body size={12} style={{ color: colors.border }}>El centro confirmará tu cita en breve.</Body> : null}
                {a.admin_message ? <Body size={13} style={{ color: colors.brandSecondary }}>Mensaje del centro: {a.admin_message}</Body> : null}
                <TravelCard a={a} />
                <Button testID={`calendar-appointment-${a.id}`} title="Añadir a mi calendario" icon="calendar" variant="dark" onPress={() => addToCalendar(a).catch(() => toast("No pudimos abrir el calendario", "error"))} style={[styles.small, { borderWidth: 1, borderColor: colors.onSurfaceTertiary }]} />
                <View style={styles.ticketLine} />
                <Actions a={a} dark />
              </Animated.View>
            ) : (
              <View key={a.id} style={styles.card} testID={`appointment-card-${a.id}`}>
                <View style={styles.rowBetween}>
                  <Body size={13} weight="600">{fmtDate(a.date)} · {a.start}</Body>
                  <StatusPill status={a.status} />
                </View>
                <Display size={22}>{a.service_name}</Display>
                <Body muted size={13}>Con {a.staff_name} · {a.duration} min · {eur(a.price)}</Body>
                {a.admin_message ? <Body size={13} style={{ color: colors.brand }}>Mensaje del centro: {a.admin_message}</Body> : null}
                <Actions a={a} />
              </View>
            ),
          )}

          {tab === "next" ? <WaitlistSection /> : null}
          {tab === "next" ? <PlanSection /> : null}

          {tab === "past" && past.length === 0 ? (
            <View style={styles.empty} testID="citas-empty-past">
              <Display size={24} style={{ textAlign: "center" }}>Sin historial todavía</Display>
              <Body muted style={{ textAlign: "center" }}>Aquí verás tus tratamientos realizados para repetirlos con un toque.</Body>
            </View>
          ) : null}
          {tab === "past" && past.map((a) => (
            <View key={a.id} style={styles.card} testID={`appointment-card-${a.id}`}>
              <View style={styles.rowBetween}>
                <Body size={13} muted>{fmtDate(a.date)} · {a.start}</Body>
                <StatusPill status={a.status} />
              </View>
              <Display size={22}>{a.service_name}</Display>
              <Body muted size={13}>Con {a.staff_name} · {eur(a.price)}</Body>
              <Button testID={`repeat-appointment-${a.id}`} title="Repetir tratamiento" icon="repeat" variant="secondary" onPress={() => router.push({ pathname: "/reservar", params: { service: a.service_id } })} style={[styles.small, { alignSelf: "flex-start", marginTop: spacing.sm }]} />
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: spacing.xl },
  add: { width: 52, height: 52, borderRadius: 26, backgroundColor: c.surfaceInverse, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ticket: { backgroundColor: c.surfaceInverse, borderRadius: 28, padding: spacing.xl, gap: spacing.md },
  ticketGrid: { flexDirection: "row", gap: spacing.xl },
  ticketLabel: { color: c.muted, letterSpacing: 1.2, marginBottom: 2 },
  ticketLine: { height: 1, backgroundColor: c.onSurfaceTertiary },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  actions: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xs },
  small: { minHeight: 44, paddingHorizontal: spacing.lg },
  empty: { alignItems: "center", gap: spacing.sm, paddingTop: spacing.xxl, paddingHorizontal: spacing.lg },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
}));
