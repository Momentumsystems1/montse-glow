import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandHeader } from "@/src/components/brand-header";
import { Appointment, Service, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { photo, todayIso } from "@/src/brand";
import { Body, Button, Chip, Display, ErrorState, Eyebrow, Loading, PressableScale, StatusPill, eur, fmtDate, fmtLong } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { PlanSection, TravelCard, WaitlistSection, addToCalendar } from "@/src/components/citas-extras";
import { HeroCard, Rise } from "@/src/components/fx";
import { MonthAgenda } from "@/src/components/month-agenda";
import { TAB_SPACE, glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Citas() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [tab, setTab] = useState<"next" | "past">("next");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const q = useApi<Appointment[]>("/appointments/mine");
  const services = useApi<Service[]>("/services");
  const photoOf = (id: string) => (services.data || []).find((s) => s.id === id)?.image;
  const bottomChrome = insets.bottom + TAB_SPACE;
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
      <BrandHeader prefix="appointments" />
      <View style={[styles.header, { paddingTop: spacing.lg }]}>
        <View>
          <Eyebrow>Agenda inteligente</Eyebrow>
          <Display size={28}>Mis citas</Display>
        </View>
        <PressableScale testID="new-appointment-button" onPress={() => router.push("/reservar")} style={styles.add}>
          <Feather name="plus" size={22} color={colors.onBrandPrimary} />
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
          contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: bottomChrome }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={async () => { await q.refetch(); }} tintColor={colors.brand} />}
          showsVerticalScrollIndicator={false}
        >
          {tab === "next" ? <MonthAgenda appts={all} /> : null}
          {tab === "next" && upcoming.length === 0 ? (
            <View style={styles.empty} testID="citas-empty">
              <Image source={{ uri: photo("photo-04-small") }} style={styles.emptyPhoto} contentFit="cover" transition={300} />
              <Display size={26} style={{ textAlign: "center" }}>Aún no tienes citas</Display>
              <Body muted style={{ textAlign: "center" }}>Te proponemos el mejor momento según tu tratamiento y la agenda del centro.</Body>
              <Button testID="citas-empty-book-button" title="Reservar mi cita" onPress={() => router.push("/reservar")} style={{ alignSelf: "stretch", marginTop: spacing.md }} />
            </View>
          ) : null}

          {tab === "next" && upcoming.map((a, i) =>
            i === 0 ? (
              <Rise key={a.id}><HeroCard style={styles.ticket} testID={`appointment-card-${a.id}`}>
                <Image source={{ uri: photoOf(a.service_id) }} style={styles.ticketPhoto} contentFit="cover" transition={300} />
                <View style={styles.rowBetween}>
                  <Body size={12} weight="700" style={{ color: colors.brandSecondary, letterSpacing: 1.2 }}>{daysTo(a.date).toUpperCase()}</Body>
                  <StatusPill status={a.status} />
                </View>
                <Display size={22} style={{ color: colors.onSurfaceInverse }}>{a.service_name}</Display>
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
                {a.status === "pending" ? <Body size={12} style={{ color: colors.inverseMuted }}>El centro confirmará tu cita en breve.</Body> : null}
                {a.admin_message ? <Body size={13} style={{ color: colors.brandSecondary }}>Mensaje del centro: {a.admin_message}</Body> : null}
                <TravelCard a={a} />
                <Button testID={`calendar-appointment-${a.id}`} title="Añadir a mi calendario" icon="calendar" variant="dark" onPress={() => addToCalendar(a).catch(() => toast("No pudimos abrir el calendario", "error"))} style={[styles.small, { borderWidth: 1, borderColor: colors.onSurfaceTertiary }]} />
                <View style={styles.ticketLine} />
                <Actions a={a} dark />
              </HeroCard></Rise>
            ) : (
              <Rise key={a.id} index={i} style={styles.card} testID={`appointment-card-${a.id}`}>
                <View style={styles.rowBetween}>
                  <Body size={13} weight="600">{fmtDate(a.date)} · {a.start}</Body>
                  <StatusPill status={a.status} />
                </View>
                <Display size={22}>{a.service_name}</Display>
                <Body muted size={13}>Con {a.staff_name} · {a.duration} min · {eur(a.price)}</Body>
                {a.admin_message ? <Body size={13} style={{ color: colors.brand }}>Mensaje del centro: {a.admin_message}</Body> : null}
                <Actions a={a} />
              </Rise>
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
          {tab === "past" && past.map((a, i) => (
            <Rise key={a.id} index={i} style={styles.card} testID={`appointment-card-${a.id}`}>
              <View style={styles.rowBetween}>
                <Body size={13} muted>{fmtDate(a.date)} · {a.start}</Body>
                <StatusPill status={a.status} />
              </View>
              <Display size={22}>{a.service_name}</Display>
              <Body muted size={13}>Con {a.staff_name} · {eur(a.price)}</Body>
              <Button testID={`repeat-appointment-${a.id}`} title="Repetir tratamiento" icon="repeat" variant="secondary" onPress={() => router.push({ pathname: "/reservar", params: { service: a.service_id } })} style={[styles.small, { alignSelf: "flex-start", marginTop: spacing.sm }]} />
            </Rise>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: spacing.xl },
  add: { width: 46, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.brandPrimary, boxShadow: `0 3px 6px ${c.shadow}`, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ticket: { padding: spacing.lg, gap: spacing.sm },
  ticketGrid: { flexDirection: "row", gap: spacing.xl },
  ticketPhoto: { height: 84, marginTop: -spacing.lg, marginHorizontal: -spacing.lg, marginBottom: spacing.xs, backgroundColor: c.surfaceTertiary },
  emptyPhoto: { alignSelf: "stretch", height: 110, borderRadius: radius.lg, backgroundColor: c.surfaceTertiary },
  thumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: c.surfaceTertiary },
  ticketLabel: { color: c.inverseMuted, letterSpacing: 1.2, marginBottom: 2 },
  ticketLine: { height: 1, backgroundColor: c.sheen },
  card: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs },
  actions: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xs },
  small: { minHeight: 44, paddingHorizontal: spacing.lg },
  empty: { alignItems: "center", gap: spacing.sm, paddingTop: spacing.xxl, paddingHorizontal: spacing.lg },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
}));
