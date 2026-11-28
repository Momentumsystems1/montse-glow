import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { makeMutable, measure, useAnimatedRef, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useTheme } from "@/src/theme";

// Último punto de la pantalla que ha tocado la clienta: los ojos de Ona miran hacia ahí.
export const pointer = { x: makeMutable(-1), y: makeMutable(-1) };
export const trackPointer = (x: number, y: number) => {
  pointer.x.value = x;
  pointer.y.value = y;
};
if (Platform.OS === "web" && typeof document !== "undefined") {
  const on = (e: any) => trackPointer(e.clientX, e.clientY);
  document.addEventListener("pointerdown", on, true);
  document.addEventListener("pointermove", on, true);
}

// Ona, la asistente virtual: una gotita dorada con ojos que siguen el dedo y que salta y sonríe al tocarla.
export function OnaMascot({ size = 44, onPress, testID = "ona-mascot" }: { size?: number; onPress?: () => void; testID?: string }) {
  const { colors } = useTheme();
  const ref = useAnimatedRef<Animated.View>();
  const jump = useSharedValue(0);
  const squash = useSharedValue(1);
  const [happy, setHappy] = useState(false);
  const s = size * 0.74; // lado del cuadrado girado que forma la gota
  const cy = size * 0.62;
  const eye = size * 0.21;
  const pupil = eye * 0.6;
  const reach = (eye - pupil) / 2;

  useEffect(() => {
    if (!happy) return;
    const t = setTimeout(() => setHappy(false), 1100);
    return () => clearTimeout(t);
  }, [happy]);

  const pupilStyle = useAnimatedStyle(() => {
    // Reanimated measure() is native-only. Calling it from the web worklet
    // throws while rendering Ona and takes down the entire tab layout.
    if (Platform.OS === "web") {
      return { transform: [{ translateX: 0 }, { translateY: 0 }] };
    }
    const m = measure(ref);
    if (!m || pointer.x.value < 0) return { transform: [{ translateX: withTiming(0) }, { translateY: withTiming(0) }] };
    const dx = pointer.x.value - (m.pageX + m.width / 2);
    const dy = pointer.y.value - (m.pageY + m.height * 0.55);
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const k = Math.min(1, d / 60) * reach;
    return { transform: [{ translateX: withTiming((dx / d) * k, { duration: 120 }) }, { translateY: withTiming((dy / d) * k, { duration: 120 }) }] };
  });
  const bodyStyle = useAnimatedStyle(() => ({ transform: [{ translateY: jump.value }, { scaleY: squash.value }] }));

  const tap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setHappy(true);
    jump.value = withSequence(withTiming(-size * 0.28, { duration: 170 }), withSpring(0, { damping: 6, stiffness: 180 }));
    squash.value = withSequence(withTiming(1.08, { duration: 170 }), withTiming(0.9, { duration: 110 }), withSpring(1, { damping: 7 }));
    if (onPress) setTimeout(onPress, 520);
  };

  const renderEye = (left: number) => (
    <View key={left} style={{ position: "absolute", left, top: cy - eye * 0.62, width: eye, height: eye, borderRadius: eye / 2, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", transform: [{ scaleY: happy ? 1.08 : 1 }] }}>
      <Animated.View style={[{ width: pupil, height: pupil, borderRadius: pupil / 2, backgroundColor: colors.onSurface }, pupilStyle]}>
        <View style={{ position: "absolute", top: pupil * 0.14, left: pupil * 0.18, width: pupil * 0.34, height: pupil * 0.34, borderRadius: pupil, backgroundColor: colors.surface }} />
      </Animated.View>
    </View>
  );
  const mouthW = happy ? size * 0.2 : size * 0.16;

  const body = (
    <Animated.View ref={ref} style={[{ width: size, height: size * 1.05 }, bodyStyle]}>
      <View style={{ position: "absolute", left: (size - s) / 2, top: cy - s / 2, width: s, height: s, borderRadius: s / 2, borderTopLeftRadius: s * 0.1, overflow: "hidden", transform: [{ rotate: "45deg" }], borderWidth: Math.max(1, size * 0.012), borderColor: colors.brand }}>
        <LinearGradient colors={[colors.brandTertiary, colors.brandSecondary, colors.brandPrimary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      </View>
      <View style={{ position: "absolute", left: size * 0.3, top: cy - s * 0.42, width: size * 0.09, height: size * 0.16, borderRadius: size, backgroundColor: colors.surface, opacity: 0.7, transform: [{ rotate: "24deg" }] }} />
      {renderEye(size / 2 - eye - size * 0.025)}
      {renderEye(size / 2 + size * 0.025)}
      <View style={{ position: "absolute", left: size * 0.2, top: cy + size * 0.1, width: size * 0.1, height: size * 0.06, borderRadius: size, backgroundColor: colors.error, opacity: 0.28 }} />
      <View style={{ position: "absolute", right: size * 0.2, top: cy + size * 0.1, width: size * 0.1, height: size * 0.06, borderRadius: size, backgroundColor: colors.error, opacity: 0.28 }} />
      {happy ? (
        <View testID="ona-mouth-open" style={{ position: "absolute", left: (size - mouthW) / 2, top: cy + size * 0.11, width: mouthW, height: mouthW * 0.72, borderBottomLeftRadius: mouthW, borderBottomRightRadius: mouthW, borderTopLeftRadius: mouthW * 0.12, borderTopRightRadius: mouthW * 0.12, backgroundColor: colors.onSurface, overflow: "hidden", alignItems: "center", justifyContent: "flex-end" }}>
          <View style={{ width: mouthW * 0.6, height: mouthW * 0.34, borderTopLeftRadius: mouthW, borderTopRightRadius: mouthW, backgroundColor: colors.error }} />
        </View>
      ) : (
        <View testID="ona-mouth" style={{ position: "absolute", left: (size - mouthW) / 2, top: cy + size * 0.08, width: mouthW, height: mouthW * 0.5, borderBottomLeftRadius: mouthW, borderBottomRightRadius: mouthW, borderWidth: Math.max(1.5, size * 0.022), borderTopWidth: 0, borderColor: colors.onSurface }} />
      )}
    </Animated.View>
  );

  if (!onPress && size < 60) return <View testID={testID}>{body}</View>;
  return (
    <Pressable testID={testID} onPress={tap} hitSlop={8} accessibilityRole="button" accessibilityLabel="Ona, tu asistente">
      {body}
    </Pressable>
  );
}
