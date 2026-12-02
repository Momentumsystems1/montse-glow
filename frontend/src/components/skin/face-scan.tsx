import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Ellipse, G, Line, Path } from "react-native-svg";
import Animated, { Easing, FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Body } from "@/src/components/ui";
import { PrivatePhoto } from "@/src/components/skin/private-photo";
import { SkinMarker, SkinPreliminary } from "@/src/skin";
import { Poses } from "@/src/skin-session";
import { makeStyles, scanColors, useTheme } from "@/src/theme";

type Geo = Pick<SkinPreliminary, "face_box" | "landmarks" | "zones" | "image_size">;
type Pt = { x: number; y: number };
const DEFAULT_BOX = { x: 0.22, y: 0.16, w: 0.56, h: 0.6 };

// Pasadas de luz: cada filtro realza un tipo de imperfección distinto.
const PASSES = [
  { key: "uv", label: "LUZ ULTRAVIOLETA", hint: "Manchas y tono", filter: "contrast(1.9) saturate(0.15) brightness(0.9)", tint: "#3A1C9E", blend: "color" as const, op: 0.85 },
  { key: "contrast", label: "ALTO CONTRASTE", hint: "Imperfecciones y poros", filter: "grayscale(1) contrast(2.4) brightness(1.05)", tint: "#000000", blend: "normal" as const, op: 0 },
  { key: "red", label: "FILTRO ROJECES", hint: "Rojeces e irritación", filter: "saturate(2.6) contrast(1.4)", tint: "#FF2A4A", blend: "multiply" as const, op: 0.45 },
  { key: "texture", label: "RELIEVE Y TEXTURA", hint: "Líneas y textura", filter: "invert(1) grayscale(1) contrast(1.8)", tint: "#00E5FF", blend: "multiply" as const, op: 0.5 },
];
const PASS_MS = 1500;
const ZONE_LABELS: Record<string, string> = { forehead: "FRENTE", left_undereye: "OJERA", right_undereye: "OJERA", left_cheek: "MEJILLA", right_cheek: "MEJILLA", chin: "MENTÓN", neck: "CUELLO" };

const box = (g: Geo) => g.face_box || DEFAULT_BOX;
// Zonas del rostro: las que marca Ona o, si faltan, derivadas de ojos, nariz y barbilla.
function zonesOf(g: Geo): Record<string, Pt> {
  if (g.zones) return g.zones;
  const b = box(g); const lm = g.landmarks;
  const le = lm?.left_eye || { x: b.x + b.w * 0.32, y: b.y + b.h * 0.42 }, re = lm?.right_eye || { x: b.x + b.w * 0.68, y: b.y + b.h * 0.42 };
  const nose = lm?.nose_tip || { x: b.x + b.w / 2, y: b.y + b.h * 0.6 }, chin = lm?.chin || { x: b.x + b.w / 2, y: b.y + b.h * 0.95 };
  return {
    forehead: { x: (le.x + re.x) / 2, y: b.y + b.h * 0.18 }, left_undereye: { x: le.x, y: le.y + b.h * 0.07 }, right_undereye: { x: re.x, y: re.y + b.h * 0.07 },
    left_cheek: { x: le.x - b.w * 0.04, y: nose.y }, right_cheek: { x: re.x + b.w * 0.04, y: nose.y }, chin: { x: chin.x, y: chin.y - b.h * 0.04 }, neck: { x: chin.x, y: Math.min(0.97, chin.y + b.h * 0.2) },
  };
}

// Malla tipo escáner 3D: meridianos y paralelos de un elipsoide orientado según la nariz.
function buildMesh(W: number, H: number, g: Geo) {
  const b = box(g);
  const cx = (b.x + b.w / 2) * W, cy = (b.y + b.h / 2) * H, rx = (b.w / 2) * W, ry = (b.h / 2) * H;
  const nose = g.landmarks?.nose_tip;
  const yaw = nose ? Math.asin(Math.max(-0.6, Math.min(0.6, ((nose.x * W - cx) / rx) * 1.4))) : 0;
  const LAT = 9, LON = 10;
  const node = (i: number, j: number) => {
    const v = -0.92 + (1.84 * i) / (LAT - 1); const phi = -Math.PI / 2 + (Math.PI * j) / LON + yaw;
    const k = Math.sqrt(1 - v * v);
    return { x: cx + rx * k * Math.sin(phi), y: cy + ry * v, on: Math.cos(phi) > 0.08 };
  };
  const grid = Array.from({ length: LAT }, (_, i) => Array.from({ length: LON + 1 }, (_, j) => node(i, j)));
  const lines: [number, number, number, number][] = [];
  grid.forEach((row, i) => row.forEach((p, j) => {
    if (!p.on) return;
    const r = row[j + 1]; const d = grid[i + 1]?.[j]; const dd = grid[i + 1]?.[j + 1];
    if (r?.on) lines.push([p.x, p.y, r.x, r.y]);
    if (d?.on) lines.push([p.x, p.y, d.x, d.y]);
    if (dd?.on && (i + j) % 2 === 0) lines.push([p.x, p.y, dd.x, dd.y]);
  }));
  // Recorte en óvalo de cara y cuello: el fondo queda en negro.
  const top = (b.y - b.h * 0.1) * H, bottom = Math.min(1.05, b.y + b.h * 1.38) * H;
  const oval = { cx, cy: (top + bottom) / 2, rx: b.w * 0.62 * W, ry: (bottom - top) / 2 };
  return { cx, cy, rx, ry, lines, dots: grid.flat().filter(p => p.on), oval };
}

