import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { CONCERNS, GOALS, SENSITIVITY, SKIN_TYPES, labelOf, quizDraft } from "@/src/brand";
import { SKIN_ASSESSMENT_REQUEST_URL } from "@/src/assessment";
import { Body, Button, Display, Eyebrow, IconButton, PressableScale } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const STEPS = [
  { key: "skin_type", eyebrow: "Paso 1 de 4", title: "¿Cómo sientes tu piel", accent: "la mayor parte del día?", hint: "Elige la que más se parezca a ti." },
  { key: "concerns", eyebrow: "Paso 2 de 4", title: "¿Qué te gustaría", accent: "mejorar?", hint: "Puedes elegir varias." },
  { key: "goals", eyebrow: "Paso 3 de 4", title: "¿Qué buscas", accent: "en tu cuidado?", hint: "Puedes elegir varias." },
  { key: "sensitivity", eyebrow: "Paso 4 de 4", title: "¿Tu piel reacciona", accent: "con facilidad?", hint: "Nos ayuda a elegir activos seguros para ti." },
] as const;

export default function Diagnostico() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const { user, refresh } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [skin, setSkin] = useState<string | undefined>(user?.skin_type || undefined);
  const [concerns, setConcerns] = useState<string[]>(user?.concerns || []);
  const [goals, setGoals] = useState<string[]>(user?.goals || []);
  const [sens, setSens] = useState<string | undefined>(user?.sensitivity || undefined);
  const [busy, setBusy] = useState(false);
  const done = step === STEPS.length;
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const canNext = [!!skin, concerns.length > 0, goals.length > 0, !!sens][step] ?? true;

  const finish = async () => {
    const answers = { skin_type: skin, concerns, goals, sensitivity: sens };
    if (!user) {
      quizDraft.value = answers;
      router.push("/register");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/me", { method: "PUT", body: answers });
      await refresh();
      qc.invalidateQueries();
      toast("Pre-evaluación guardada. Montse debe revisar tu piel antes de confirmar el perfil.");
      router.replace({ pathname: "/(tabs)/mi-piel", params: { tab: "rutina" } });
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const requestProfessionalAssessment = () => Linking.openURL(SKIN_ASSESSMENT_REQUEST_URL).catch(() => toast("No pudimos abrir WhatsApp. Puedes solicitar la valoración desde Contacto.", "error"));

  const Option = ({ id, label, desc, icon, selected, onPress, half }: { id: string; label: string; desc?: string; icon?: any; selected: boolean; onPress: () => void; half?: boolean }) => (
    <PressableScale testID={`quiz-option-${id}`} onPress={onPress} style={[styles.option, half && styles.half, selected && styles.optionOn]}>
      {icon ? (
        <View style={[styles.optIcon, selected && { backgroundColor: colors.brandPrimary }]}>
          <Feather name={icon} size={18} color={selected ? colors.onBrandPrimary : colors.brand} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Body size={15} weight="600">{label}</Body>
        {desc ? <Body size={13} muted>{desc}</Body> : null}
      </View>
      {!half ? <Feather name={selected ? "check-circle" : "circle"} size={20} color={selected ? colors.brand : colors.muted} /> : null}
    </PressableScale>
  );

  return (
    <View style={styles.root} testID="skin-quiz-screen">
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name={step === 0 ? "x" : "arrow-left"} testID="quiz-back-button" onPress={() => (step === 0 ? (router.canGoBack() ? router.back() : router.replace("/")) : setStep(step - 1))} />
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${(Math.min(step + 1, STEPS.length) / STEPS.length) * 100}%` }]} />
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing.xxl }} showsVerticalScrollIndicator={false}>
        {!done ? (
          <Animated.View key={step} entering={FadeInRight.duration(350)} style={{ gap: spacing.lg }}>
            <View style={{ gap: spacing.xs }}>
              <Eyebrow>{STEPS[step].eyebrow} · Pre-evaluación de piel</Eyebrow>
              <Display size={30}>{STEPS[step].title}</Display>
              <Display size={30} italic style={{ color: colors.brand, marginTop: -4 }}>{STEPS[step].accent}</Display>
              <Body muted>{STEPS[step].hint}</Body>
            </View>
            {step === 0 && <View style={styles.col}>{SKIN_TYPES.map((o) => <Option key={o.id} {...o} selected={skin === o.id} onPress={() => setSkin(o.id)} />)}</View>}
            {step === 1 && <View style={styles.grid}>{CONCERNS.map((o) => <Option key={o.id} {...o} half selected={concerns.includes(o.id)} onPress={() => toggle(concerns, setConcerns, o.id)} />)}</View>}
            {step === 2 && <View style={styles.col}>{GOALS.map((o) => <Option key={o.id} {...o} selected={goals.includes(o.id)} onPress={() => toggle(goals, setGoals, o.id)} />)}</View>}
            {step === 3 && <View style={styles.col}>{SENSITIVITY.map((o) => <Option key={o.id} {...o} selected={sens === o.id} onPress={() => setSens(o.id)} />)}</View>}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.duration(500)} style={{ gap: spacing.lg }} testID="quiz-result">
            <View style={{ gap: spacing.xs }}>
              <Eyebrow>Resultado orientativo · pendiente de valoración</Eyebrow>
              <Display size={34}>Posible piel {labelOf(SKIN_TYPES, skin).toLowerCase()}</Display>
              <Display size={24} italic style={{ color: colors.brand }}>Montse te ayudará a conocerla mejor</Display>
            </View>
            <View style={styles.notice} testID="quiz-disclaimer">
              <Feather name="alert-circle" size={18} color={colors.onBrandTertiary} />
              <Body size={13} style={{ flex: 1, color: colors.onBrandTertiary }}>Esta pre-evaluación se basa solo en tus respuestas. Montse puede valorar profesionalmente las necesidades estéticas de tu piel; cualquier diagnóstico médico corresponde a personal sanitario.</Body>
            </View>
            <View style={styles.assessmentCard} testID="quiz-assessment-priority">
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <Feather name="calendar" size={21} color={colors.onBrandTertiary} />
                <Eyebrow>Primer paso recomendado</Eyebrow>
              </View>
              <Display size={24}>Valoración profesional con Montse</Display>
              <Body size={14}>Antes de elegir una rutina o tratamiento, solicita una cita presencial. Montse revisará tu piel y podrá confirmar o ajustar el perfil orientativo de la app.</Body>
              <Button testID="quiz-request-assessment" title="Solicitar cita con Montse" icon="calendar" onPress={requestProfessionalAssessment} />
              <Body size={11} muted>La solicitud se envía por WhatsApp. El centro te confirmará la disponibilidad.</Body>
            </View>
            <View style={styles.resultCard}>
              <Body size={12} weight="600" style={styles.caps}>QUEREMOS MEJORAR</Body>
              <View style={styles.tags}>{concerns.map((c) => <View key={c} style={styles.tag}><Body size={13} weight="500">{labelOf(CONCERNS, c)}</Body></View>)}</View>
              <Body size={12} weight="600" style={[styles.caps, { marginTop: spacing.sm }]}>TUS OBJETIVOS</Body>
              <View style={styles.tags}>{goals.map((g) => <View key={g} style={styles.tag}><Body size={13} weight="500">{labelOf(GOALS, g)}</Body></View>)}</View>
            </View>
            {[
              ["sunrise", "Rutina de mañana y noche", "Se personalizará cuando Montse valore tu piel."],
              ["message-circle", "Ona, tu asistente", "Responde al momento y Montse revisa cada recomendación."],
              ["gift", "50 puntos de bienvenida", "Y un regalo cada cumpleaños."],
            ].map(([icon, t, d]) => (
              <View key={t} style={styles.benefit}>
                <View style={styles.optIcon}><Feather name={icon as any} size={18} color={colors.brand} /></View>
                <View style={{ flex: 1 }}>
                  <Body weight="600" size={15}>{t}</Body>
                  <Body muted size={13}>{d}</Body>
                </View>
              </View>
            ))}
          </Animated.View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        {done ? (
          <Button testID="quiz-finish-button" title={user ? "Guardar pre-evaluación" : "Crear mi espacio para guardar el resultado"} onPress={finish} loading={busy} />
        ) : (
          <Button testID="quiz-next-button" title={step === STEPS.length - 1 ? "Ver mi perfil" : "Siguiente"} disabled={!canNext} onPress={() => setStep(step + 1)} />
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.lg, paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  progress: { flex: 1, height: 3, borderRadius: 2, backgroundColor: c.divider, overflow: "hidden" },
  progressFill: { height: 3, backgroundColor: c.brandPrimary },
  col: { gap: spacing.md },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 68, padding: spacing.lg, borderRadius: radius.lg, ...glassCard(c), borderWidth: 1.5, borderColor: c.surfaceSecondary },
  half: { width: "47.5%", flexDirection: "column", alignItems: "flex-start", minHeight: 104 },
  optionOn: { borderColor: c.borderStrong, backgroundColor: c.brandTertiary },
  optIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  notice: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: c.borderStrong },
  assessmentCard: { borderWidth: 1.5, borderColor: c.borderStrong, borderRadius: radius.lg, padding: spacing.lg, backgroundColor: c.brandTertiary, gap: spacing.md },
  resultCard: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.xl, gap: spacing.sm },
  caps: { letterSpacing: 1.4, color: c.muted },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tag: { backgroundColor: c.surface, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6, borderWidth: 1, borderColor: c.border },
  benefit: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: c.divider, backgroundColor: c.surface },
}));
