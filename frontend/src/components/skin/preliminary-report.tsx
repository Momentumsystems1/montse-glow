import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Feather from "@/src/components/icon";
import { Body, Eyebrow } from "@/src/components/ui";
import { PrivatePhoto } from "@/src/components/skin/private-photo";
import { SkinReport, observationLabels, qualityLabels } from "@/src/skin";
import { makeStyles, useTheme } from "@/src/theme";

const ICONS: Record<string, string> = { imperfecciones: "target", rojeces: "thermometer", manchas_tono: "sun", lineas: "trending-up", textura: "grid", brillos: "droplet" };
const LEVEL: Record<string, number> = { leve: 1, moderado: 2, marcado: 3 };
const LEVEL_LABEL: Record<string, string> = { leve: "Leve", moderado: "Moderado", marcado: "Marcado" };
const VIS_LABEL: Record<string, string> = { visible: "Observado", no_evidente: "No evidente", no_valorable: "No valorable" };

const STEPS = ["Comprobando luz y nitidez", "Localizando zonas del rostro", "Observando textura y poros", "Revisando tono y manchas", "Detectando rojeces e imperfecciones", "Redactando tu informe preliminar"];

// Animación de trabajo: el escaneo y los pasos avanzan mientras Ona genera el informe real.
export function AnalysisProgress({ captureId }: { captureId?: string }) {
  const s = useStyles(); const { colors: c } = useTheme();
  const [done, setDone] = useState(0);
  const scan = useSharedValue(0);
  useEffect(() => { scan.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }), -1, true); }, [scan]);
  useEffect(() => { const t = setInterval(() => setDone(d => Math.min(d + 1, STEPS.length - 1)), 2600); return () => clearInterval(t); }, []);
  const line = useAnimatedStyle(() => ({ top: `${scan.value * 92 + 4}%` }));
  return (
    <View style={s.card} testID="skin-analysis-progress">
      {captureId ? <View style={s.scanBox}>
        <PrivatePhoto id={captureId} testID="skin-progress-photo" style={StyleSheet.absoluteFill} />
        <View style={s.scanTint} />
        <Animated.View style={[s.scanLine, line]}><LinearGradient colors={[c.veil, c.sparkleWarm, c.veil]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} /></Animated.View>
        {["frente", "mejilla izq.", "mejilla der.", "barbilla"].map((z, i) => <View key={z} style={[s.zoneTag, [{ top: "14%", left: "38%" }, { top: "48%", left: "8%" }, { top: "48%", right: "8%" }, { bottom: "10%", left: "38%" }][i]]}><Body size={9} weight="600" style={{ color: c.onSurfaceInverse }}>{z.toUpperCase()}</Body></View>)}
      </View> : null}
      <View style={{ gap: 10 }}>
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

function Meter({ level }: { level?: string }) {
  const s = useStyles(); const n = LEVEL[level || ""] || 0;
  return <View style={s.meter}>{[1, 2, 3].map(k => <View key={k} style={[s.meterBar, k <= n && s.meterOn]} />)}</View>;
}

export function PreliminaryReport({ a }: { a: SkinReport }) {
  const s = useStyles(); const { colors: c } = useTheme();
  const p = a.preliminary; if (!p) return null;
  const seen = p.observations.filter(o => o.visibility === "visible").length;
  const date = new Date(a.created_at).toLocaleDateString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return (
    <View style={{ gap: 18 }} testID="skin-preliminary-report">
      <View style={s.stamp} testID="skin-preliminary-stamp">
        <Feather name="clock" size={16} color={c.onWarning} />
        <View style={{ flex: 1 }}><Body size={12} weight="700" style={{ color: c.onWarning, letterSpacing: 1 }}>INFORME PRELIMINAR · PENDIENTE DE MONTSE</Body><Body size={12} style={{ color: c.onWarning }}>Resultados solo informativos hasta que Montse los revise y apruebe.</Body></View>
      </View>

      <View style={s.headCard}>
        {a.capture_id ? <PrivatePhoto id={a.capture_id} testID="skin-report-photo" style={s.thumb} /> : null}
        <View style={{ flex: 1, gap: 4 }}>
          <Eyebrow>Análisis de Ona</Eyebrow>
          <Body size={12} muted>{date}</Body>
          <View style={s.stats}>
            <View style={s.stat}><Body style={s.statNum}>{a.quality?.score ?? "–"}%</Body><Body size={10} muted>calidad foto</Body></View>
            <View style={s.stat}><Body style={s.statNum}>{p.zones_reviewed.length || "–"}</Body><Body size={10} muted>zonas</Body></View>
            <View style={s.stat}><Body style={s.statNum}>{seen}/6</Body><Body size={10} muted>observados</Body></View>
          </View>
        </View>
      </View>

      <Animated.View entering={FadeInDown.duration(400)} style={s.summary}>
        <Body size={15} style={{ lineHeight: 23 }} testID="skin-preliminary-summary">{p.summary}</Body>
        {p.zones_reviewed.length ? <View style={s.chips}>{p.zones_reviewed.map(z => <View key={z} style={s.chip}><Body size={11}>{z}</Body></View>)}</View> : null}
      </Animated.View>

      <View style={{ gap: 10 }}>
        <Eyebrow>Lo que ha observado Ona</Eyebrow>
        {p.observations.map((o, i) => (
          <Animated.View key={o.category} entering={FadeInDown.delay(i * 70).duration(350)} style={[s.obs, o.visibility !== "visible" && s.obsMuted]} testID={`skin-observation-${o.category}`}>
            <View style={s.obsIcon}><Feather name={(ICONS[o.category] || "circle") as any} size={18} color={c.header} /></View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={s.obsHead}>
                <Body size={14} weight="600" style={{ flex: 1 }}>{observationLabels[o.category] || o.category}</Body>
                {o.visibility === "visible" && o.level && LEVEL[o.level] ? <View style={{ alignItems: "flex-end", gap: 3 }}><Meter level={o.level} /><Body size={10} muted>{LEVEL_LABEL[o.level]}</Body></View> : <Body size={11} muted>{VIS_LABEL[o.visibility] || o.visibility}</Body>}
              </View>
              {o.area ? <Body size={11} weight="600" style={{ color: c.brand }}>{o.area}</Body> : null}
              <Body size={13} muted>{o.evidence}</Body>
            </View>
          </Animated.View>
        ))}
      </View>

      {a.quality ? <View style={{ gap: 10 }} testID="skin-report-quality">
        <Eyebrow>Calidad de la captura</Eyebrow>
        {Object.entries(a.quality.criteria).map(([k, v]) => (
          <View key={k} style={s.qRow}><Body size={12} style={{ width: 92 }}>{qualityLabels[k] || k}</Body><View style={s.qTrack}><View style={[s.qFill, { width: `${(v.score / 4) * 100}%` }]} /></View><Body size={11} muted>{v.score}/4</Body></View>
        ))}
      </View> : null}

      <View style={s.timeline} testID="skin-report-timeline">
        {[["Foto comprobada", true], ["Análisis preliminar de Ona", true], ["Revisión personal de Montse", false], ["Tu valoración y recomendaciones", false]].map(([label, ok], i) => (
          <View key={String(label)} style={s.tlRow}>
            <View style={[s.tlDot, ok ? s.stepDone : i === 2 ? s.stepActive : null]}>{ok ? <Feather name="check" size={11} color={c.onSurfaceInverse} /> : null}</View>
            <Body size={13} weight={i === 2 ? "600" : "400"} muted={!ok && i !== 2}>{label as string}{i === 2 ? " · en curso" : ""}</Body>
          </View>
        ))}
      </View>

      {p.limitations.length ? <View style={{ gap: 6 }}><Eyebrow>Límites de este análisis</Eyebrow>{p.limitations.map(l => <Body key={l} size={12} muted>· {l}</Body>)}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(c => ({
  card: { gap: 18, padding: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 4 },
  scanBox: { height: 260, overflow: "hidden", backgroundColor: c.surfaceInverse, borderRadius: 2 },
  scanTint: { ...StyleSheet.absoluteFillObject, backgroundColor: c.scrim, opacity: 0.35 },
  scanLine: { position: "absolute", left: 0, right: 0, height: 3 },
  zoneTag: { position: "absolute", paddingHorizontal: 6, paddingVertical: 3, borderWidth: 1, borderColor: c.sparkleWarm, backgroundColor: c.scrim },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 24 },
  stepDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  stepDone: { backgroundColor: c.success, borderColor: c.success },
  stepActive: { borderColor: c.brand, borderWidth: 3 },
  stamp: { flexDirection: "row", gap: 12, alignItems: "center", padding: 14, backgroundColor: c.warning, borderRadius: 4 },
  headCard: { flexDirection: "row", gap: 14, alignItems: "center" },
  thumb: { width: 92, height: 112, borderRadius: 4, backgroundColor: c.surfaceTertiary },
  stats: { flexDirection: "row", gap: 16, marginTop: 6 },
  stat: { gap: 0 },
  statNum: { fontSize: 22, fontWeight: "300", color: c.header },
  summary: { padding: 18, backgroundColor: c.sectionWarm, gap: 12, borderRadius: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: c.backgroundPearl, borderWidth: 1, borderColor: c.border },
  obs: { flexDirection: "row", gap: 12, padding: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 4 },
  obsMuted: { opacity: 0.7 },
  obsIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  obsHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  meter: { flexDirection: "row", gap: 3 },
  meterBar: { width: 14, height: 5, borderRadius: 2, backgroundColor: c.border },
  meterOn: { backgroundColor: c.header },
  qRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  qTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: c.border, overflow: "hidden" },
  qFill: { height: 6, backgroundColor: c.brand },
  timeline: { gap: 12, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border },
  tlRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  tlDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: c.border, alignItems: "center", justifyContent: "center" },
}));