function Mesh({ W, H, mesh, sw }: { W: number; H: number; mesh: ReturnType<typeof buildMesh>; sw: number }) {
  const { colors: c } = useTheme();
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
      <G opacity={0.5}>{mesh.lines.map((l, i) => <Line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke={c.sparkleWarm} strokeWidth={sw * 0.7} />)}</G>
      <G>{mesh.dots.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={sw * 1.5} fill={c.sparkle} opacity={0.9} />)}</G>
    </Svg>
  );
}

function OvalMask({ W, H, oval }: { W: number; H: number; oval: { cx: number; cy: number; rx: number; ry: number } }) {
  const hole = (k: number) => `M${oval.cx - oval.rx * k} ${oval.cy}a${oval.rx * k} ${oval.ry * k} 0 1 0 ${oval.rx * k * 2} 0a${oval.rx * k} ${oval.ry * k} 0 1 0 ${-oval.rx * k * 2} 0Z`;
  return (
    <Svg pointerEvents="none" width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFill}>
      <Path d={`M0 0H${W}V${H}H0Z ${hole(1.08)}`} fill={scanColors.void} fillRule="evenodd" />
      {[1.05, 1.025, 1].map((k, i) => <Path key={k} d={`M0 0H${W}V${H}H0Z ${hole(k)}`} fill={scanColors.void} opacity={0.6 - i * 0.18} fillRule="evenodd" />)}
      <Ellipse cx={oval.cx} cy={oval.cy} rx={oval.rx} ry={oval.ry} fill="none" stroke={scanColors.hud} strokeOpacity={0.35} strokeWidth={W / 300} />
    </Svg>
  );
}

// Mira tipo HUD: cuatro esquinas que se cierran sobre la zona y quedan fijadas.
function Reticle({ p, label, size, i }: { p: Pt; label: string; size: number; i: number }) {
  const s = useStyles();
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(i * 260, withSpring(1, { damping: 11, stiffness: 120 })); }, [k, i]);
  const st = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ scale: 2.2 - k.value * 1.2 }, { rotate: `${(1 - k.value) * 45}deg` }] }));
  return (
    <View pointerEvents="none" style={[s.retWrap, { left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }]} testID={`skin-reticle-${i}`}>
      <Animated.View style={[StyleSheet.absoluteFill, st]}>
        <View style={[s.corner, s.tl]} /><View style={[s.corner, s.tr]} /><View style={[s.corner, s.bl]} /><View style={[s.corner, s.br]} />
        <View style={s.crossH} /><View style={s.crossV} />
      </Animated.View>
      <Animated.View entering={FadeIn.delay(i * 260 + 400)} style={s.retLabel}><Body size={8} weight="700" style={s.retText}>{label}</Body></Animated.View>
    </View>
  );
}

function Marker({ m, i, delay }: { m: SkinMarker; i: number; delay: number }) {
  const s = useStyles(); const col = scanColors[m.category] || scanColors.textura;
  const pulse = useSharedValue(0);
  useEffect(() => { pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false); }, [pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 1 - pulse.value, transform: [{ scale: 1 + pulse.value * 1.4 }] }));
  return (
    <Animated.View entering={ZoomIn.delay(delay + i * 140).duration(380)} pointerEvents="none" style={[s.marker, { left: `${m.x * 100}%`, top: `${m.y * 100}%` }]} testID={`skin-scan-marker-${i}`}>
      <Animated.View style={[s.ring, { borderColor: col }, ring]} />
      <View style={[s.dot, { backgroundColor: col }]}><Body size={9} weight="700" style={s.num}>{i + 1}</Body></View>
    </Animated.View>
  );
}

