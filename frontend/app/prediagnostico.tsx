import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { SkinReport } from "@/src/skin";
import { CONCERNS, SKIN_TYPES, labelOf } from "@/src/brand";
import { TechnicalBackground } from "@/src/components/technical-background";
import { Body, Button, Eyebrow, IconButton, Loading, Notice } from "@/src/components/ui";
import { OnaMascot } from "@/src/components/ona";
import { AnalysisProgress, PreliminaryReport } from "@/src/components/skin/preliminary-report";
import { glassCard, makeStyles, radius, spacing } from "@/src/theme";

export default function PreDiagnostico() {
  const { user, loading, refresh } = useAuth(); const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles();
  const q = useApi<SkinReport | null>(user ? "/skin-analysis/latest" : null); const a = q.data;
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const status = a?.status; const refetch = q.refetch;
  useEffect(() => { if (status !== "generating" && status !== "pending_review") return; const t = setInterval(() => { void refetch(); }, status === "generating" ? 3500 : 15000); return () => clearInterval(t); }, [status, refetch]);
  useEffect(() => { if (status === "validated" || status === "pending_review") void refresh(); }, [status, refresh]);
  if (loading) return <Loading />;
  if (!user) return <Redirect href="/login" />;
  const retry = async () => { setBusy(true); setError(""); try { await api(`/skin-analysis/${a?.id}/retry`, { method: "POST" }); await refetch(); } catch (e: any) { setError(e.message); } finally { setBusy(false); } };
  return <View style={s.root} testID="prediagnosis-screen"><TechnicalBackground />
    <View style={[s.header, { paddingTop: insets.top + 8 }]}><IconButton testID="prediagnosis-back" name="arrow-left" onPress={() => router.back()} /><Eyebrow>TU EXPEDIENTE DE PIEL</Eyebrow><IconButton testID="prediagnosis-privacy" name="shield" onPress={() => router.push("/privacidad")} /></View>
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 28 }]}>
      {q.isLoading ? <Loading /> : !a ? <><Body testID="skin-empty-title" style={s.title}>{"El primer paso es\nconocerte mejor."}</Body><Body muted>Prepara tu foto y cuéntanos cómo sientes tu piel. Montse hará la valoración.</Body><Button testID="prediagnosis-start" title="Preparar mi expediente" icon="camera" onPress={() => router.push("/analisis")} /></> : <>
        {status !== "validated" ? <View style={s.hero} testID="skin-pending-state"><OnaMascot size={84} mood={status === "generating" ? "think" : "calm"} testID="skin-report-ona" /><Eyebrow>{status === "generating" ? "ONA ESTÁ TRABAJANDO" : status === "generation_failed" ? "NECESITAMOS REINTENTAR" : a.preliminary ? "TU INFORME PRELIMINAR" : "AHORA, EL CRITERIO HUMANO"}</Eyebrow><Body testID="skin-report-status-title" style={s.title}>{status === "generating" ? "Preparando tu\nexpediente privado." : status === "generation_failed" ? "No hemos podido\ncompletar el informe." : a.preliminary ? "Esto es lo que\nha visto Ona." : "Tu expediente está\nen manos de Montse."}</Body>
          {status === "generating" ? <AnalysisProgress captureId={a.capture_id} /> : status === "pending_review" && a.preliminary ? null : <Body testID="skin-report-status-description" size={14} muted>{status === "generation_failed" ? "No se han inventado resultados. Puedes volver a intentarlo con tu captura guardada." : "Montse revisará la foto, las observaciones y lo que nos has contado antes de enviarte sus recomendaciones."}</Body>}
        </View> : <View style={s.panel} testID="prediagnosis-validated"><Eyebrow>REVISADO PERSONALMENTE</Eyebrow><Body testID="skin-approved-title" style={s.title}>{"La valoración\nde Montse."}</Body><Body testID="skin-approved-by" size={12} muted>{a.final?.validated_by} · {a.final?.validated_at?.slice(0, 10)}</Body><Body testID="skin-approved-type" weight="600">Perfil estético: {a.final?.skin_type === "no_determinado" ? "Por determinar en consulta" : labelOf(SKIN_TYPES, a.final?.skin_type || "")}</Body><Body testID="skin-approved-note" size={16}>{a.final?.note}</Body>{!!a.final?.concerns?.length && <Body testID="skin-approved-priorities" size={13} muted>Prioridades: {a.final.concerns.map(c => labelOf(CONCERNS, c)).join(" · ")}</Body>}</View>}
        {status === "pending_review" && <PreliminaryReport a={a} />}
        {a.quality && !(status === "pending_review" && a.preliminary) && status !== "generating" && <View style={s.quality} testID="skin-report-quality-summary"><Body style={s.percent}>{a.quality.score}%</Body><View style={s.flex}><Body weight="600" size={14}>Calidad visual útil estimada</Body><Body size={12} muted>No es certeza diagnóstica ni porcentaje de salud.</Body></View></View>}
        <Notice testID="prediagnosis-provisional-warning">Resultados preliminares a modo informativo: hasta que Montse los apruebe no constituyen su valoración. Una fotografía y un análisis automático pueden equivocarse. No permiten establecer un diagnóstico fiable. La valoración estética de Montse no sustituye una consulta dermatológica.</Notice>
        {status === "generation_failed" && <Button testID="skin-report-retry" title="Reintentar preparar el informe" loading={busy} onPress={retry} />}
        {status !== "generating" && <Button testID="prediagnosis-repeat" title="Preparar un nuevo expediente" variant="secondary" onPress={() => router.push("/analisis")} />}
        <Body testID="skin-report-retention" size={12} muted>El expediente y la foto se conservan durante 30 días desde el envío. Retira tu consentimiento o exporta tus datos desde Privacidad.</Body>
      </>}
      {q.isError && <Notice testID="skin-report-load-error">No se ha podido consultar tu expediente.</Notice>}{!!error && <Notice testID="skin-report-error">{error}</Notice>}
      <Button testID="skin-report-home" title="Volver a mi espacio" variant="secondary" onPress={() => router.replace("/(tabs)/mi-piel")} />
    </ScrollView>
  </View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1 }, header: { paddingHorizontal: spacing.xl, paddingBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, content: { padding: spacing.xl, gap: 24 }, title: { fontSize: 28, lineHeight: 35, fontWeight: "300", letterSpacing: -0.5 }, hero: { gap: 20, paddingVertical: 16 }, panel: { ...glassCard(c), padding: 20, borderRadius: radius.lg, gap: 16 }, quality: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border }, percent: { color: c.brand, fontSize: 28, fontWeight: "300" }, flex: { flex: 1 } }));