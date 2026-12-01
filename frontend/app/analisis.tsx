import { useRef, useState } from "react";
import { ImageBackground, ScrollView, StyleSheet, View } from "react-native";
import { CameraView } from "expo-camera";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { apiUpload } from "@/src/api";
import { CONCERNS } from "@/src/brand";
import { useCameraAccess } from "@/src/camera-access";
import { Picked, usePhotoPicker } from "@/src/photo-picker";
import { Body, Button, Chip, Display, Eyebrow, IconButton, PressableScale } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

// Ajustes fijos de captura para que todas las fotos sean comparables
const CAPTURE = { quality: 0.9, exif: false, skipProcessing: false, shutterSound: false } as const;
const CAMERA_SETTINGS = ["Cámara frontal", "Sin flash", "Sin zoom", "Sin filtros ni modo belleza", "Enfoque automático"];
const TIPS = [["sun", "Luz natural de frente, sin sombras"], ["droplet", "Piel limpia y sin maquillaje"], ["user", "Pelo recogido y sin gafas"], ["smartphone", "Móvil a la altura de los ojos, a un palmo"]] as const;

const QUESTIONS = [
  { id: "tras_limpieza", q: "Una hora después de lavarte la cara, tu piel está…", opts: ["Tirante", "Confortable", "Con brillos en frente y nariz", "Con brillos en todo el rostro"] },
  { id: "poros", q: "Tus poros…", opts: ["Apenas se ven", "Se ven en frente, nariz y barbilla", "Se ven en todo el rostro"] },
  { id: "reactividad", q: "¿Se enrojece o pica con productos nuevos, frío o calor?", opts: ["Casi nunca", "A veces", "Con frecuencia"] },
  { id: "preocupaciones", q: "¿Qué te gustaría mejorar?", multi: true, opts: CONCERNS.map((c) => c.label) },
  { id: "edad", q: "Tu edad", opts: ["Menos de 25", "25-34", "35-44", "45-54", "55 o más"] },
  { id: "sol", q: "Al sol, sin protección…", opts: ["Me quemo enseguida", "Me quemo y luego me bronceo", "Me bronceo con facilidad"] },
  { id: "situacion", q: "¿Alguna de estas situaciones?", multi: true, opts: ["Embarazo o lactancia", "Tratamiento dermatológico (retinoides, isotretinoína...)", "Alergias a cosméticos", "Ninguna"] },
] as const;

