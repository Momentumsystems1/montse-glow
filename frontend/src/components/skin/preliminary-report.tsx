import { useEffect, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import Feather from "@/src/components/icon";
import { FaceScan, PoseOrbit, ScanLegend } from "@/src/components/skin/face-scan";
import { scanSession } from "@/src/skin-session";
import { ProductPhoto } from "@/src/components/shop/product-photo";
import { Body, Eyebrow, eur, PressableScale } from "@/src/components/ui";
import { SkinReport, observationLabels, qualityLabels } from "@/src/skin";
import { glassCard, makeStyles, useTheme } from "@/src/theme";

const ICONS: Record<string, string> = { imperfecciones: "target", rojeces: "thermometer", ojeras: "eye", manchas_tono: "sun", lineas: "trending-up", textura: "grid", brillos: "droplet" };
const LEVEL: Record<string, number> = { leve: 1, moderado: 2, marcado: 3 };
const LEVEL_LABEL: Record<string, string> = { leve: "Leve", moderado: "Moderado", marcado: "Marcado" };
const VIS_LABEL: Record<string, string> = { visible: "Observado", no_evidente: "No evidente", no_valorable: "No valorable" };

const STEPS = ["Comprobando luz y nitidez", "Mapeando el rostro en 3D", "Localizando ojos, nariz y boca", "Observando textura y poros", "Detectando imperfecciones, rojeces y ojeras", "Redactando tu pre-evaluación"];

// Animación de trabajo: el escaneo y los pasos avanzan mientras Ona genera el informe real.
export function AnalysisProgress({ captureId }: { captureId?: string }) {
  const s = useStyles(); const { colors: c } = useTheme();
  const [done, setDone] = useState(0);
  useEffect(() => { const t = setInterval(() => setDone(d => Math.min(d + 1, STEPS.length - 1)), 2600); return () => clearInterval(t); }, []);
  return (
    <View style={s.card} testID="skin-analysis-progress">
      {captureId ? <FaceScan captureId={captureId} geo={{}} scanning /> : null}
      {scanSession.get(captureId)?.front ? <PoseOrbit poses={scanSession.get(captureId)!} /> : null}
      <View style={{ gap: 12 }}>
        {STEPS.map((label, i) => (
          <View key={label} style={s.stepRow} testID={`skin-progress-step-${i}`}>
            <View style={[s.stepDot, i < done && s.stepDone, i === done && s.stepActive]}>{i < done ? <Feather name="check" size={12} color={c.onSurfaceInverse} /> : null}</View>
            <Body size={13} weight={i === done ? "600" : "400"} muted={i > done}>{label}{i === done ? "…" : ""}</Body>
          </View>
        ))}
      </View>
    </View>
  );
}

function Interim({ interim }: { interim: NonNullable<SkinReport["preliminary"]>["interim"] & {} }) {
  const s = useStyles(); const { colors: c } = useTheme(); const router = useRouter(); const prod = interim.product;
  return (
    <View style={s.interim} testID="skin-interim-care">
      <Eyebrow>Mientras Montse te revisa</Eyebrow>
      {prod ? <PressableScale testID="skin-interim-product" onPress={() => router.push(`/producto/${prod.id}`)} style={s.prodRow}>
        <ProductPhoto product={prod as any} testID="skin-interim-product-photo" style={s.prodImg} />
        <View style={{ flex: 1, gap: 4 }}>
          <Body size={11} weight="600" style={{ color: c.brand, letterSpacing: 1 }}>CREMA NEUTRA RECOMENDADA</Body>
          <Body size={15} weight="600">{prod.name}</Body>
          <Body size={12} muted>{eur(prod.price)} · Cosmética Montse Jiménez</Body>
        </View>
        <Feather name="chevron-right" size={16} color={c.muted} />
      </PressableScale> : null}
      <View style={s.warn} testID="skin-interim-advice"><Feather name="alert-circle" size={16} color={c.error} /><Body size={13} style={{ flex: 1 }}>{interim.advice}</Body></View>
    </View>
  );
}

function Meter({ level }: { level?: string }) {
  const s = useStyles(); const n = LEVEL[level || ""] || 0;
  return <View style={s.meter}>{[1, 2, 3].map(k => <View key={k} style={[s.meterBar, k <= n && s.meterOn]} />)}</View>;
}

export function PreliminaryReport({ a, demoPhoto }: { a: SkinReport; demoPhoto?: any }) {
  const s = useStyles(); const { colors: c } = useTheme();
  const p = a.preliminary; if (!p) return null;
  const seen = p.observations.filter(o => o.visibility === "visible").length;
  const date = new Date(a.created_at).toLocaleDateString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return (
    <View style={{ gap: 16 }} testID="skin-preliminary-report">
      <View style={s.stamp} testID="skin-preliminary-stamp">
        <Feather name="clock" size={16} color={c.onWarning} />
        <View style={{ flex: 1 }}><Body size={12} weight="700" style={{ color: c.onWarning, letterSpacing: 1 }}>{demoPhoto ? "INFORME DE EJEMPLO · NO ES UN ANÁLISIS REAL" : "INFORME PRELIMINAR · PENDIENTE DE MONTSE"}</Body><Body size={12} style={{ color: c.onWarning }}>{demoPhoto ? "Datos ilustrativos preparados para mostrar la interfaz, no obtenidos de la fotografía." : "Resultados solo informativos hasta que Montse los revise y apruebe."}</Body></View>
      </View>

      {a.capture_id ? <View style={{ gap: 8 }}><FaceScan captureId={a.capture_id} geo={p} markers={p.markers} demoPhoto={demoPhoto} /><ScanLegend markers={p.markers || []} />{scanSession.get(a.capture_id)?.front ? <PoseOrbit poses={scanSession.get(a.capture_id)!} /> : null}</View> : null}

      <View style={s.stats}>
        <View style={s.stat}><Body style={s.statNum}>{a.quality?.score ?? "–"}%</Body><Body size={10} muted>calidad foto</Body></View>
        <View style={s.stat}><Body style={s.statNum}>{p.markers?.length || "–"}</Body><Body size={10} muted>puntos</Body></View>
        <View style={s.stat}><Body style={s.statNum}>{seen}/{p.observations.length}</Body><Body size={10} muted>observados</Body></View>
      </View>
      <Body size={11} muted>{date}</Body>

      {p.pre_evaluation ? <Animated.View entering={FadeInDown.duration(400)} style={s.pre} testID="skin-pre-evaluation">
        <Eyebrow style={{ color: c.brandPrimary }}>Tu pre-evaluación de piel</Eyebrow>
        <Body size={15} style={{ color: c.onSurfaceInverse, lineHeight: 22 }}>{p.pre_evaluation}</Body>
        {p.focus?.length ? <View style={s.chips}>{p.focus.map(f => <View key={f} style={s.focusChip}><Body size={11} weight="600" style={{ color: c.header }}>{f}</Body></View>)}</View> : null}
        <Body size={11} style={{ color: c.inverseMuted }}>{demoPhoto ? "Ejemplo ficticio sin revisión profesional." : "Pendiente de verificación por Montse."}</Body>
      </Animated.View> : null}

      {p.interim && !demoPhoto ? <Interim interim={p.interim} /> : null}

      <Animated.View entering={FadeInDown.duration(400)} style={s.summary}>
        <Body size={15} style={{ lineHeight: 23 }} testID="skin-preliminary-summary">{p.summary}</Body>
        {p.zones_reviewed.length ? <View style={s.chips}>{p.zones_reviewed.map(z => <View key={z} style={s.chip}><Body size={11}>{z}</Body></View>)}</View> : null}
      </Animated.View>

      <View style={{ gap: 12 }}>
        <Eyebrow>Lo que ha observado Ona</Eyebrow>
        {p.observations.map((o, i) => (
          <Animated.View key={o.category} entering={FadeInDown.delay(i * 70).duration(350)} style={[s.obs, o.visibility !== "visible" && s.obsMuted]} testID={`skin-observation-${o.category}`}>
            <View style={s.obsIcon}><Feather name={(ICONS[o.category] || "circle") as any} size={18} color={c.header} /></View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={s.obsHead}>
                <Body size={14} weight="600" style={{ flex: 1 }}>{observationLabels[o.category] || o.category}</Body>
                {o.visibility === "visible" && o.level && LEVEL[o.level] ? <View style={{ alignItems: "flex-end", gap: 4 }}><Meter level={o.level} /><Body size={10} muted>{LEVEL_LABEL[o.level]}</Body></View> : <Body size={11} muted>{VIS_LABEL[o.visibility] || o.visibility}</Body>}
              </View>
              {o.area ? <Body size={11} weight="600" style={{ color: c.brand }}>{o.area}</Body> : null}
              <Body size={13} muted>{o.evidence}</Body>
            </View>
          </Animated.View>
        ))}
      </View>

      {a.quality ? <View style={{ gap: 12 }} testID="skin-report-quality">
        <Eyebrow>Calidad de la captura</Eyebrow>
        {Object.entries(a.quality.criteria).map(([k, v]) => (
          <View key={k} style={s.qRow}><Body size={12} style={{ width: 92 }}>{qualityLabels[k] || k}</Body><View style={s.qTrack}><View style={[s.qFill, { width: `${(v.score / 4) * 100}%` }]} /></View><Body size={11} muted>{v.score}/4</Body></View>
        ))}
      </View> : null}

      <View style={s.timeline} testID="skin-report-timeline">
        {(demoPhoto ? [["Fotografía ilustrativa", true], ["Informe de ejemplo", true], ["Revisión de Montse no realizada", false], ["Evaluación real pendiente", false]] : [["Foto comprobada", true], ["Análisis preliminar de Ona", true], ["Revisión personal de Montse", false], ["Tu valoración y recomendaciones", false]]).map(([label, ok], i) => (
          <View key={String(label)} style={s.tlRow}>
            <View style={[s.tlDot, ok ? s.stepDone : i === 2 ? s.stepActive : null]}>{ok ? <Feather name="check" size={11} color={c.onSurfaceInverse} /> : null}</View>
            <Body size={13} weight={i === 2 ? "600" : "400"} muted={!ok && i !== 2}>{label as string}{i === 2 && !demoPhoto ? " · en curso" : ""}</Body>
          </View>
        ))}
      </View>

      {p.limitations.length ? <View style={{ gap: 8 }}><Eyebrow>Límites de este análisis</Eyebrow>{p.limitations.map(l => <Body key={l} size={12} muted>· {l}</Body>)}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(c => ({
  card: { gap: 16, padding: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 4 },
  pre: { padding: 16, gap: 12, borderRadius: 12, backgroundColor: c.header, borderWidth: 1, borderColor: c.borderStrong },
  focusChip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: c.brandSecondary },
  interim: { ...glassCard(c), padding: 16, gap: 12, borderRadius: 12 },
  prodRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  prodImg: { width: 64, height: 64, borderRadius: 8 },
  warn: { flexDirection: "row", gap: 8, alignItems: "flex-start", padding: 12, borderRadius: 8, backgroundColor: c.brandTertiary },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 24 },
  stepDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  stepDone: { backgroundColor: c.success, borderColor: c.success },
  stepActive: { borderColor: c.brand, borderWidth: 3 },
  stamp: { flexDirection: "row", gap: 12, alignItems: "center", padding: 16, backgroundColor: c.warning, borderRadius: 4 },
  headCard: { flexDirection: "row", gap: 16, alignItems: "center" },
  thumb: { width: 92, height: 112, borderRadius: 4, backgroundColor: c.surfaceTertiary },
  stats: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  stat: { gap: 0 },
  statNum: { fontSize: 22, fontWeight: "300", color: c.header },
  summary: { padding: 16, backgroundColor: c.sectionWarm, gap: 12, borderRadius: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: c.backgroundPearl, borderWidth: 1, borderColor: c.border },
  obs: { flexDirection: "row", gap: 12, padding: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 4 },
  obsMuted: { opacity: 0.7 },
  obsIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  obsHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  meter: { flexDirection: "row", gap: 4 },
  meterBar: { width: 14, height: 5, borderRadius: 2, backgroundColor: c.border },
  meterOn: { backgroundColor: c.header },
  qRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  qTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: c.border, overflow: "hidden" },
  qFill: { height: 6, backgroundColor: c.brand },
  timeline: { gap: 12, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border },
  tlRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  tlDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: c.border, alignItems: "center", justifyContent: "center" },
}));
