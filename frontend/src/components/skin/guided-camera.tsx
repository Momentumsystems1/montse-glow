import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, Modal, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import Svg, { Ellipse, Path } from "react-native-svg";
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@/src/components/icon";
import { Body, Button, IconButton } from "@/src/components/ui";
import { Pose, Poses } from "@/src/skin-session";
import { makeStyles, useTheme } from "@/src/theme";

// Recorrido guiado: giros suaves para el efecto 3D y, al final, la foto de frente que analiza Ona.
const STEPS: { pose: Pose; text: string; icon: string; dx: number; dy: number }[] = [
  { pose: "left", text: "Gira despacio la cabeza a tu derecha", icon: "chevron-left", dx: -1, dy: 0 },
  { pose: "right", text: "Ahora gira despacio a tu izquierda", icon: "chevron-right", dx: 1, dy: 0 },
  { pose: "up", text: "Levanta un poco la barbilla", icon: "chevron-up", dx: 0, dy: -1 },
  { pose: "down", text: "Baja un poco la barbilla", icon: "chevron-down", dx: 0, dy: 1 },
  { pose: "front", text: "Vuelve al frente y quédate quieta", icon: "circle", dx: 0, dy: 0 },
];
const HOLD = 2600;

export function GuidedCamera({ visible, onClose, onDone, onLibrary }: { visible: boolean; onClose: () => void; onDone: (front: string, poses: Poses) => void; onLibrary: () => void }) {
  const s = useStyles(); const { colors: c } = useTheme(); const insets = useSafeAreaInsets(); const { width: W, height: H } = useWindowDimensions();
  const [perm, requestPerm] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const [ready, setReady] = useState(false); const [step, setStep] = useState(-1); const [count, setCount] = useState(3); const [failed, setFailed] = useState(false);
  const poses = useRef<Poses>({});
  const ow = Math.min(W * 0.7, 320), oh = ow * 1.36, ocx = W / 2, ocy = H * 0.44;
  const sweep = useSharedValue(0); const nudge = useSharedValue(0); const pulse = useSharedValue(0);
  useEffect(() => {
    sweep.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1, true);
    nudge.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 700 })), -1);
    pulse.value = withRepeat(withTiming(1, { duration: 1200 }), -1, true);
  }, [sweep, nudge, pulse]);

  const shoot = useCallback(async (i: number) => {
    try {
      const pic = await cam.current?.takePictureAsync({ quality: i === STEPS.length - 1 ? 0.9 : 0.5, shutterSound: false });
      if (pic?.uri) poses.current[STEPS[i].pose] = pic.uri;
    } catch { /* un giro fallido no impide continuar */ }
    if (i === STEPS.length - 1) {
      const front = poses.current.front;
      if (front) onDone(front, { ...poses.current }); else setFailed(true);
    } else { setCount(3); setStep(i + 1); }
  }, [onDone]);

  useEffect(() => {
    if (step < 0) return;
    const t1 = setInterval(() => setCount(n => Math.max(1, n - 1)), HOLD / 3);
    const t2 = setTimeout(() => { clearInterval(t1); void shoot(step); }, HOLD);
    return () => { clearInterval(t1); clearTimeout(t2); };
  }, [step, shoot]);

  const cur = step >= 0 ? STEPS[step] : null;
  const arrow = useAnimatedStyle(() => ({ transform: [{ translateX: (cur?.dx || 0) * nudge.value * 16 }, { translateY: (cur?.dy || 0) * nudge.value * 16 }] }));
  const line = useAnimatedStyle(() => ({ top: ocy - oh / 2 + sweep.value * oh }));
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 + pulse.value * 0.5 }));
  const granted = perm?.granted;
  const blocked = perm && !perm.granted && !perm.canAskAgain;
  const mask = `M0 0H${W}V${H}H0Z M${ocx - ow / 2} ${ocy}a${ow / 2} ${oh / 2} 0 1 0 ${ow} 0a${ow / 2} ${oh / 2} 0 1 0 ${-ow} 0Z`;

  return (
    <Modal visible={visible} onShow={() => { setStep(-1); setFailed(false); poses.current = {}; }} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.root} testID="guided-camera">
        {granted && !failed ? <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="front" mirror onCameraReady={() => setReady(true)} onMountError={() => setFailed(true)} testID="guided-camera-view" /> : null}
        <Svg pointerEvents="none" width={W} height={H} style={StyleSheet.absoluteFill}>
          <Path d={mask} fill={c.photoScrim} fillRule="evenodd" />
          <Ellipse cx={ocx} cy={ocy} rx={ow / 2} ry={oh / 2} fill="none" stroke={c.sparkleWarm} strokeWidth={2} strokeDasharray="6 6" />
        </Svg>
        {granted && !failed ? <>
          <Animated.View pointerEvents="none" style={[s.ring, { left: ocx - ow / 2 - 6, top: ocy - oh / 2 - 6, width: ow + 12, height: oh + 12, borderRadius: ow }, ring]} />
          <Animated.View pointerEvents="none" style={[s.sweep, { left: ocx - ow / 2, width: ow }, line]} />
        </> : null}

        <View style={[s.top, { paddingTop: insets.top + 8 }]}>
          <IconButton testID="guided-camera-close" name="x" onPress={onClose} />
          <View style={s.dots}>{STEPS.map((st, i) => <View key={st.pose} style={[s.dot, i < step && s.dotDone, i === step && s.dotNow]} />)}</View>
          <View style={{ width: 44 }} />
        </View>

        <View style={[s.bottom, { paddingBottom: insets.bottom + 24 }]}>
          {!perm ? null : !granted ? (
            <Animated.View entering={FadeInDown} style={s.card} testID="guided-camera-permission">
              <Feather name="camera" size={24} color={c.sparkleWarm} />
              <Body size={17} weight="600" style={s.light}>Escaneo con tu cámara</Body>
              <Body size={13} style={s.lightMuted}>Usaremos la cámara frontal solo durante el escaneo. Ona analiza la foto de frente; los giros se quedan en tu móvil para la vista 3D.</Body>
              {blocked ? <>
                <Body size={13} style={s.light}>El permiso de cámara está desactivado. Actívalo en los ajustes del móvil.</Body>
                <Button testID="guided-camera-settings" title="Abrir ajustes" icon="settings" onPress={() => Linking.openSettings()} />
              </> : <Button testID="guided-camera-allow" title={perm.status === "denied" ? "Permitir cámara de nuevo" : "Permitir cámara"} icon="camera" onPress={() => requestPerm()} />}
              <Button testID="guided-camera-library" title="Prefiero elegir una foto" icon="image" variant="secondary" onPress={onLibrary} />
            </Animated.View>
          ) : failed ? (
            <Animated.View entering={FadeInDown} style={s.card} testID="guided-camera-failed">
              <Body size={15} weight="600" style={s.light}>No hemos podido usar la cámara.</Body>
              <Button testID="guided-camera-retry" title="Reintentar" icon="refresh-cw" onPress={() => { setFailed(false); setStep(-1); }} />
              <Button testID="guided-camera-library-fallback" title="Elegir una foto" icon="image" variant="secondary" onPress={onLibrary} />
            </Animated.View>
          ) : cur ? (
            <Animated.View key={step} entering={FadeIn.duration(300)} style={s.guide} testID={`guided-camera-step-${cur.pose}`}>
              <Animated.View style={[s.arrow, arrow]}><Feather name={cur.icon} size={28} color={c.sparkleWarm} /></Animated.View>
              <Body size={18} weight="600" style={[s.light, s.center]}>{cur.text}</Body>
              <Body size={13} style={[s.lightMuted, s.center]}>Capturando en {count}…</Body>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInDown} style={s.guide}>
              <Body size={18} weight="600" style={[s.light, s.center]}>Coloca tu cara dentro del óvalo</Body>
              <Body size={13} style={[s.lightMuted, s.center]}>Luz de frente, sin gafas y con el pelo apartado. Te guiaremos para mover la cabeza despacio.</Body>
              <Button testID="guided-camera-start" title="Empezar escaneo" icon="aperture" disabled={!ready && Platform.OS !== "web"} onPress={() => { setCount(3); setStep(0); }} />
            </Animated.View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(c => ({
  root: { flex: 1, backgroundColor: c.emblemTone },
  top: { position: "absolute", left: 0, right: 0, top: 0, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dots: { flexDirection: "row", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.inverseMuted, opacity: 0.5 },
  dotDone: { backgroundColor: c.sparkleWarm, opacity: 1 },
  dotNow: { width: 24, backgroundColor: c.sparkle, opacity: 1 },
  ring: { position: "absolute", borderWidth: 2, borderColor: c.sparkle },
  sweep: { position: "absolute", height: 2, backgroundColor: c.sparkleWarm, boxShadow: `0 0 12px 2px ${c.sparkleWarm}` },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 24 },
  card: { gap: 12, padding: 16, borderRadius: 12, backgroundColor: c.photoScrim, borderWidth: 1, borderColor: c.borderStrong },
  guide: { gap: 8, alignItems: "stretch" },
  arrow: { alignSelf: "center", width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.sparkleWarm },
  light: { color: c.onSurfaceInverse },
  lightMuted: { color: c.inverseMuted },
  center: { textAlign: "center" },
}));