export function FaceScan({ captureId, geo, markers = [], scanning, demoPhoto }: { captureId: string; geo: Geo; markers?: SkinMarker[]; scanning?: boolean; demoPhoto?: any }) {
  const s = useStyles(); const { colors: c } = useTheme();
  const W = geo.image_size?.w || 900, H = geo.image_size?.h || 1125;
  const mesh = useMemo(() => buildMesh(W, H, geo), [W, H, geo]);
  const zones = useMemo(() => Object.entries(zonesOf(geo)), [geo]);
  const sw = W / 420;
  const [pass, setPass] = useState(0); const [boxW, setBoxW] = useState(0);
  const done = !scanning && pass >= PASSES.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setPass(p => scanning ? (p + 1) % PASSES.length : p + 1), PASS_MS);
    return () => clearTimeout(t);
  }, [pass, scanning, done]);
  const sweep = useSharedValue(0);
  useEffect(() => { sweep.value = 0; sweep.value = withTiming(1, { duration: PASS_MS, easing: Easing.inOut(Easing.quad) }); }, [pass, sweep]);
  const line = useAnimatedStyle(() => ({ top: `${sweep.value * 100}%`, opacity: done ? 0 : 1 }));
  const ph = PASSES[Math.min(pass, PASSES.length - 1)];
  const lm = geo.landmarks;
  const ex = box(geo).w * W * 0.1, ey = box(geo).h * H * 0.035;
  const ret = boxW * box(geo).w * 0.26;
  return (
    <View style={[s.box, { aspectRatio: W / H }]} testID="skin-face-scan" onLayout={e => setBoxW(e.nativeEvent.layout.width)}>
      <View style={[StyleSheet.absoluteFill, !done && ({ filter: ph.filter } as object)]}>
        {demoPhoto ? <Image testID="skin-scan-demo-photo" source={demoPhoto} style={StyleSheet.absoluteFill} contentFit="cover" /> : <PrivatePhoto id={captureId} testID="skin-scan-photo" style={StyleSheet.absoluteFill} />}
      </View>
      {!done && ph.op ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ph.tint, opacity: ph.op, mixBlendMode: ph.blend }]} /> : null}
      <OvalMask W={W} H={H} oval={mesh.oval} />
      <Animated.View entering={FadeIn.duration(700)} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: done ? 0.55 : 0.9 }]}><Mesh W={W} H={H} mesh={mesh} sw={sw} /></Animated.View>
      {lm && done ? <Animated.View entering={FadeIn.duration(500)} pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
          {[lm.left_eye, lm.right_eye].map((e, i) => <Ellipse key={i} cx={e.x * W} cy={e.y * H} rx={ex} ry={ey} fill="none" stroke={c.sparkle} strokeWidth={sw * 1.2} />)}
          <Ellipse cx={lm.mouth.x * W} cy={lm.mouth.y * H} rx={ex * 1.3} ry={ey * 1.1} fill="none" stroke={c.sparkle} strokeWidth={sw * 1.2} />
        </Svg>
      </Animated.View> : null}
      {done && ret ? zones.map(([k, p], i) => <Reticle key={k} p={p} label={ZONE_LABELS[k] || k} size={ret} i={i} />) : null}
      {done ? markers.map((m, i) => <Marker key={i} m={m} i={i} delay={zones.length * 260 + 400} />) : null}
      <Animated.View pointerEvents="none" style={[s.scanLine, line]}><LinearGradient colors={[c.veil, ph.key === "uv" ? scanColors.uv : c.sparkleWarm, c.veil]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} /></Animated.View>
      <View style={s.badge} testID="skin-scan-phase">
        <View style={[s.live, !done && s.liveOn]} />
        <Body size={10} weight="700" style={s.badgeText}>{done ? `MAPA FACIAL · ${zones.length} ZONAS · ${markers.length} PUNTOS` : `${ph.label} · ${(pass % PASSES.length) + 1}/${PASSES.length}`}</Body>
      </View>
      {!done ? <View style={s.hint}><Body size={10} style={s.badgeText}>{ph.hint}</Body></View> : null}
    </View>
  );
}

