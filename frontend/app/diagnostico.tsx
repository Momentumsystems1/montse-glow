import { useState } from "react";
import { ImageBackground, Pressable, ScrollView, View } from "react-native";
import { SkinTexture } from "@/src/components/skin-texture";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { CONCERNS, GOALS, SENSITIVITY, SKIN_TYPES, SKIN_TONES, labelOf, quizDraft } from "@/src/brand";
import { Body, Button, Display, Eyebrow, IconButton, PressableScale } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { storage } from "@/src/utils/storage";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

const STEPS = [
  { key: "skin_type", eyebrow: "Paso 1 de 5", title: "Empecemos por", accent: "conocer tu piel", hint: "Elige la textura que mejor la representa. Después comprobaremos cómo se comporta." },
  { key: "concerns", eyebrow: "Paso 2 de 5", title: "¿Qué te gustaría", accent: "mejorar?", hint: "Puedes marcar varias características o pasar sin seleccionar ninguna." },
  { key: "tone", eyebrow: "Paso 3 de 5", title: "¿Qué tono", accent: "se parece al tuyo?", hint: "Elige un tono aproximado; es independiente de tu tipo de piel." },
  { key: "goals", eyebrow: "Paso 4 de 5", title: "¿Qué te gustaría", accent: "conseguir para tu piel?", hint: "Elige uno o varios objetivos que te importen." },
  { key: "sensitivity", eyebrow: "Paso 5 de 5", title: "¿Tu piel reacciona", accent: "con facilidad?", hint: "La sensibilidad puede aparecer con cualquier tipo de piel." },
] as const;
const PRIMARY_SKIN_TYPES = SKIN_TYPES.filter((item) => item.id !== "sensible");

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
  const [tone, setTone] = useState<string | undefined>();
  const [behavior, setBehavior] = useState<string | null>(null);
  const done = step === STEPS.length;
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const canNext = [!!skin, true, !!tone, true, !!sens][step] ?? true;
  const skipToRegister = () => { quizDraft.value = null; router.push("/register"); };
  const goLaser = () => { quizDraft.value = null; router.push("/register?next=laser"); };

  const finish = async () => {
    const answers = { skin_type: skin, concerns, goals, sensitivity: sens, tone };
    await storage.setItem("montse_skin_tone_v1", tone || null);
    if (!user) {
      quizDraft.value = answers;
      router.push("/register?next=diagnostico");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/me", { method: "PUT", body: {skin_type: skin, concerns, goals, sensitivity: sens} });
      await refresh();
      qc.invalidateQueries();
      toast("Perfil orientativo guardado. El siguiente paso es solicitar tu valoración en el centro.");
      router.replace("/reservar?intent=diagnostico");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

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
      {!half ? <Feather name={selected ? "check-circle" : "circle"} size={20} color={selected ? colors.brand : colors.border} /> : null}
    </PressableScale>
  );

  return (
    <View style={styles.root} testID="skin-quiz-screen">
      <ImageBackground pointerEvents="none" source={require("../assets/montse-v1/background-champagne.jpg")} style={{position:"absolute",top:0,bottom:0,left:0,right:0}} imageStyle={{opacity:.24}}/>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name={step === 0 ? "x" : "arrow-left"} testID="quiz-back-button" onPress={() => (step === 0 ? (process.env.EXPO_PUBLIC_UI_PREVIEW === "true" ? router.replace("/onboarding") : (router.canGoBack() ? router.back() : router.replace("/"))) : setStep(step - 1))} />
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${(Math.min(step + 1, STEPS.length) / STEPS.length) * 100}%` }]} />
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingTop: spacing.xxl + 20, paddingBottom: spacing.xxl, maxWidth: 850, width:"100%", alignSelf:"center" }} showsVerticalScrollIndicator={false}>
        {!done ? (
          <Animated.View key={step} entering={FadeInRight.duration(350)} style={{ gap: spacing.lg }}>
            <View style={{ gap: spacing.xs }}>
              <Eyebrow>{STEPS[step].eyebrow} · Conoce tu piel</Eyebrow>
              <Display size={30}>{STEPS[step].title}</Display>
              <Display size={30} italic style={{ color: colors.brand, marginTop: -4 }}>{STEPS[step].accent}</Display>
              <Body muted>{STEPS[step].hint}</Body>
            </View>
            {step === 0 && <View style={{gap:spacing.lg}}>
              <View style={styles.photoGrid}>
                {PRIMARY_SKIN_TYPES.map((o) => (
                  <PressableScale key={o.id} testID={`quiz-skin-photo-${o.id}`} onPress={() => setSkin(o.id)} style={[styles.photoCard, skin === o.id && styles.photoSelected]}>
                    <SkinTexture kind={o.id as "normal" | "seca" | "grasa" | "mixta"} />
                    <View style={styles.photoText}><Body size={16} weight="600">{o.label}</Body><Feather name={skin === o.id ? "check-circle" : "circle"} size={20} color={skin === o.id ? colors.brand : colors.borderStrong} /></View>
                    <Body muted size={12} style={styles.photoDesc}>{o.desc}</Body>
                  </PressableScale>
                ))}
              </View>
              <View style={styles.guide}>
                <Feather name="info" size={17} color={colors.brand} />
                <Body size={12} style={{flex:1}}>Estas son ilustraciones de textura, no fotografías diagnósticas. La piel real puede presentar varias características a la vez.</Body>
              </View>
              <View style={{gap:spacing.md}}>
                <Body weight="600" size={15}>¿Cómo notas tu piel 30 minutos después de lavarla, sin aplicar productos?</Body>
                {[
                  {id:"seca",label:"Tirante o áspera"},
                  {id:"grasa",label:"Brillante en casi todo el rostro"},
                  {id:"mixta",label:"Brillos en frente y nariz, mejillas normales o secas"},
                  {id:"normal",label:"Cómoda, sin tirantez ni exceso de brillos"},
                ].map(item=>(
                  <PressableScale key={item.id} testID={`quiz-behavior-${item.id}`} onPress={()=>{setBehavior(item.id);setSkin(item.id);}} style={[styles.behaviorCard,behavior===item.id && styles.behaviorActive]}>
                    <Feather name={behavior===item.id?"check-circle":"circle"} size={19} color={behavior===item.id?colors.brand:colors.muted}/>
                    <Body size={13} style={{flex:1}}>{item.label}</Body>
                  </PressableScale>
                ))}
              </View>
            </View>}
            {step === 1 && <View style={styles.grid}>{CONCERNS.map((o) => <Option key={o.id} {...o} half selected={concerns.includes(o.id)} onPress={() => toggle(concerns, setConcerns, o.id)} />)}</View>}
            {step === 2 && <View style={styles.toneGrid}>
              {SKIN_TONES.map((o) => (
                <PressableScale key={o.id} testID={`quiz-tone-${o.id}`} onPress={() => setTone(o.id)} style={[styles.toneCard, tone === o.id && styles.optionOn]}>
                  <View style={[styles.toneSwatch, {backgroundColor:o.color}]} />
                  <Body size={13} weight="600">{o.label}</Body>
                  <Feather name={tone === o.id ? "check-circle" : "circle"} size={18} color={tone === o.id ? colors.brand : colors.borderStrong} />
                </PressableScale>
              ))}
              <Body muted size={12}>El tono visual no sustituye la evaluación del fototipo y la reacción al sol, especialmente antes del láser.</Body>
            </View>}
            {step === 3 && (
              <View style={styles.goalGrid}>
                {GOALS.map((o) => {
                  const selected = goals.includes(o.id);
                  return (
                    <PressableScale
                      key={o.id}
                      testID={`quiz-goal-${o.id}`}
                      onPress={() => toggle(goals, setGoals, o.id)}
                      style={[styles.goalCard, selected && styles.goalCardSelected]}
                    >
                      <View style={styles.goalTop}>
                        <View style={[styles.goalIcon, selected && styles.goalIconSelected]}>
                          <Feather name={o.icon} size={25} color={selected ? colors.onBrandPrimary : colors.brand} />
                        </View>
                        <Feather name={selected ? "check-circle" : "circle"} size={20} color={selected ? colors.brand : colors.borderStrong} />
                      </View>
                      <Body size={15} weight="600">{o.label}</Body>
                      <Body size={12} muted>{o.desc}</Body>
                    </PressableScale>
                  );
                })}
                <Body size={12} muted style={{width:"100%"}}>Selecciona lo que buscas. Puedes elegir varias opciones y cambiarlo más adelante.</Body>
              </View>
            )}
            {step === 4 && <View style={styles.col}>{SENSITIVITY.map((o) => <Option key={o.id} {...o} selected={sens === o.id} onPress={() => setSens(o.id)} />)}</View>}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.duration(500)} style={{ gap: spacing.lg }} testID="quiz-result">
            <View style={{ gap: spacing.xs }}>
              <Eyebrow>Tu perfil de piel</Eyebrow>
              <Display size={34}>Posible piel {labelOf(SKIN_TYPES, skin).toLowerCase()}</Display>
              <Display size={24} italic style={{ color: colors.brand }}>con un plan pensado para ti</Display>
            </View>
            <View style={styles.notice} testID="quiz-disclaimer">
              <Feather name="alert-circle" size={18} color={colors.onBrandTertiary} />
              <Body size={13} style={{ flex: 1, color: colors.onBrandTertiary }}>Es una pre-evaluación orientativa a partir de tus respuestas. No sustituye la valoración presencial de Montse.</Body>
            </View>
            <View style={styles.resultCard}>
              <Body size={12} weight="600" style={styles.caps}>QUEREMOS MEJORAR</Body>
              <View style={styles.tags}>{concerns.map((c) => <View key={c} style={styles.tag}><Body size={13} weight="500">{labelOf(CONCERNS, c)}</Body></View>)}</View>
              <Body size={12} weight="600" style={[styles.caps, { marginTop: spacing.sm }]}>TONO APROXIMADO</Body>
              <Body size={13}>{labelOf(SKIN_TONES, tone)}</Body>
              <Body size={12} weight="600" style={[styles.caps, { marginTop: spacing.sm }]}>TUS OBJETIVOS</Body>
              <View style={styles.tags}>{goals.map((g) => <View key={g} style={styles.tag}><Body size={13} weight="500">{labelOf(GOALS, g)}</Body></View>)}</View>
            </View>
            {[
              ["sunrise", "Rutina de mañana y noche", "Pasos adaptados a tu piel con la línea Montse Jiménez."],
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
          <Button testID="quiz-finish-button" title={user ? "Solicitar cita de valoración" : "Crear cuenta y solicitar cita"} onPress={finish} loading={busy} />
        ) : (
          <Button testID="quiz-next-button" title={step === STEPS.length - 1 ? "Ver mi perfil" : "Siguiente"} disabled={!canNext} onPress={() => setStep(step + 1)} />
        )}
        {!user ? (
          <View style={styles.quickActions}>
            <Pressable testID="quiz-laser-button" accessibilityRole="button" onPress={goLaser} style={styles.quickLaser}>
              <Feather name="zap" size={17} color={colors.brand} />
              <Body size={14} weight="600">Depilación láser</Body>
              <Feather name="arrow-right" size={16} color={colors.brand} />
            </Pressable>
            <Pressable testID="quiz-skip-register-button" accessibilityRole="button" onPress={skipToRegister} style={styles.quickSkip}>
              <Body size={13} muted>Saltar y darme de alta</Body>
            </Pressable>
          </View>
        ) : null}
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
  photoGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.md },
  photoCard: { width: "48%", maxWidth: 360, borderWidth: 1.5, borderColor: "#EADCD1", borderRadius: radius.lg, overflow: "hidden", backgroundColor: c.surfaceSecondary },
  photoSelected: { borderColor: c.brand, borderWidth: 2, backgroundColor: c.brandTertiary },
  photoDesc: { paddingHorizontal: 10, paddingBottom: 13, minHeight: 49 },
  guide: {flexDirection:"row",alignItems:"flex-start",gap:spacing.sm,padding:spacing.md,backgroundColor:c.brandTertiary,borderRadius:radius.lg},
  behaviorCard: {flexDirection:"row",alignItems:"center",gap:spacing.md,minHeight:52,borderWidth:1,borderColor:c.border,borderRadius:radius.lg,backgroundColor:c.surfaceSecondary,padding:spacing.md},
  behaviorActive:{borderColor:c.brand,backgroundColor:c.brandTertiary},
  photoText: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 10, paddingVertical: 8 },
  goalGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.md },
  goalCard: { width: "48%", minHeight: 174, borderRadius: radius.lg, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surfaceSecondary, padding: spacing.md, gap: spacing.sm },
  goalCardSelected: { borderColor: c.brand, backgroundColor: c.brandTertiary },
  goalTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 5 },
  goalIcon: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: c.surface },
  goalIconSelected: { backgroundColor: c.brandPrimary },
  toneGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.md },
  toneCard: { width: "48%", alignItems: "center", padding: spacing.md, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1.5, borderColor: c.border, gap: spacing.sm },
  toneSwatch: { width: "100%", aspectRatio: 1, borderRadius: radius.md, borderWidth: 1, borderColor: "rgba(80,40,30,0.12)" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 68, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1.5, borderColor: c.surfaceSecondary },
  half: { width: "47.5%", flexDirection: "column", alignItems: "flex-start", minHeight: 104 },
  optionOn: { borderColor: c.borderStrong, backgroundColor: c.brandTertiary },
  optIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  notice: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: c.borderStrong },
  resultCard: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.sm },
  caps: { letterSpacing: 1.4, color: c.muted },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tag: { backgroundColor: c.surface, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6, borderWidth: 1, borderColor: c.border },
  benefit: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: c.divider, backgroundColor: c.surface },
  quickActions: { gap: spacing.sm, paddingTop: spacing.md },
  quickLaser: { borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.lg, minHeight: 48, paddingHorizontal: spacing.lg, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, backgroundColor: c.brandTertiary },
  quickSkip: { alignItems: "center", minHeight: 40, justifyContent: "center" },
}));
