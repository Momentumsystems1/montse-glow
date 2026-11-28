import { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, View } from "react-native";
import { Image } from "expo-image";
import Svg, { Ellipse, Path } from "react-native-svg";
import { Body, Eyebrow } from "@/src/components/ui";
import { Quality, qualityLabels } from "@/src/skin";
import { glassCard, makeStyles, radius, useTheme } from "@/src/theme";

export function CapturePreview({ uri, busy }: { uri?: string; busy: boolean }) {
  const s = useStyles(); const { colors: c } = useTheme(); const scan = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!busy) return;
    const anim = Animated.loop(Animated.sequence([Animated.timing(scan, { toValue: 1, duration: 1800, useNativeDriver: true }), Animated.timing(scan, { toValue: 0, duration: 1800, useNativeDriver: true })]));
    anim.start(); return () => anim.stop();
  }, [busy, scan]);
  return <View style={s.preview} testID="skin-capture-preview">
    {uri ? <Image testID="skin-captured-photo" source={{ uri }} cachePolicy="none" contentFit="contain" style={s.image} /> : <Svg width="100%" height="100%" viewBox="0 0 240 260">
      <Ellipse cx="120" cy="112" rx="65" ry="86" fill="none" stroke={c.borderStrong} strokeWidth="1" strokeDasharray="5 6" />
      <Path d="M30 258 Q33 210 74 201 M166 201 Q207 210 210 258 M60 112 H180 M120 28 V198" fill="none" stroke={c.border} strokeWidth="1" />
    </Svg>}
    {busy && <Animated.View pointerEvents="none" style={[s.scan, { transform: [{ translateY: scan.interpolate({ inputRange: [0, 1], outputRange: [18, 240] }) }] }]} />}
    <View style={s.previewLabel}><Body testID="skin-photo-guide-label" size={10} style={s.inverse}>{busy ? "COMPROBANDO TU CAPTURA" : uri ? "TU FOTO · SIN FILTROS" : "GUÍA DE ENCUADRE · NO ES UNA MEDICIÓN"}</Body></View>
  </View>;
}

export function Processing({ label }: { label: string }) {
  const s = useStyles(); const { colors: c } = useTheme();
  return <View testID="skin-processing" style={s.processing}><ActivityIndicator color={c.brand} /><Body testID="skin-processing-label" size={13}>{label}</Body></View>;
}

export function QualityCard({ quality }: { quality: Quality }) {
  const s = useStyles();
  return <View style={s.card} testID="skin-quality-result">
    <Eyebrow>Calidad visual útil estimada</Eyebrow>
    <View style={s.scoreRow}><Body testID="skin-quality-percent" style={s.score}>{quality.score}<Body size={22}>%</Body></Body><Body testID="skin-quality-status" size={14} weight="600" style={s.flex}>{quality.sufficient ? "Una buena base\npara Montse" : "Podemos mejorar\nesta captura"}</Body></View>
    <Body testID="skin-quality-explanation" size={12} muted>{quality.explanation}</Body>
    {Object.entries(quality.criteria).map(([key, value]) => <View key={key} testID={`skin-quality-${key}`} style={s.criterion}>
      <View style={s.scoreRow}><Body size={12} weight="600" style={s.flex}>{qualityLabels[key]}</Body><Body size={12} muted>{value.score}/4</Body></View>
      <View style={s.track}><View style={[s.fill, { width: `${value.score * 25}%` }]} /></View>
      <Body testID={`skin-quality-reason-${key}`} size={11} muted>{value.reason}</Body>
    </View>)}
    {!quality.sufficient && <View testID="skin-retake-guidance" style={s.guidance}><Body weight="600" size={14}>Antes de repetir la foto</Body>{quality.guidance.map((tip, i) => <Body testID={`skin-guidance-${i}`} key={tip} size={13}>{tip}</Body>)}<Body size={12} muted>No se enviará un informe hasta que la foto sea suficiente.</Body></View>}
  </View>;
}
const useStyles = makeStyles(c => ({
  preview: { height: 280, backgroundColor: c.surfaceTertiary, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, overflow: "hidden", position: "relative" },
  image: { width: "100%", height: "100%" }, scan: { position: "absolute", left: 16, right: 16, top: 0, height: 1, backgroundColor: c.brandPrimary },
  previewLabel: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: c.photoScrim, padding: 9, alignItems: "center" }, inverse: { color: c.onSurfaceInverse, letterSpacing: 0.8 },
  processing: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center", minHeight: 44 },
  card: { ...glassCard(c), padding: 18, borderRadius: radius.lg, gap: 14 }, score: { fontSize: 52, lineHeight: 60, fontWeight: "300", color: c.brand },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 18 }, flex: { flex: 1 }, criterion: { gap: 5 },
  track: { height: 3, backgroundColor: c.surfaceTertiary }, fill: { height: 3, backgroundColor: c.brand },
  guidance: { backgroundColor: c.brandTertiary, padding: 14, gap: 10, borderRadius: radius.md },
}));