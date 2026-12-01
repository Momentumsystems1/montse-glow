import { useEffect, useMemo, useState } from "react";
import { ImageBackground, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useQueryClient } from "@tanstack/react-query";
import { Appointment, Service, Slot, Staff, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { todayIso } from "@/src/brand";
import { Availability, MonthCalendar } from "@/src/components/calendar";
import { Avatar, Body, Button, Chip, Display, Eyebrow, Field, IconButton, Loading, PressableScale, eur, fmtDate, fmtLong } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

const CATS = ["Faciales", "Corporales", "Rituales", "Depilación"];
const ASSESSMENT = "Valoración inicial de la piel";
type Sel = Slot & { date: string };

export default function Reservar() {
  const router = useRouter();
  const params = useLocalSearchParams<{ service?: string; reschedule?: string; date?: string; category?: string; intent?: string }>();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const services = useApi<Service[]>("/services");
  const staffQ = useApi<Staff[]>("/staff");
  const mine = useApi<Appointment[]>(params.reschedule ? "/appointments/mine" : null);
  const old = mine.data?.find((a) => a.id === params.reschedule);
  const [cat, setCat] = useState(() => params.category === "Depilación" ? "Depilación" : "Faciales");
  const [picked, setPicked] = useState<Service[]>([]);
  const service = picked[0] ?? null;
  const diagnosticIntent = params.intent === "diagnostico";
  const assessmentSelected = service?.name === ASSESSMENT;
  const ids = picked.map((p) => p.id).join(",");
  const totalMin = picked.reduce((n, p) => n + p.duration, 0);
  const totalEur = picked.reduce((n, p) => n + p.price, 0);
  const names = picked.map((p) => p.name).join(" + ");
  const [waiting, setWaiting] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [staffId, setStaffId] = useState<string | null>(null);
  const now = useMemo(() => new Date(), []);
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const [day, setDay] = useState<string | null>(null);
  const [sel, setSel] = useState<Sel | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<any>(null);

  // Preselección: repetir un tratamiento o cambiar una cita existente
  useEffect(() => {
    if (service || !services.data) return;
    const wanted = params.service || (old as any)?.service_id;
    const s = diagnosticIntent ? services.data.find((x) => x.name === ASSESSMENT) : services.data.find((x) => x.id === wanted);
    if (s) {
      setPicked([s]);
      setStep(2);
      if (params.date) {
        const [y, m] = params.date.split("-").map(Number);
        setYm({ y, m });
        setDay(params.date);
      }
    }
  }, [services.data, params.service, params.date, old, service, diagnosticIntent]);

  const staffQS = staffId ? `&staff_id=${staffId}` : "";
  const monthKey = `${ym.y}-${String(ym.m).padStart(2, "0")}`;
  const suggest = useApi<Slot[]>(service ? `/visit/suggest?service_ids=${ids}${staffQS}${params.date ? `&start_date=${params.date}` : ""}` : null);
  const month = useApi<Availability>(service ? `/visit/month?service_ids=${ids}&month=${monthKey}${staffQS}` : null);
  const slots = useApi<Slot[]>(service && day ? `/visit/slots?service_ids=${ids}&date=${day}${staffQS}` : null);
  const staffForCat = (staffQ.data || []).filter((s) => service && s.categories.includes(service.category));
  const am = (slots.data || []).filter((s) => s.start < "14:00");
  const pm = (slots.data || []).filter((s) => s.start >= "14:00");

  // Selecciona el primer día disponible del mes visible
  useEffect(() => {
    if (!month.data || (day && day.startsWith(monthKey))) return;
    const firstDay = Object.keys(month.data).sort()[0];
    if (firstDay) setDay(firstDay);
  }, [month.data, monthKey, day]);

  const pickSuggested = (s: Slot) => {
    const [y, m] = s.date!.split("-").map(Number);
    setYm({ y, m });
    setDay(s.date!);
    setSel({ ...s, date: s.date! });
  };

  const back = () => {
    if (step === 3) return setStep(2);
    if (step === 2 && !params.reschedule && !params.service && !diagnosticIntent) {
      setSel(null);
      setDay(null);
      return setStep(1);
    }
    if (process.env.EXPO_PUBLIC_UI_PREVIEW === "true") return router.replace("/onboarding");
    router.back();
  };

  const book = async () => {
    if (!service || !sel) return;
    setBusy(true);
    try {
      const a = params.reschedule
        ? await api(`/appointments/${params.reschedule}/reschedule`, { body: { service_id: service.id, date: sel.date, start: sel.start, staff_id: sel.staff_id } })
        : await api("/visit", { body: { service_ids: picked.map((p) => p.id), date: sel.date, start: sel.start, staff_id: staffId, notes: notes || undefined } });
      qc.invalidateQueries({ queryKey: ["/plan"] });
      qc.invalidateQueries({ queryKey: ["/waitlist"] });
      qc.invalidateQueries({ queryKey: ["/appointments/mine"] });
      setDone(a);
    } catch (e: any) {
      toast(e.message, "error");
      slots.refetch();
      suggest.refetch();
      month.refetch();
      setSel(null);
      setStep(2);
    } finally {
      setBusy(false);
    }
  };

  const joinWaitlist = async () => {
    if (!day) return;
    setWaiting(true);
    try {
      await api("/waitlist", { body: { service_ids: picked.map((p) => p.id), date_from: todayIso(), date_to: day, period: "any" } });
      qc.invalidateQueries({ queryKey: ["/waitlist"] });
      toast("Hecho. Te avisaremos si se libera un hueco antes de ese día.");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setWaiting(false);
    }
  };
  const toggleService = (s: Service) => {
    setStaffId(null);
    setSel(null);
    setDay(null);
    setPicked((cur) => (cur.some((x) => x.id === s.id) ? cur.filter((x) => x.id !== s.id) : cur.length >= 3 ? cur : [...cur, s]));
  };

  if (done) {
    return (
      <View style={[styles.root, { justifyContent: "center", paddingTop: insets.top, paddingBottom: insets.bottom + spacing.xl }]} testID="booking-success">
        <Animated.View entering={FadeIn.duration(600)} style={{ alignItems: "center", gap: spacing.md, padding: spacing.xl }}>
          <View style={styles.doneIcon}><Feather name="check" size={32} color={colors.onBrandPrimary} /></View>
          <Display size={34} style={{ textAlign: "center" }}>{params.reschedule ? "Cambio solicitado" : "Solicitud enviada"}</Display>
          <View style={styles.summary}>
            <Body size={16} weight="600">{done.service_name}</Body>
            <Body muted>{fmtLong(done.date)} · {done.start} h</Body>
            <Body muted>con {done.staff_name}</Body>
          </View>
          <Body muted style={{ textAlign: "center" }}>El centro confirmará tu cita en breve. Te avisaremos aquí.</Body>
          {done.optimal ? <Body style={{ color: colors.brand, textAlign: "center" }} weight="600">Hueco recomendado: +{done.bonus_points} puntos al asistir</Body> : null}
          <Button testID="booking-done-button" title="Ver mis citas" onPress={() => { router.back(); router.push("/(tabs)/citas"); }} style={{ alignSelf: "stretch", marginTop: spacing.lg }} />
        </Animated.View>
      </View>
    );
  }

  const SlotGroup = ({ title, icon, list }: { title: string; icon: any; list: Slot[] }) =>
    list.length === 0 ? null : (
      <View style={{ gap: spacing.sm }}>
        <View style={styles.groupHead}>
          <Feather name={icon} size={14} color={colors.muted} />
          <Body size={12} weight="600" muted style={{ letterSpacing: 1 }}>{title.toUpperCase()}</Body>
        </View>
        <View style={styles.grid}>
          {list.map((s) => {
            const active = sel?.date === day && sel?.start === s.start && sel?.staff_id === s.staff_id;
            return (
              <PressableScale key={`${s.start}-${s.staff_id}`} testID={`slot-${s.start}`} onPress={() => setSel({ ...s, date: day! })} style={[styles.slot, s.optimal && styles.slotOpt, active && styles.slotSel]}>
                <Body size={15} weight="600" style={{ color: active ? colors.onSurfaceInverse : colors.onSurface }}>{s.start}</Body>
                {s.optimal ? <Body size={9} weight="700" style={{ color: active ? colors.brandSecondary : colors.onBrandTertiary, letterSpacing: 0.5 }}>+{s.bonus_points} PTS</Body> : null}
              </PressableScale>
            );
          })}
        </View>
      </View>
    );

  const titles = { 1: "Elige tu tratamiento", 2: "Día y hora", 3: "Confirma tu cita" };
  const assessmentPrice = "Precio pendiente de confirmar";

  return (
    <View style={styles.root} testID="booking-screen">
      <ImageBackground pointerEvents="none" source={require("../assets/montse-v1/background-aqua.jpg")} style={{position:"absolute",top:0,bottom:0,left:0,right:0}} imageStyle={{opacity:.25}} />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name={step === 1 ? "x" : "arrow-left"} testID="booking-back-button" onPress={back} />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Body size={15} weight="600" testID="booking-step-title">{params.reschedule ? "Cambiar cita" : diagnosticIntent ? "Valoración de piel · " + (step === 1 ? "Preparando agenda" : titles[step]) : titles[step]}</Body>
        </View>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.steps}>
        {[1, 2, 3].map((n) => <View key={n} style={[styles.stepBar, n <= step && styles.stepOn]} />)}
      </View>

      {step === 1 && (
        <View style={{ flex: 1 }}>
          {!diagnosticIntent ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chipContent}>
            {CATS.map((c) => <Chip key={c} testID={`booking-category-${c}`} label={c} selected={cat === c} onPress={() => setCat(c)} />)}
          </ScrollView> : null}
          {services.isLoading ? <Loading /> : (
            <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: 0, gap: spacing.md, paddingBottom: spacing.xl }}>
              <Body size={13} muted>{diagnosticIntent ? "Preparando una valoración presencial de tu piel. No es una reserva de tratamiento." : "Puedes combinar hasta 3 tratamientos en una misma visita: buscamos un hueco seguido para todos."}</Body>
              {diagnosticIntent && !(services.data || []).some((s) => s.name === ASSESSMENT) ? <Body muted>La valoración todavía no está habilitada en la agenda del centro. Actualiza el servidor para activar este servicio.</Body> : null}
              {(services.data || []).filter((s) => diagnosticIntent ? s.name === ASSESSMENT : (s.category === cat && s.name !== ASSESSMENT)).map((s, i) => (
                <Animated.View key={s.id} entering={FadeInDown.delay(i * 60)}>
                  <PressableScale testID={`booking-service-${s.id}`} onPress={() => toggleService(s)} style={[styles.service, picked.some((x) => x.id === s.id) && styles.serviceOn]}>
                    <Image source={{ uri: s.image }} style={styles.serviceImg} contentFit="cover" transition={300} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Display size={20}>{s.name}</Display>
                      <Body size={13} muted numberOfLines={2}>{s.description}</Body>
                      <View style={styles.meta}>
                        <Feather name="clock" size={12} color={colors.muted} />
                        <Body size={12} muted>{s.duration} min</Body>
                        <Body size={14} weight="600" style={{ marginLeft: "auto" }}>{s.name === ASSESSMENT ? assessmentPrice : eur(s.price)}</Body>
                      </View>
                    </View>
                    <Feather name={picked.some((x) => x.id === s.id) ? "check-circle" : "plus-circle"} size={22} color={picked.some((x) => x.id === s.id) ? colors.brand : colors.border} />
                  </PressableScale>
                </Animated.View>
              ))}
            </ScrollView>
          )}
          {picked.length > 0 ? (
            <View style={[styles.sticky, { paddingBottom: insets.bottom + spacing.md }]}>
              <View style={{ flex: 1 }}>
                <Body size={12} muted testID="booking-picked-count">{picked.length} {picked.length === 1 ? "tratamiento" : "tratamientos"} · {totalMin} min</Body>
                <Body size={15} weight="600">{assessmentSelected ? assessmentPrice : eur(totalEur)}</Body>
              </View>
              <Button testID="booking-services-continue" title="Elegir día y hora" onPress={() => setStep(2)} />
            </View>
          ) : null}
        </View>
      )}

      {step === 2 && service && (
        <>
          <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl, gap: spacing.xl, paddingTop: spacing.lg }} showsVerticalScrollIndicator={false}>
            <View style={[styles.padH, styles.chosen]}>
              <View style={{ flex: 1 }}>
                <Display size={22}>{names}</Display>
                <Body size={13} muted>{totalMin} min · {assessmentSelected ? assessmentPrice : eur(totalEur)}</Body>
              </View>
            </View>

            <View style={{ gap: spacing.sm }}>
              <Eyebrow style={styles.padH}>¿Con quién?</Eyebrow>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
                <PressableScale testID="booking-staff-any" onPress={() => { setStaffId(null); setSel(null); }} style={[styles.staff, !staffId && styles.staffOn]}>
                  <View style={styles.anyIcon}><Feather name="users" size={18} color={colors.onSurface} /></View>
                  <Body size={13} weight="600">Sin preferencia</Body>
                </PressableScale>
                {staffForCat.map((s) => (
                  <PressableScale key={s.id} testID={`booking-staff-${s.id}`} onPress={() => { setStaffId(s.id); setSel(null); }} style={[styles.staff, staffId === s.id && styles.staffOn]}>
                    <Avatar name={s.name} size={44} />
                    <Body size={13} weight="600">{s.name}</Body>
                  </PressableScale>
                ))}
              </ScrollView>
            </View>

            <View style={{ gap: spacing.sm }}>
              <View style={[styles.padH, styles.groupHead]}>
                <Feather name="zap" size={14} color={colors.brand} />
                <Eyebrow>Tus mejores huecos</Eyebrow>
              </View>
              <Body size={13} muted style={styles.padH}>Elegidos por nuestra agenda inteligente. Suman +20 puntos.</Body>
              {suggest.isLoading ? <Loading label="Buscando los mejores momentos..." /> : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
                  {(suggest.data || []).map((s) => {
                    const active = sel?.date === s.date && sel?.start === s.start && sel?.staff_id === s.staff_id;
                    return (
                      <PressableScale key={`${s.date}-${s.start}-${s.staff_id}`} testID={`suggested-slot-${s.date}-${s.start}`} onPress={() => pickSuggested(s)} style={[styles.suggest, active && styles.suggestSel]}>
                        <Body size={12} weight="600" style={{ color: active ? colors.brandSecondary : colors.onBrandTertiary }}>{fmtDate(s.date!).toUpperCase()}</Body>
                        <Display size={30} style={{ color: active ? colors.onSurfaceInverse : colors.onSurface }}>{s.start}</Display>
                        <Body size={12} style={{ color: active ? colors.border : colors.muted }}>con {s.staff_name}</Body>
                      </PressableScale>
                    );
                  })}
                  {(suggest.data || []).length === 0 ? <Body muted>No hay sugerencias en los próximos días.</Body> : null}
                </ScrollView>
              )}
            </View>

            <View style={[styles.padH, { gap: spacing.md }]}>
              <Eyebrow>O elige en el calendario</Eyebrow>
              <MonthCalendar year={ym.y} month={ym.m} minMonth={todayIso().slice(0, 7)} onMonth={(y, m) => setYm({ y, m })} avail={month.data || {}} loading={month.isLoading} selected={day} onSelect={(d) => { setDay(d); if (sel?.date !== d) setSel(null); }} />
            </View>

            {day ? (
              <View style={[styles.padH, { gap: spacing.lg }]} testID="booking-slots">
                <Display size={22}>{fmtLong(day)[0].toUpperCase() + fmtLong(day).slice(1)}</Display>
                {slots.isLoading ? <Loading label="Buscando huecos..." /> : (slots.data || []).length === 0 ? (
                  <Body muted>No quedan huecos este día. Prueba otro o elige una sugerencia.</Body>
                ) : (
                  <>
                    <SlotGroup title="Mañana" icon="sunrise" list={am} />
                    <SlotGroup title="Tarde" icon="sunset" list={pm} />
                    <View style={styles.groupHead}>
                      <View style={styles.legendBox} />
                      <Body size={12} muted>Recomendado: encaja mejor en la agenda y suma puntos</Body>
                    </View>
                  </>
                )}
                {!params.reschedule ? (
                  <PressableScale testID="booking-waitlist-button" onPress={joinWaitlist} disabled={waiting} style={styles.wait}>
                    <Feather name="bell" size={18} color={colors.brand} />
                    <View style={{ flex: 1 }}>
                      <Body weight="600" size={14}>¿Lo quieres antes?</Body>
                      <Body size={12} muted>Apúntate a la lista de espera y te avisamos si se libera un hueco antes de este día.</Body>
                    </View>
                  </PressableScale>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
          <View style={[styles.sticky, { paddingBottom: insets.bottom + spacing.md }]}>
            <View style={{ flex: 1 }}>
              <Body size={12} muted>{sel ? `con ${sel.staff_name}` : "Elige un hueco"}</Body>
              <Body size={15} weight="600" testID="booking-selection">{sel ? `${fmtDate(sel.date)} · ${sel.start}` : "—"}</Body>
            </View>
            <Button testID="booking-continue-button" title="Continuar" onPress={() => setStep(3)} disabled={!sel} />
          </View>
        </>
      )}

      {step === 3 && service && sel && (
        <>
          <KeyboardAwareScrollView bottomOffset={100} contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }} keyboardShouldPersistTaps="handled">
            <View style={styles.confirm} testID="booking-summary">
              <Eyebrow style={{ color: colors.brandSecondary }}>{params.reschedule ? "Nueva fecha" : "Tu cita"}</Eyebrow>
              <Display size={30} style={{ color: colors.onSurfaceInverse }}>{names}</Display>
              {(sel.parts || []).length > 1 ? sel.parts!.map((pt) => (
                <Body key={pt.service_id} size={13} style={{ color: colors.border }}>{pt.start} · {pt.service_name} con {pt.staff_name}</Body>
              )) : null}
              <View style={styles.confirmLine} />
              {[
                ["calendar", fmtLong(sel.date)[0].toUpperCase() + fmtLong(sel.date).slice(1)],
                ["clock", `${sel.start} – ${sel.end} · ${totalMin} min`],
                ["user", `Con ${sel.staff_name}`],
                ["map-pin", "Montse Jiménez Estética"],
              ].map(([icon, text]) => (
                <View key={icon} style={styles.confirmRow}>
                  <Feather name={icon as any} size={16} color={colors.brandSecondary} />
                  <Body size={15} style={{ color: colors.onSurfaceInverse }}>{text}</Body>
                </View>
              ))}
              <View style={styles.confirmLine} />
              <View style={styles.rowBetween}>
                <Body style={{ color: colors.border }}>Precio de la valoración</Body>
                <Display size={24} style={{ color: colors.onSurfaceInverse }}>{assessmentSelected ? assessmentPrice : eur(totalEur)}</Display>
              </View>
            </View>
            {sel.optimal ? (
              <View style={styles.bonus}>
                <Feather name="zap" size={16} color={colors.onBrandTertiary} />
                <Body size={13} style={{ flex: 1, color: colors.onBrandTertiary }}>Hueco recomendado: ganarás <Body size={13} weight="700" style={{ color: colors.onBrandTertiary }}>+{sel.bonus_points} puntos extra</Body> al asistir.</Body>
              </View>
            ) : null}
            <Field testID="booking-notes-input" label="¿Algo que debamos saber? (opcional)" value={notes} onChangeText={setNotes} placeholder="Alergias, preferencias..." multiline style={{ minHeight: 88, paddingTop: spacing.md, textAlignVertical: "top" }} />
            <Body size={12} muted>{assessmentSelected ? "Esta es una solicitud de valoración estética presencial, pendiente de confirmación por el centro. La duración es orientativa y el precio debe confirmarse antes de la cita; no se realiza ningún pago ahora." : "El centro revisa y confirma cada solicitud. Puedes cambiarla o cancelarla desde «Mis citas»."}</Body>
          </KeyboardAwareScrollView>
          <View style={[styles.sticky, { paddingBottom: insets.bottom + spacing.md }]}>
            <Button testID="confirm-booking-button" title={params.reschedule ? "Solicitar cambio" : assessmentSelected ? "Solicitar valoración" : "Solicitar cita"} onPress={book} loading={busy} style={{ flex: 1 }} />
          </View>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  steps: { flexDirection: "row", gap: 6, paddingHorizontal: spacing.xl },
  stepBar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: c.divider },
  stepOn: { backgroundColor: c.brandPrimary },
  chipRow: { height: 64, flexGrow: 0, flexShrink: 0 },
  chipContent: { gap: spacing.sm, paddingHorizontal: spacing.xl, alignItems: "center", height: 64 },
  service: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1.5, borderColor: c.surfaceSecondary },
  serviceImg: { width: 84, height: 104, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  serviceOn: { borderWidth: 1.5, borderColor: c.borderStrong, backgroundColor: c.brandTertiary },
  wait: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.lg, padding: spacing.lg },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  padH: { paddingHorizontal: spacing.xl },
  chosen: { flexDirection: "row", alignItems: "center" },
  hList: { paddingHorizontal: spacing.xl, gap: spacing.sm, paddingVertical: spacing.xs },
  staff: { alignItems: "center", gap: spacing.sm, width: 104, paddingVertical: spacing.md, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1.5, borderColor: c.surfaceSecondary },
  staffOn: { borderColor: c.onSurface, backgroundColor: c.surface },
  anyIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.border },
  groupHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  suggest: { width: 132, borderRadius: radius.lg, backgroundColor: c.brandTertiary, padding: spacing.lg, gap: 2, borderWidth: 1, borderColor: c.borderStrong },
  suggestSel: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  slot: { width: "23%", height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  slotOpt: { borderColor: c.borderStrong, backgroundColor: c.brandTertiary },
  slotSel: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse },
  legendBox: { width: 14, height: 14, borderRadius: 4, backgroundColor: c.brandTertiary, borderWidth: 1, borderColor: c.borderStrong },
  sticky: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.md, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.divider },
  confirm: { backgroundColor: c.surfaceInverse, borderRadius: 24, padding: spacing.xl, gap: spacing.md },
  confirmLine: { height: 1, backgroundColor: c.onSurfaceTertiary },
  confirmRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bonus: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg },
  summary: { alignItems: "center", gap: 2, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, alignSelf: "stretch" },
  doneIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
}));
