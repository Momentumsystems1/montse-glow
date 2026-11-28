import { useEffect } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing, cancelAnimation, makeMutable, useAnimatedStyle, useSharedValue,
  withRepeat, withSequence, withSpring, withTiming
} from "react-native-reanimated";

// Ona: an original liquid-light assistant inspired by the movement of voice interfaces.
// Golden diamond identity, no letter, face or orbiting sprite.
export const pointer = { x: makeMutable(-1), y: makeMutable(-1) };
export const trackPointer = (x: number, y: number) => {
  pointer.x.value = x;
  pointer.y.value = y;
};
if (Platform.OS === "web" && typeof document !== "undefined") {
  const follow = (e: any) => trackPointer(e.clientX, e.clientY);
  document.addEventListener("pointerdown", follow, true);
  document.addEventListener("pointermove", follow, true);
}

export type OnaState = "idle" | "listening" | "thinking" | "speaking";
type Props = { size?: number; onPress?: () => void; testID?: string; state?: OnaState };

// Fine diamond facets remain part of the glowing globe rather than separate objects.
const FACETS = [
  [0.50,0.12,0.22,0.34],[0.50,0.12,0.78,0.34],
  [0.22,0.34,0.78,0.34],[0.22,0.34,0.12,0.52],
  [0.78,0.34,0.88,0.52],[0.12,0.52,0.50,0.83],
  [0.88,0.52,0.50,0.83],[0.22,0.34,0.50,0.83],
  [0.78,0.34,0.50,0.83],[0.22,0.34,0.50,0.48],
  [0.78,0.34,0.50,0.48],[0.12,0.52,0.50,0.48],
  [0.88,0.52,0.50,0.48],[0.50,0.83,0.50,0.48]
] as const;

export function OnaMascot({ size = 44, onPress, testID = "ona-mascot", state = "idle" }: Props) {
  const phase = useSharedValue(0);
  const inverse = useSharedValue(0);
  const touch = useSharedValue(1);
  const active = state !== "idle";
  useEffect(() => {
    const duration = state === "speaking" ? 1400 : state === "listening" ? 1950 : state === "thinking" ? 2700 : 6500;
    phase.value = withRepeat(withTiming(Math.PI * 2, { duration, easing: Easing.linear }), -1, false);
    inverse.value = withRepeat(withTiming(Math.PI * 2, { duration: Math.round(duration * 1.43), easing: Easing.linear }), -1, false);
    return () => { cancelAnimation(phase); cancelAnimation(inverse); };
  }, [phase, inverse, state]);

  const shell = useAnimatedStyle(() => ({
    transform: [{ scale: touch.value * (1 + (active ? 0.045 : 0.018) * Math.sin(phase.value)) }]
  }));
  const swirlA = useAnimatedStyle(() => ({
    opacity: 0.74 + 0.15 * Math.sin(phase.value),
    transform: [{ rotate: `${phase.value * 180 / Math.PI}deg` }, { scaleX: 1.15 }, { scaleY: 0.73 }]
  }));
  const swirlB = useAnimatedStyle(() => ({
    opacity: 0.63 + 0.23 * Math.cos(inverse.value),
    transform: [{ rotate: `${-inverse.value * 180 / Math.PI}deg` }, { scaleX: 0.72 }, { scaleY: 1.18 }]
  }));
  const light = useAnimatedStyle(() => ({
    opacity: 0.50 + 0.32 * (0.5 + 0.5 * Math.sin(phase.value)),
    transform: [{ translateX: Math.sin(phase.value) * size * 0.1 }, { translateY: Math.cos(inverse.value) * size * 0.1 }]
  }));
  const halo = useAnimatedStyle(() => ({
    opacity: 0.22 + (active ? 0.2 : 0.09) * (1 + Math.sin(phase.value)) / 2,
    transform: [{ scale: 1.04 + 0.065 * (1 + Math.sin(phase.value)) / 2 }]
  }));

  const diameter = size * 0.80;
  const radius = diameter / 2;
  const glowSize = size * 0.93;
  const performTouch = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    touch.value = withSequence(withTiming(1.13, { duration: 130 }), withSpring(1, { damping: 11, stiffness: 190 }));
    onPress?.();
  };
  const art = (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View pointerEvents="none" style={[styles.glow, {
        width: glowSize, height: glowSize, borderRadius: glowSize / 2,
        left: (size - glowSize) / 2, top: (size - glowSize) / 2
      }, halo]} />
      <Animated.View pointerEvents="none" style={[{
        width: diameter, height: diameter, borderRadius: radius, overflow: "hidden",
        borderWidth: Math.max(0.9, size * 0.012), borderColor: "#FFE6A5",
        shadowColor: "#EBA657", shadowOpacity: 0.65, shadowRadius: size * 0.09
      }, shell]}>
        <LinearGradient style={StyleSheet.absoluteFill} colors={["#FFF0C4","#F7C17A","#B15E38","#562735","#E6A15B"]} start={{x:0.03,y:0.04}} end={{x:0.94,y:0.98}} />
        <Animated.View style={[styles.swirl, { width: diameter * 1.37, height: diameter * 0.8, left: -diameter * 0.18, top: diameter * 0.11, borderRadius: diameter * 0.46 }, swirlA]}>
          <LinearGradient colors={["rgba(255,244,206,0.02)","#FFF7D8","#F9C46F","rgba(176,65,41,0.06)"]} start={{x:0,y:0.18}} end={{x:1,y:0.88}} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={[styles.swirl, { width: diameter * 0.87, height: diameter * 1.38, left: diameter * 0.05, top: -diameter * 0.18, borderRadius: diameter * 0.5 }, swirlB]}>
          <LinearGradient colors={["rgba(90,31,40,0)","#FFF0BB","#DA8452","rgba(255,217,150,0.05)"]} start={{x:0.1,y:0}} end={{x:0.9,y:1}} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={[{
          position: "absolute", width: diameter * 0.48, height: diameter * 0.48,
          borderRadius: diameter * 0.24, left: diameter * 0.26, top: diameter * 0.19,
          backgroundColor: "#FFF2C9", shadowColor: "#FFF7DC", shadowRadius: diameter * 0.22
        }, light]} />
        {size >= 56 ? FACETS.map(([x1,y1,x2,y2],i) => {
          const dx=(x2-x1)*diameter; const dy=(y2-y1)*diameter;
          const len=Math.hypot(dx,dy);
          return <View key={i} style={{
            position:"absolute",left:x1*diameter,top:y1*diameter,width:len,
            height:Math.max(0.55,size*0.006), backgroundColor:"#FFF8DC",
            opacity:0.35, transformOrigin:"left center",
            transform:[{rotate:`${Math.atan2(dy,dx)*180/Math.PI}deg`}]
          }}/>;
        }) : null}
        <View style={[styles.innerEdge, { borderRadius: radius - 2 }]} />
      </Animated.View>
    </View>
  );
  return onPress ? (
    <Pressable testID={testID} onPress={performTouch} accessibilityRole="button" accessibilityLabel="Abrir Ona, tu asistente" hitSlop={8}>{art}</Pressable>
  ) : <View testID={testID} accessibilityLabel="Ona, asistente virtual">{art}</View>;
}
const styles = StyleSheet.create({
  glow: { position:"absolute", backgroundColor:"#E9A44D", shadowColor:"#F6C177", shadowOpacity:0.7, shadowRadius:18 },
  swirl: { position:"absolute", overflow:"hidden" },
  innerEdge: { ...StyleSheet.absoluteFillObject, borderWidth:1, borderColor:"rgba(255,246,214,0.68)" }
});
