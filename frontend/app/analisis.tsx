import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, getToken, API } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { Picked, usePhotoPicker } from "@/src/photo-picker";
import { uploadForm } from "@/src/utils/upload";
import { PrivacyPolicy, Quality } from "@/src/skin";
import { TechnicalBackground } from "@/src/components/technical-background";
import { Body, Button, Eyebrow, IconButton, Loading, Notice } from "@/src/components/ui";
import { SkinConsent } from "@/src/components/skin/consent";
import { CapturePreview, Processing, QualityCard } from "@/src/components/skin/quality";
import { EMPTY_ANSWERS, Questionnaire } from "@/src/components/skin/questionnaire";
import { GuidedCamera } from "@/src/components/skin/guided-camera";
import { Poses, scanSession } from "@/src/skin-session";
import { makeStyles, spacing } from "@/src/theme";

export default function Analisis() {
  const router = useRouter(); const { user, loading } = useAuth(); const insets = useSafeAreaInsets(); const s = useStyles();
  const policy = useApi<PrivacyPolicy>("/skin/privacy");
  const [step, setStep] = useState(0);
  const [consentId, setConsentId] = useState(""); const [photo, setPhoto] = useState<Picked | null>(null);
  const [captureId, setCaptureId] = useState(""); const [quality, setQuality] = useState<Quality | null>(null);
  const [answers, setAnswers] = useState(EMPTY_ANSWERS); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [camOpen, setCamOpen] = useState(false); const [poses, setPoses] = useState<Poses>({});
  const picker = usePhotoPicker(async (next) => {
    setError("");
    try {
      if (captureId) await api(`/skin/captures/${captureId}`, { method: "DELETE" });
      setPhoto(next); setQuality(null); setCaptureId(""); setPoses({});
    } catch (e: any) { setError(e.message); }
  }, "Usaremos esta captura para comprobar su calidad y preparar un expediente privado para Montse, conforme a tu consentimiento.");
  if (loading) return <Loading />;
  if (!user) return <Redirect href="/login" />;

  const start = async () => {
    if (!policy.data || busy) return;
    setError(""); setBusy(true);
    try {
      // El consentimiento queda registrado al aceptar, y se abre la cámara al momento.
      if (!consentId) {
        const approval = await api<{ id: string }>("/skin/consents", { body: { version: policy.data.version, explicit_consent: true, adult_and_own_photo: true } });
        setConsentId(approval.id);
      }
      setStep(1); setBusy(false);
      setCamOpen(true);
    } catch (e: any) { setError(e.message); setBusy(false); }
  };
  const pick = async (kind: "camera" | "library") => {
    setError("");
    if (kind === "camera") { setCamOpen(true); return; }
    try { await picker.ask(kind); } catch (e: any) { setError(e.message); }
  };
  const scanned = async (front: string, all: Poses) => {
    setCamOpen(false); setPoses(all);
    if (captureId) await api(`/skin/captures/${captureId}`, { method: "DELETE" }).catch(() => {});
    const next = { uri: front, mimeType: "image/jpeg" };
    setPhoto(next); setQuality(null); setCaptureId("");
    await check(next, all);
  };
  const check = async (current: Picked | null = photo, all: Poses = poses) => {
    const photo = current;
    if (!photo || busy) return;
    setBusy(true); setError("");
    try {
      let approvedConsentId = consentId;
      if (!approvedConsentId) {
        const currentPolicy = await api<PrivacyPolicy>("/skin/privacy");
        if (!currentPolicy.ready) throw new Error("Tu foto permanece en tu dispositivo. Para enviarla y analizarla, el centro debe completar primero su información de privacidad.");
        const approval = await api<{ id: string }>("/skin/consents", { body: { version: currentPolicy.version, explicit_consent: true, adult_and_own_photo: true } });
        approvedConsentId = approval.id;
        setConsentId(approvedConsentId);
      }
      const token = await getToken();
      const response = await uploadForm(`${API}/skin/captures`, { headers: { Authorization: `Bearer ${token}` }, fields: { consent_id: approvedConsentId }, files: { photo: { uri: photo.uri, name: "captura.jpg", mimeType: photo.mimeType } } });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "No se ha podido comprobar la foto.");
      setQuality(result.quality); setCaptureId(result.capture_id || "");
      if (result.capture_id && all.front) scanSession.set(result.capture_id, all);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  const send = async () => {
    setBusy(true); setError("");
    try {
      await api("/skin-analysis", { body: { capture_id: captureId, consent_id: consentId, answers } });
      setPhoto(null); router.replace("/prediagnostico");
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  return <View style={s.root} testID="skin-analysis-screen">
    <TechnicalBackground />
    <View style={[s.header, { paddingTop: insets.top + 8 }]}><IconButton testID="skin-analysis-back" name="arrow-left" onPress={() => step > 1 ? setStep(1) : router.back()} /><Eyebrow>EL CRITERIO DE MONTSE</Eyebrow><IconButton testID="skin-analysis-privacy" name="shield" onPress={() => router.push("/privacidad")} /></View>
    <View style={s.steps} testID="skin-step-indicator">{["Permiso", "Tu foto", "Tu experiencia"].map((label, i) => <View key={label} style={s.step}><View style={[s.rule, i <= step && s.ruleActive]} /><Body testID={`skin-step-${i}`} size={10} weight={i === step ? "700" : "400"}>{String(i + 1).padStart(2, "0")} {label}</Body></View>)}</View>
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 28 }]}>
        <View style={s.intro}><Eyebrow>{step === 0 ? "UNA MIRADA PERSONAL" : step === 1 ? "LA BASE ES UNA BUENA FOTO" : "MÁS ALLÁ DE LA IMAGEN"}</Eyebrow><Body testID="skin-stage-title" style={s.title}>{step === 0 ? "Tu piel merece\nuna mirada experta." : step === 1 ? "Vamos a verte\ncon buena luz." : "Cuéntanos cómo\nsientes tu piel."}</Body><Body testID="skin-stage-description" size={14} muted>{step === 0 ? "Una foto. Tu experiencia. Y la valoración personal de Montse, nunca un diagnóstico automático." : step === 1 ? "Abriremos la cámara: mueve la cabeza despacio cuando te lo indiquemos. Ona analiza la foto de frente." : "Montse recibirá tus respuestas separadas de las observaciones de la fotografía."}</Body></View>
        {step === 0 && <>
          {policy.isLoading ? <Loading /> : policy.data ? <SkinConsent policy={policy.data} /> : <Notice testID="skin-policy-error">No se ha podido cargar la información de privacidad.</Notice>}
          <Button testID="skin-consent-continue" title="Acepto y hago mi foto" icon="camera" disabled={!policy.data} loading={busy} onPress={start} />
        </>}
        {step === 1 && <>
          <CapturePreview uri={photo?.uri} busy={busy} />
          {busy ? <Processing label="Comprobando luz, nitidez y encuadre…" /> : <View style={s.photoButtons}><Button testID="skin-photo-camera" title={photo ? "Repetir escaneo" : "Escanear rostro"} icon="aperture" style={s.flex} onPress={() => pick("camera")} /><Button testID="skin-photo-library" title="Elegir foto" icon="image" variant="secondary" style={s.flex} onPress={() => pick("library")} /></View>}
          {!quality && <Body testID="skin-capture-tip" size={12} muted>Siéntate frente a una ventana. Limpia la lente, aparta el pelo y retira las gafas. No aplicamos filtros ni reconocemos tu identidad.</Body>}
          {quality && <QualityCard quality={quality} />}
          {quality?.sufficient ? <Button testID="skin-quality-continue" title="Continuar con esta foto" icon="arrow-right" onPress={() => setStep(2)} /> : <Button testID="skin-check-photo" title={quality ? "Volver a comprobar" : "Comprobar calidad de la foto"} icon="aperture" disabled={!photo} loading={busy} onPress={() => check()} />}
        </>}
        {step === 2 && <><Questionnaire value={answers} onChange={setAnswers} /><Notice testID="skin-before-send">La foto no basta para conocer la salud de tu piel. Montse revisará el borrador, podrá pedirte más información y te enviará su valoración estética.</Notice><Button testID="skin-submit-report" title="Preparar mi expediente para Montse" icon="send" loading={busy} disabled={!captureId || !answers.after_cleanse || !answers.reactivity || !answers.priorities.length || !answers.routine} onPress={send} /></>}
        {error ? <Notice testID="skin-analysis-error">{error}</Notice> : null}
      </ScrollView>
    </KeyboardAvoidingView>
    {picker.sheet}
    <GuidedCamera visible={camOpen} onClose={() => setCamOpen(false)} onDone={scanned} onLibrary={() => { setCamOpen(false); setPoses({}); void picker.ask("library"); }} />
  </View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1 }, header: { paddingHorizontal: spacing.xl, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 },
  steps: { flexDirection: "row", gap: 12, paddingHorizontal: spacing.xl, paddingBottom: 8 }, step: { flex: 1, gap: 8 }, rule: { height: 2, backgroundColor: c.border }, ruleActive: { backgroundColor: c.brand },
  content: { padding: spacing.xl, gap: 24 }, intro: { gap: 12 }, title: { fontSize: 24, lineHeight: 29, fontWeight: "300", letterSpacing: -0.7 }, photoButtons: { flexDirection: "row", gap: 12 }, flex: { flex: 1 },
}));