export default function Analisis() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{next?: string}>();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const camRef = useRef<CameraView>(null);
  const [step, setStep] = useState<"intro" | "camera" | "quiz">("intro");
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [ans, setAns] = useState<Record<string, string | string[]>>({});
  const [busy, setBusy] = useState(false);
  const cam = useCameraAccess("Usamos la cámara frontal con ajustes fijos para valorar tu piel. La foto solo la veréis tú y el equipo del centro.");
  const picker = usePhotoPicker((p) => { setPhoto(p); setStep("quiz"); });
  const complete = QUESTIONS.every((q) => (Array.isArray(ans[q.id]) ? (ans[q.id] as string[]).length > 0 : !!ans[q.id]));

  const shoot = async () => {
    try {
      const p = await camRef.current?.takePictureAsync(CAPTURE);
      if (!p) return;
      setPhoto({ uri: p.uri, mimeType: "image/jpeg", fileName: "rostro.jpg" });
      setStep("quiz");
    } catch {
      toast("No pudimos hacer la foto. Prueba de nuevo o elige una de tu galería.", "error");
    }
  };

  const pick = (q: (typeof QUESTIONS)[number], o: string) =>
    setAns((a) => {
      if (!("multi" in q)) return { ...a, [q.id]: o };
      const cur = (a[q.id] as string[]) || [];
      if (o === "Ninguna") return { ...a, [q.id]: ["Ninguna"] };
      const next = cur.includes(o) ? cur.filter((x) => x !== o) : [...cur.filter((x) => x !== "Ninguna"), o];
      return { ...a, [q.id]: next };
    });

  const submit = async () => {
    setBusy(true);
    try {
      const files: Record<string, any> = photo ? { photo: { uri: photo.uri, name: photo.fileName || "rostro.jpg", mimeType: photo.mimeType || "image/jpeg" } } : {};
      await apiUpload("/skin-analysis", { answers: JSON.stringify(ans) }, files);
      qc.invalidateQueries({ queryKey: ["/skin-analysis/latest"] });
      router.replace(next ? `/prediagnostico?next=${next}` : "/prediagnostico");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (step === "camera") {
    return (
      <View style={styles.camRoot} testID="skin-camera">
        <CameraView ref={camRef} style={StyleSheet.absoluteFill} facing="front" flash="off" zoom={0} autofocus="on" mirror={false} enableTorch={false} />
        <View style={[styles.camTop, { paddingTop: insets.top + spacing.sm }]}>
          <IconButton name="x" testID="skin-camera-close" onPress={() => setStep("intro")} />
        </View>
        <View style={styles.oval} />
        <View style={[styles.camBottom, { paddingBottom: insets.bottom + spacing.lg }]}>
          <Body weight="600" style={{ color: colors.onSurfaceInverse, textAlign: "center" }}>Encaja tu rostro en el óvalo, mira al frente y relaja la expresión</Body>
          <PressableScale testID="skin-camera-shutter" onPress={shoot} style={styles.shutter}><View style={styles.shutterIn} /></PressableScale>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root} testID="skin-analysis-screen">
      <ImageBackground pointerEvents="none" source={require("../assets/montse-v1/welcome-blue.jpg")} style={{position:"absolute",top:0,bottom:0,left:0,right:0}} imageStyle={{opacity:.18}} />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name={step === "intro" ? "x" : "arrow-left"} testID="skin-analysis-back" onPress={() => (step === "intro" ? router.back() : setStep("intro"))} />
        <Body weight="600" size={15}>Pre-diagnóstico de piel</Body>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xxl }}>
        <View style={styles.warn} testID="skin-analysis-disclaimer">
          <Feather name="alert-circle" size={20} color={colors.onBrandTertiary} />
          <Body size={13} style={{ flex: 1, color: colors.onBrandTertiary }}>Es una <Body size={13} weight="700" style={{ color: colors.onBrandTertiary }}>pre-evaluación automática</Body>. No es un diagnóstico hasta que Montse la revise y la valide.</Body>
        </View>

        {step === "intro" ? (
          <>
            <View>
              <Eyebrow>Paso 1 de 2 · Foto guiada</Eyebrow>
              <Display size={30}>Prepara la foto</Display>
              <Display size={30} italic style={{ color: colors.brand, marginTop: -6 }}>de tu rostro</Display>
            </View>
            <View style={{ gap: spacing.sm }}>
              {TIPS.map(([icon, t]) => (
                <View key={t} style={styles.tip}>
                  <View style={styles.tipIcon}><Feather name={icon} size={18} color={colors.brand} /></View>
                  <Body style={{ flex: 1 }} weight="500">{t}</Body>
                </View>
              ))}
            </View>
            <View style={styles.settings} testID="skin-camera-settings">
              <Body size={11} weight="600" muted style={{ letterSpacing: 1.2 }}>AJUSTES DE CÁMARA QUE APLICAMOS</Body>
              <View style={styles.tags}>{CAMERA_SETTINGS.map((s) => <View key={s} style={styles.tag}><Body size={12}>{s}</Body></View>)}</View>
            </View>
            <Button testID="skin-open-camera" title="Abrir la cámara guiada" icon="camera" onPress={async () => (await cam.ensure()) && setStep("camera")} />
            <Button testID="skin-pick-gallery" title="Elegir una foto de la galería" icon="image" variant="secondary" onPress={() => picker.ask("library")} />
            <Button testID="skin-skip-photo" title="Continuar sin foto (menos preciso)" variant="ghost" onPress={() => { setPhoto(null); setStep("quiz"); }} />
          </>
        ) : (
          <>
            <View>
              <Eyebrow>Paso 2 de 2 · Cuestionario</Eyebrow>
              <Display size={30}>Cuéntanos cómo</Display>
              <Display size={30} italic style={{ color: colors.brand, marginTop: -6 }}>se comporta tu piel</Display>
            </View>
            {photo ? (
              <View style={styles.photoRow}>
                <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" testID="skin-photo-preview" />
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <Body weight="600">Foto lista</Body>
                  <Body size={12} muted>Comprobaremos la luz y el enfoque antes de valorarla.</Body>
                  <PressableScale testID="skin-retake" onPress={() => setStep("intro")}><Body size={13} weight="600" style={{ textDecorationLine: "underline" }}>Repetir foto</Body></PressableScale>
                </View>
              </View>
            ) : null}
            {QUESTIONS.map((q, qi) => (
              <View key={q.id} style={{ gap: spacing.sm }}>
                <Body weight="600" size={15}>{qi + 1}. {q.q}</Body>
                <View style={styles.tags}>
                  {q.opts.map((o, oi) => {
                    const on = Array.isArray(ans[q.id]) ? (ans[q.id] as string[]).includes(o) : ans[q.id] === o;
                    return <Chip key={o} testID={`skin-q-${q.id}-${oi}`} label={o} selected={on} onPress={() => pick(q, o)} />;
                  })}
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
      {step === "quiz" ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <Button testID="skin-submit" title="Enviar para pre-evaluación" onPress={submit} loading={busy} disabled={!complete} />
        </View>
      ) : null}
      {cam.sheet}
      {picker.sheet}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  warn: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: c.borderStrong },
  tip: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md },
  tipIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  settings: { gap: spacing.sm },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tag: { borderWidth: 1, borderColor: c.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 5 },
  photoRow: { flexDirection: "row", alignItems: "center", gap: spacing.lg, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md },
  photo: { width: 72, height: 96, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: c.divider, backgroundColor: c.surface },
  camRoot: { flex: 1, backgroundColor: c.surfaceInverse, alignItems: "center", justifyContent: "center" },
  camTop: { position: "absolute", top: 0, left: spacing.xl },
  oval: { width: 250, height: 340, borderRadius: 170, borderWidth: 3, borderColor: c.brandSecondary, marginBottom: 80 },
  camBottom: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center", gap: spacing.lg, paddingHorizontal: spacing.xl },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: c.onSurfaceInverse, alignItems: "center", justifyContent: "center" },
  shutterIn: { width: 58, height: 58, borderRadius: 29, backgroundColor: c.onSurfaceInverse },
}));
