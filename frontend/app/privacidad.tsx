import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { PrivacyPolicy } from "@/src/skin";
import { DEMO_EMAIL, DEMO_ENTITY, DEMO_TERMS, DEMO_PRIVACY, DEMO_PHOTO_NOTICE } from "@/src/demo-legal";
import { exportPrivateJson } from "@/src/utils/export-private";
import { TechnicalBackground } from "@/src/components/technical-background";
import { Body, Button, Chip, Eyebrow, IconButton, Input, Loading, Notice } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing } from "@/src/theme";

const sections: [keyof PrivacyPolicy, string][] = [["purpose", "01 · Para qué usamos tus datos"], ["basis", "02 · Tú decides"], ["processors", "03 · Quién interviene"], ["transfers", "04 · Transferencias internacionales"], ["retention", "05 · Conservación en la app"], ["provider_retention", "06 · Conservación de proveedores"], ["erasure", "07 · Qué ocurre al borrar"], ["limits", "08 · Límites de uso"], ["automation", "09 · Sin decisiones clínicas automáticas"], ["rights", "10 · Tus derechos"]];
const rights = ["acceso", "rectificacion", "supresion", "limitacion", "oposicion", "portabilidad"];
export default function Privacidad() {
  const { user, refresh } = useAuth(); const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const qc = useQueryClient();
  const q = useApi<PrivacyPolicy>("/skin/privacy"); const requests = useApi<any[]>(user ? "/privacy/requests" : null);
  const [kind, setKind] = useState("acceso"); const [message, setMessage] = useState(""); const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(""); const [feedback, setFeedback] = useState("");
  const act = async (action: "export" | "delete" | "request") => {
    setBusy(action); setFeedback("");
    try {
      if (action === "export") await exportPrivateJson(await api("/skin/privacy/export"));
      if (action === "delete") { const result = await api("/skin/privacy/data", { method: "DELETE" }); setConfirm(false); setFeedback(result.message); qc.removeQueries({ queryKey: ["/skin-analysis/latest"] }); await refresh(); }
      if (action === "request") { await api("/privacy/requests", { body: { kind, message } }); setMessage(""); setFeedback("Solicitud recibida. El centro responderá aquí; el plazo ordinario es de un mes."); await requests.refetch(); }
    } catch (e: any) { setFeedback(e.message); } finally { setBusy(""); }
  };
  return <View style={s.root} testID="privacy-screen"><TechnicalBackground /><View style={[s.header, { paddingTop: insets.top + 8 }]}><IconButton testID="privacy-back" name="arrow-left" onPress={() => router.back()} /><Eyebrow>PRIVACIDAD Y CONTROL</Eyebrow><View style={s.spacer} /></View>
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : undefined}><ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 28 }]} keyboardShouldPersistTaps="handled">
      <Body testID="privacy-title" style={s.title}>{"Tu confianza\nempieza aquí."}</Body>
      <Body testID="privacy-scope" size={14} muted>Información del servicio opcional de expediente estético con fotografía. Para ejercer derechos sobre el resto de tu cuenta, utiliza también la solicitud de derechos.</Body>
      {q.isLoading ? <Loading /> : q.data ? <>
        <View style={s.panel}><Eyebrow>RESPONSABLE DEL TRATAMIENTO</Eyebrow><Body testID="privacy-controller">{q.data.legal_name || DEMO_ENTITY}</Body><Body testID="privacy-contact" size={13}>{q.data.contact_email || DEMO_EMAIL}</Body><Body testID="privacy-address" size={13} muted>{q.data.postal_address}</Body>{!!q.data.dpo_contact && <Body testID="privacy-dpo" size={13}>DPD: {q.data.dpo_contact}</Body>}<Body testID="privacy-version" size={11} muted>Versión {q.data.version}</Body><Button testID="privacy-demo-terms" title="Ver condiciones y cláusulas demo" variant="secondary" onPress={() => router.push("/condiciones")} /></View>
        {!q.data.ready && <Notice testID="privacy-not-activated">Puedes hacer tu foto en tu dispositivo tras aceptar. Su envío y análisis permanecen pendientes de que el centro complete su información de privacidad.</Notice>}
        {sections.map(([key, title]) => <View style={s.section} key={key}><Body testID={`privacy-title-${key}`} weight="600" size={15}>{title}</Body><Body testID={`privacy-text-${key}`} size={13} muted>{String(q.data?.[key] || "Pendiente de confirmar por el responsable antes de activar el servicio.")}</Body></View>)}
      </> : <View style={s.panel} testID="privacy-demo-fallback"><Eyebrow>INFORMACIÓN DE PRIVACIDAD · DEMOSTRACIÓN</Eyebrow><Body weight="700" size={16}>Tu foto no se envía al centro en esta versión.</Body><Body size={13}>{DEMO_PHOTO_NOTICE}</Body>{DEMO_PRIVACY.map((section, i) => <View key={section.title} style={s.section}><Body testID={`privacy-draft-title-${i}`} weight="600" size={15}>{section.title}</Body><Body testID={`privacy-draft-text-${i}`} size={13} muted>{section.text}</Body></View>)}<Button testID="privacy-demo-back" title="Volver a la experiencia" variant="secondary" onPress={() => router.back()} /></View>}
      {!!user && !!q.data && <>
        <View style={s.panel} testID="privacy-actions"><Eyebrow>TUS DATOS DE VALORACIÓN</Eyebrow><Button testID="privacy-export" title="Exportar mi expediente en JSON" icon="download" variant="secondary" loading={busy === "export"} disabled={!!busy} onPress={() => act("export")} /><Body size={12} muted>La copia puede incluir borradores sin validar. No son diagnósticos. Guarda el archivo en un lugar seguro y compártelo solo si lo deseas.</Body><Button testID="privacy-withdraw" title="Retirar consentimiento y borrar" icon="trash-2" variant="secondary" disabled={!!busy} onPress={() => setConfirm(true)} /></View>
        <View style={s.panel} testID="privacy-rights-form"><Eyebrow>SOLICITAR UN DERECHO</Eyebrow><View style={s.wrap}>{rights.map(r => <Chip key={r} testID={`privacy-right-${r}`} label={r === "rectificacion" ? "Rectificación" : r === "supresion" ? "Supresión" : r === "limitacion" ? "Limitación" : r === "oposicion" ? "Oposición" : r[0].toUpperCase() + r.slice(1)} selected={kind === r} onPress={() => setKind(r)} />)}</View><Input testID="privacy-right-message" label="Detalles (opcional)" multiline value={message} onChangeText={setMessage} maxLength={1500} placeholder="Indica qué datos o corrección necesitas, sin enviar documentación de identidad." /><Button testID="privacy-right-submit" title="Enviar solicitud al centro" loading={busy === "request"} disabled={!!busy} onPress={() => act("request")} /></View>
        {(requests.data || []).map(r => <View key={r.id} style={s.panel} testID={`privacy-request-${r.id}`}><Body weight="600">{r.kind} · {r.status === "responded" ? "Respondida" : "Recibida"}</Body><Body size={12} muted>{r.created_at?.slice(0, 10)}</Body>{r.reply && <Body testID={`privacy-request-reply-${r.id}`} size={14}>{r.reply}</Body>}</View>)}
      </>}
      {!!feedback && <Notice testID="privacy-feedback">{feedback}</Notice>}
    </ScrollView></KeyboardAvoidingView>
    <Modal visible={confirm} transparent animationType="fade" onRequestClose={() => { if (!busy) setConfirm(false); }}><View style={s.overlay}><View style={s.dialog} testID="privacy-delete-confirm"><Body weight="700" size={20}>¿Retirar tu expediente?</Body><Body size={14}>Se retirará el consentimiento y se eliminarán los datos activos del nuevo expediente fotográfico. No afecta a tus citas ni compras. No se puede deshacer.</Body><Button testID="privacy-delete-confirm-button" title="Sí, retirar y borrar" loading={busy === "delete"} onPress={() => act("delete")} /><Button testID="privacy-delete-cancel" title="Conservar mi expediente" variant="secondary" disabled={!!busy} onPress={() => setConfirm(false)} />{!!feedback && <Body testID="privacy-delete-error" size={12}>{feedback}</Body>}</View></View></Modal>
  </View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1 }, header: { paddingHorizontal: spacing.xl, paddingBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, spacer: { width: 44 }, content: { padding: spacing.xl, gap: 24 }, title: { fontSize: 31, lineHeight: 36, fontWeight: "300" }, panel: { ...glassCard(c), padding: 16, borderRadius: radius.lg, gap: 12 }, section: { gap: 10, borderBottomWidth: 1, borderBottomColor: c.border, paddingBottom: 20 }, wrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 }, overlay: { flex: 1, backgroundColor: c.scrim, justifyContent: "center", padding: 22 }, dialog: { backgroundColor: c.surface, borderRadius: radius.lg, padding: 22, gap: 18 } }));