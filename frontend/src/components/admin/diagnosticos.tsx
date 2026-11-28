import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { SkinReport, answerLabels, observationLabels } from "@/src/skin";
import { useApi } from "@/src/use-api";
import { CONCERNS, SKIN_TYPES } from "@/src/brand";
import { Body, Button, Chip, Eyebrow, Input, Loading, Notice } from "@/src/components/ui";
import { PrivatePhoto } from "@/src/components/skin/private-photo";
import { ConsentCheck } from "@/src/components/skin/consent";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

function ReviewCard({ a, onDone }: { a: SkinReport; onDone: () => void }) {
  const s = useStyles(); const toast = useToast();
  const [skin, setSkin] = useState("no_determinado"); const [concerns, setConcerns] = useState<string[]>([]);
  const [note, setNote] = useState(""); const [reviewed, setReviewed] = useState(false); const [busy, setBusy] = useState(false);
  const validate = async () => { setBusy(true); try { await api(`/admin/skin-analyses/${a.id}/validate`, { body: { skin_type: skin, concerns, sensitivity: null, note, reviewed } }); toast("Valoración revisada y enviada a la clienta"); onDone(); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } };
  return <View style={s.card} testID={`skin-review-${a.id}`}>
    <Eyebrow>EXPEDIENTE PRIVADO · NO DIAGNÓSTICO</Eyebrow><Body testID={`skin-review-client-${a.id}`} weight="700" size={20}>{a.client_name}</Body><Body size={12} muted>{a.created_at.slice(0, 10)} · {a.quality ? `Calidad visual estimada ${a.quality.score}%` : "Expediente anterior"}</Body>
    {a.capture_id && <PrivatePhoto id={a.capture_id} testID={`skin-review-photo-${a.id}`} style={s.photo} />}
    <View style={s.section}><Body weight="700" size={15}>01 · Lo que cuenta la clienta</Body>{Object.entries(a.answers || {}).map(([key, value]) => <Body testID={`skin-review-answer-${a.id}-${key}`} key={key} size={13} muted>{answerLabels[key] || key}: <Body size={13}>{Array.isArray(value) ? value.join(", ") : value}</Body></Body>)}</View>
    {a.status === "generating" ? <Loading label="Ona está organizando las observaciones…" /> : <>
      <View style={s.section} testID={`skin-review-evidence-${a.id}`}><Body weight="700" size={15}>02 · Observaciones de la fotografía</Body><Body size={12} muted>Borrador automático. Describe apariencias, no diagnostica acné, rosácea ni otras patologías. No determina hidratación, firmeza ni tipo de piel.</Body>
        {a.report ? <><Body size={14}>{a.report.summary}</Body>{a.report.observations.map(o => <View key={o.category} style={s.observation} testID={`skin-observation-${a.id}-${o.category}`}><Body weight="600" size={14}>{observationLabels[o.category]}</Body><Body size={11} muted>{o.visibility === "visible" ? "Se aprecia" : o.visibility === "no_valorable" ? "No valorable" : "No evidente en esta foto"} · {o.area}</Body><Body size={13}>{o.evidence}</Body><Body size={12} muted>Límite: {o.limitation}</Body></View>)}<Body weight="600" size={13}>Qué no podemos concluir</Body>{a.report.limitations.map((l, i) => <Body key={i} testID={`skin-limitation-${a.id}-${i}`} size={12} muted>— {l}</Body>)}{a.report.questions_for_montse.map((q, i) => <Body key={i} size={13}>Por aclarar: {q}</Body>)}</> : <Notice testID={`skin-review-no-report-${a.id}`}>No hay borrador visual válido. Valora personalmente la información; no se han inventado resultados.</Notice>}
      </View>
      <View style={s.section}><Body weight="700" size={15}>03 · Tu criterio profesional</Body><Body size={12} muted>No se preselecciona un tipo de piel a partir de la foto. Puedes dejarlo por determinar en consulta.</Body><View style={s.tags}><Chip testID={`skin-review-type-${a.id}-unknown`} label="Por determinar en consulta" selected={skin === "no_determinado"} onPress={() => setSkin("no_determinado")} />{SKIN_TYPES.map(t => <Chip key={t.id} testID={`skin-review-type-${a.id}-${t.id}`} label={t.label} selected={skin === t.id} onPress={() => setSkin(t.id)} />)}</View><Body size={12} weight="600">Prioridades que tú confirmas</Body><View style={s.tags}>{CONCERNS.map(c => <Chip key={c.id} testID={`skin-review-concern-${a.id}-${c.id}`} label={c.label} selected={concerns.includes(c.id)} onPress={() => setConcerns(concerns.includes(c.id) ? concerns.filter(x => x !== c.id) : [...concerns, c.id])} />)}</View><Input testID={`skin-review-note-${a.id}`} label="Valoración para la clienta (obligatoria)" placeholder="Corrige lo que no compartas, indica tus recomendaciones o pide una valoración presencial." value={note} onChangeText={setNote} multiline maxLength={3000} style={s.note} /><ConsentCheck id={`skin-review-confirm-${a.id}`} checked={reviewed} onPress={() => setReviewed(!reviewed)}>He revisado personalmente el expediente. La clienta recibirá mi texto, no el borrador automático.</ConsentCheck><Button testID={`skin-review-validate-${a.id}`} title="Aprobar y enviar mi valoración" icon="check" onPress={validate} loading={busy} disabled={!reviewed || note.trim().length < 10} /></View>
    </>}
  </View>;
}
export function DiagnosticosPanel({ onChange }: { onChange: () => void }) {
  const insets = useSafeAreaInsets(); const { colors } = useTheme(); const q = useApi<SkinReport[]>("/admin/skin-analyses"); const refetch = q.refetch;
  const generating = q.data?.some(d => d.status === "generating");
  useEffect(() => { if (!generating) return; const timer = setInterval(() => { void refetch(); }, 5000); return () => clearInterval(timer); }, [generating, refetch]);
  if (q.isLoading) return <Loading />;
  return <ScrollView testID="skin-review-panel" contentContainerStyle={{ padding: spacing.xl, gap: 20, paddingBottom: insets.bottom + 32 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={async () => { await refetch(); }} tintColor={colors.brand} />} keyboardShouldPersistTaps="handled"><Body testID="skin-review-panel-notice" muted>Solo tú ves las observaciones automáticas. La clienta conoce la calidad de su foto y el estado del expediente hasta que le envías tu valoración.</Body>{!q.data?.length && <Body testID="skin-review-empty" muted>No hay expedientes pendientes.</Body>}{q.isError && <Notice testID="skin-review-load-error">No se ha podido cargar la lista.</Notice>}{q.data?.map(a => <ReviewCard key={a.id} a={a} onDone={() => { void refetch(); onChange(); }} />)}</ScrollView>;
}
const useStyles = makeStyles(c => ({ card: { ...glassCard(c), borderRadius: radius.lg, padding: 18, gap: 16 }, photo: { width: "100%", height: 280, backgroundColor: c.surfaceTertiary, borderRadius: radius.md }, section: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 20, gap: 12 }, observation: { backgroundColor: c.surface, padding: 12, borderLeftWidth: 2, borderLeftColor: c.brandPrimary, gap: 5 }, tags: { flexDirection: "row", flexWrap: "wrap", gap: 7 }, note: { minHeight: 120, textAlignVertical: "top" } }));