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
import { DEMO_PHOTO_NOTICE } from "@/src/demo-legal";
import { TechnicalBackground } from "@/src/components/technical-background";
import { Body, Button, Eyebrow, IconButton, Loading, Notice } from "@/src/components/ui";
import { SkinConsent } from "@/src/components/skin/consent";
import { CapturePreview, Processing, QualityCard } from "@/src/components/skin/quality";
import { EMPTY_ANSWERS, Questionnaire } from "@/src/components/skin/questionnaire";
import { makeStyles, spacing } from "@/src/theme";

// El servicio de fotos no debe procesar datos reales mientras la privacidad no esté aprobada.
const verifiedPrivacy = (p?: PrivacyPolicy): p is PrivacyPolicy => Boolean(
  p?.ready && p.contracts_checked && p.risk_reviewed && p.notice_approved &&
  p.legal_name?.trim() && p.contact_email?.trim() &&
  !/TEXTO DEMO|PENDIENTE|\.example\b|\[[^\]]+\]/i.test([p.legal_name, p.contact_email, p.transfers, p.provider_retention].join(" "))
);

export default function Analisis() {
  const router = useRouter(); const { user, loading } = useAuth(); const insets = useSafeAreaInsets(); const s = useStyles();
  const policy = useApi<PrivacyPolicy>("/skin/privacy");
  const [step, setStep] = useState(0);
  const [consentId, setConsentId] = useState(""); const [photo, setPhoto] = useState<Picked | null>(null);
  const [localPreview, setLocalPreview] = useState(false);
  const policyApproved = verifiedPrivacy(policy.data);
  const [captureId, setCaptureId] = useState(""); const [quality, setQuality] = useState<Quality | null>(null);
  const [answers, setAnswers] = useState(EMPTY_ANSWERS); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const picker = usePhotoPicker(async (next) => {
    setError("");
    try {
      if (captureId) await api(`/skin/captures/${captureId}`, { method: "DELETE" });
      setPhoto(next); setQuality(null); setCaptureId("");
    } catch (e: any) { setError(e.message); }
  }, "Usaremos esta captura para comprobar su calidad y preparar un expediente privado para Montse, conforme a tu consentimiento.");
  if (loading) return <Loading />;
  if (!user) return <Redirect href="/login" />;

  const start = async () => {
    if (busy) return;
    setError(""); setBusy(true);
    try {
      // En la demo sin servicio de privacidad, la foto solo se abre y queda en el dispositivo.
      if (!policyApproved) {
        setLocalPreview(true);
        setStep(1); setBusy(false);
        await picker.ask("camera");
        return;
      }
      setLocalPreview(false);
      // El consentimiento real se registra solo con una política válida en servidor.
      if (!consentId) {
        const approval = await api<{ id: string }>("/skin/consents", { body: { version: policy.data.version, explicit_consent: true, adult_and_own_photo: true } });
        setConsentId(approval.id);
      }
      setStep(1); setBusy(false);
      await picker.ask("camera");
    } catch (e: any) { setError(e.message); setBusy(false); }
  };
  const pick = async (kind: "camera" | "library") => {
    setError("");
    try { await picker.ask(kind); } catch (e: any) { setError(e.message); }
  };
  const check = async () => {
    if (!photo || busy) return;
    if (localPreview) { setStep(2); return; }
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
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  const send = async () => {
    if (localPreview) { setStep(3); return; }
    setBusy(true); setError("");
    try {
      await api("/skin-analysis", { body: { capture_id: captureId, consent_id: consentId, answers } });
      setPhoto(null); router.replace("/prediagnostico");
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  return <View style={s.root} testID="skin-analysis-screen">
    <TechnicalBackground />
    <View style={[s.header, { paddingTop: insets.top + 8 }]}><IconButton testID="skin-analysis-back" name="arrow-left" onPress={() => step > 0 ? setStep(step - 1) : router.back()} /><Eyebrow>EL CRITERIO DE MONTSE</Eyebrow><IconButton testID="skin-analysis-privacy" name="shield" onPress={() => router.push("/privacidad")} /></View>
    <View style={s.steps} testID="skin-step-indicator">{["Permiso", "Tu foto", "Tu experiencia"].map((label, i) => <View key={label} style={s.step}><View style={[s.rule, i <= step && s.ruleActive]} /><Body testID={`skin-step-${i}`} size={10} weight={i === step ? "700" : "400"}>{String(i + 1).padStart(2, "0")} {label}</Body></View>)}</View>
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 28 }]}>
        <View style={s.intro}><Eyebrow>{step === 0 ? "UNA MIRADA PERSONAL" : step === 1 ? "LA BASE ES UNA BUENA FOTO" : step === 2 ? "MÁS ALLÁ DE LA IMAGEN" : "PRUEBA FINALIZADA"}</Eyebrow><Body testID="skin-stage-title" style={s.title}>{step === 0 ? "Tu piel merece\nuna mirada experta." : step === 1 ? "Vamos a verte\ncon buena luz." : step === 2 ? "Cuéntanos cómo\nsientes tu piel." : "La decisión,\nsiempre de Montse."}</Body><Body testID="skin-stage-description" size={14} muted>{step === 0 ? "Una foto. Tu experiencia. Y la valoración personal de Montse, nunca un diagnóstico automático." : step === 1 ? "Rostro de frente, luz suave y sin filtros." : step === 2 ? "Montse recibirá tus respuestas separadas de las observaciones de la fotografía cuando el servicio esté activado." : "Has recorrido el ejemplo. No hemos enviado tu foto ni tus respuestas."}</Body></View>
        {step === 0 && <>
          {policyApproved ? <SkinConsent policy={policy.data} /> : <View testID="skin-local-policy" style={s.localPreview}>
            <Body weight="700" size={15}>Vista previa de cámara · sin enviar datos</Body>
            <Body size={13}>El servidor no dispone todavía de una política de privacidad verificada para este servicio. Puedes probar la cámara de tu dispositivo, pero la foto no se enviará ni se analizará.</Body>
            <Body size={12} muted>{DEMO_PHOTO_NOTICE}</Body>
            <Button testID="skin-demo-legal" title="Leer condiciones de la demo" variant="secondary" onPress={() => router.push("/condiciones")} />
          </View>}
          <Button testID="skin-consent-continue" title={policyApproved ? "Acepto y hago mi foto" : "Probar cámara sin enviar foto"} icon="camera" loading={busy} onPress={start} />
        </>}
        {step === 1 && <>
          <CapturePreview uri={photo?.uri} busy={busy} />
          {busy ? <Processing label="Comprobando luz, nitidez y encuadre…" /> : <View style={s.photoButtons}><Button testID="skin-photo-camera" title={photo ? "Repetir foto" : "Hacer foto"} icon="camera" style={s.flex} onPress={() => pick("camera")} /><Button testID="skin-photo-library" title="Elegir foto" icon="image" variant="secondary" style={s.flex} onPress={() => pick("library")} /></View>}
          {!quality && <Body testID="skin-capture-tip" size={12} muted>Siéntate frente a una ventana. Limpia la lente, aparta el pelo y retira las gafas. No aplicamos filtros ni reconocemos tu identidad.</Body>}
          {localPreview && <Notice testID="skin-local-photo-notice">Modo de demostración: la foto solo se muestra en este dispositivo. No se comprueba su calidad con IA, no se guarda en servidores ni se envía al centro.</Notice>}
          {quality && !localPreview && <QualityCard quality={quality} />}
          {localPreview ? <Button testID="skin-check-photo" title="Continuar sin enviar la foto" icon="arrow-right" disabled={!photo} onPress={() => setStep(2)} /> : quality?.sufficient ? <Button testID="skin-quality-continue" title="Continuar con esta foto" icon="arrow-right" onPress={() => setStep(2)} /> : <Button testID="skin-check-photo" title={quality ? "Volver a comprobar" : "Comprobar calidad de la foto"} icon="aperture" disabled={!photo} loading={busy} onPress={check} />}
        </>}
        {step === 2 && <><Questionnaire value={answers} onChange={setAnswers} /><Notice testID="skin-before-send">{localPreview ? "Esta es una vista previa del cuestionario. Tus respuestas y tu fotografía no se enviarán ni generarán un informe." : "La foto no basta para conocer la salud de tu piel. Montse revisará el borrador, podrá pedirte más información y te enviará su valoración estética."}</Notice><Button testID="skin-submit-report" title={localPreview ? "Terminar la demostración" : "Preparar mi expediente para Montse"} icon="arrow-right" loading={busy} disabled={(!localPreview && !captureId) || !answers.after_cleanse || !answers.reactivity || !answers.priorities.length || !answers.routine} onPress={send} /></>}
        {step === 3 && <><Notice testID="skin-local-complete">Has visto cómo sería la preparación de un expediente de piel. Ninguna foto ni respuesta se ha subido a servidores. El análisis y la valoración profesional requieren que el centro active el servicio con una política de privacidad verificada.</Notice><Button testID="skin-local-home" title="Volver a mi espacio" variant="secondary" onPress={() => { setPhoto(null); router.replace("/(tabs)/mi-piel"); }} /></>}
        {error ? <Notice testID="skin-analysis-error">{error}</Notice> : null}
      </ScrollView>
    </KeyboardAvoidingView>
    {picker.sheet}
  </View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1 }, header: { paddingHorizontal: spacing.xl, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 },
  steps: { flexDirection: "row", gap: 10, paddingHorizontal: spacing.xl, paddingBottom: 8 }, step: { flex: 1, gap: 7 }, rule: { height: 2, backgroundColor: c.border }, ruleActive: { backgroundColor: c.brand },
  content: { padding: spacing.xl, gap: 22 }, intro: { gap: 12 }, title: { fontSize: 30, lineHeight: 35, fontWeight: "300", letterSpacing: -0.7 }, photoButtons: { flexDirection: "row", gap: 10 }, flex: { flex: 1 }, localPreview: { backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.border, padding: 18, gap: 12 },
}));