// Vista 3D con los giros capturados: arrastra para orbitar o deja que gire sola.
export function PoseOrbit({ poses }: { poses: Poses }) {
  const s = useStyles(); const { colors: c } = useTheme();
  const nx = useSharedValue(0); const ny = useSharedValue(0); const w = useSharedValue(300);
  useEffect(() => { nx.value = withRepeat(withSequence(withTiming(1, { duration: 1400 }), withTiming(-1, { duration: 2800 }), withTiming(0, { duration: 1400 }), withTiming(0, { duration: 300 })), -1); }, [nx]);
  const pan = Gesture.Pan()
    .onUpdate(g => { nx.set(Math.max(-1, Math.min(1, g.translationX / (w.get() / 2)))); ny.set(Math.max(-1, Math.min(1, g.translationY / (w.get() / 2)))); })
    .onEnd(() => { nx.set(withSpring(0)); ny.set(withSpring(0)); });
  const sRight = useAnimatedStyle(() => ({ opacity: Math.max(0, nx.value) }));
  const sLeft = useAnimatedStyle(() => ({ opacity: Math.max(0, -nx.value) }));
  const sDown = useAnimatedStyle(() => ({ opacity: Math.max(0, ny.value) }));
  const sUp = useAnimatedStyle(() => ({ opacity: Math.max(0, -ny.value) }));
  const meshT = useAnimatedStyle(() => ({ transform: [{ perspective: 700 }, { rotateY: `${nx.value * 38}deg` }, { rotateX: `${-ny.value * 26}deg` }] }));
  const geo = useMemo(() => ({}), []);
  const mesh = useMemo(() => buildMesh(900, 1200, geo), [geo]);
  if (!poses.front) return null;
  const img = (uri?: string, st?: object) => uri ? <Animated.View style={[StyleSheet.absoluteFill, st]}><Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" /></Animated.View> : null;
  return (
    <GestureDetector gesture={pan}><View style={s.orbit} testID="skin-pose-orbit" onLayout={e => w.set(e.nativeEvent.layout.width)}>
      {img(poses.front)}{img(poses.right, sRight)}{img(poses.left, sLeft)}{img(poses.up, sUp)}{img(poses.down, sDown)}
      <OvalMask W={900} H={1200} oval={mesh.oval} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, meshT]}><Mesh W={900} H={1200} mesh={mesh} sw={900 / 420} /></Animated.View>
      <View style={s.badge}><View style={[s.live, { backgroundColor: c.sparkleWarm }]} /><Body size={10} weight="700" style={s.badgeText}>VISTA 3D · DESLIZA PARA GIRAR</Body></View>
    </View></GestureDetector>
  );
}

export function ScanLegend({ markers }: { markers: SkinMarker[] }) {
  const s = useStyles();
  if (!markers.length) return null;
  return (
    <View style={s.legend} testID="skin-scan-legend">
      {markers.map((m, i) => (
        <View key={i} style={s.legendItem}>
          <View style={[s.legendDot, { backgroundColor: scanColors[m.category] || scanColors.textura }]}><Body size={9} weight="700" style={s.num}>{i + 1}</Body></View>
          <Body size={12} numberOfLines={1}>{m.label}</Body>
        </View>
      ))}
    </View>
  );
}

const C = 10;
const useStyles = makeStyles(c => ({
  box: { width: "100%", borderRadius: 12, overflow: "hidden", backgroundColor: scanColors.void },
  orbit: { width: "100%", aspectRatio: 3 / 4, borderRadius: 12, overflow: "hidden", backgroundColor: scanColors.void },
  scanLine: { position: "absolute", left: 0, right: 0, height: 3 },
  marker: { position: "absolute", width: 20, height: 20, marginLeft: -10, marginTop: -10, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  dot: { width: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.sparkle },
  num: { color: c.onSurfaceInverse, lineHeight: 12 },
  retWrap: { position: "absolute", alignItems: "center" },
  corner: { position: "absolute", width: C, height: C, borderColor: scanColors.hud },
  tl: { left: 0, top: 0, borderLeftWidth: 2, borderTopWidth: 2 },
  tr: { right: 0, top: 0, borderRightWidth: 2, borderTopWidth: 2 },
  bl: { left: 0, bottom: 0, borderLeftWidth: 2, borderBottomWidth: 2 },
  br: { right: 0, bottom: 0, borderRightWidth: 2, borderBottomWidth: 2 },
  crossH: { position: "absolute", top: "50%", left: "42%", right: "42%", height: 1, backgroundColor: scanColors.hud },
  crossV: { position: "absolute", left: "50%", top: "42%", bottom: "42%", width: 1, backgroundColor: scanColors.hud },
  retLabel: { position: "absolute", bottom: -16, paddingHorizontal: 4, borderRadius: 2, backgroundColor: c.photoScrim },
  retText: { color: scanColors.hud, letterSpacing: 1 },
  badge: { position: "absolute", left: 8, top: 8, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: c.photoScrim },
  hint: { position: "absolute", right: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: c.photoScrim },
  badgeText: { color: c.onSurfaceInverse, letterSpacing: 1.2 },
  live: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.success },
  liveOn: { backgroundColor: c.error },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, minHeight: 32, borderRadius: 8, backgroundColor: c.glass, borderWidth: 1, borderColor: c.border, maxWidth: "48%" },
  legendDot: { width: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center" },
}));
