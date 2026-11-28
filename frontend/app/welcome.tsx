import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { Loading } from "@/src/components/ui";

// Fondo propio de Montse Glow: los destellos son elementos independientes
// y no mueven ni distorsionan la fotografía ni los envases.
const HERO_ART = require("../assets/welcome-hero.png");
const ART_W = 941;
const ART_H = 1672;

export default function Welcome() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const stageW = Math.min(width, 520);
  const stageH = height;
  const scale = Math.max(stageW / ART_W, stageH / ART_H);
  const offsetX = (stageW - ART_W * scale) / 2;
  const offsetY = (stageH - ART_H * scale) / 2;
  const point = (x: number, y: number) => ({
    x: offsetX + x * scale,
    y: offsetY + y * scale,
  });

  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(withTiming(Math.PI * 2, {
      duration: 7200,
      easing: Easing.linear,
    }), -1, false);
    return () => cancelAnimation(phase);
  }, [phase]);

  // Brillo móvil sobre el perímetro del diamante y dos splines doradas.
  const logo = point(464, 118);
  const logoSpark = useAnimatedStyle(() => {
    const t = phase.value * 1.1;
    return {
      opacity: 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3)),
      transform: [
        { translateX: logo.x + Math.cos(t) * 102 * scale - 12 },
        { translateY: logo.y + Math.sin(t) * 96 * scale - 12 },
        { scale: 0.7 + 0.3 * Math.abs(Math.sin(t * 1.3)) },
      ],
    };
  });

  const glowRing = useAnimatedStyle(() => ({
    opacity: 0.13 + 0.27 * Math.pow((Math.sin(phase.value * 1.2) + 1) / 2, 2),
    transform: [{ scale: 1 + 0.028 * Math.sin(phase.value * 1.2) }],
  }));

  const orbitA = point(470, 704);
  const orbitSparkA = useAnimatedStyle(() => {
    const t = phase.value + 0.4;
    return {
      opacity: 0.25 + 0.75 * Math.abs(Math.sin(t * 0.9)),
      transform: [
        { translateX: orbitA.x + 396 * scale * Math.cos(t) - 13 },
        { translateY: orbitA.y + 265 * scale * Math.sin(t) - 13 },
        { scale: 0.65 + 0.3 * Math.abs(Math.sin(t)) },
      ],
    };
  });

  const orbitB = point(465, 1090);
  const orbitSparkB = useAnimatedStyle(() => {
    const t = -phase.value * 0.85 + 2.8;
    return {
      opacity: 0.3 + 0.65 * Math.abs(Math.sin(t * 1.1)),
      transform: [
        { translateX: orbitB.x + 421 * scale * Math.cos(t) - 13 },
        { translateY: orbitB.y + 250 * scale * Math.sin(t) - 13 },
        { scale: 0.65 + 0.35 * Math.abs(Math.cos(t)) },
      ],
    };
  });

  const orbitC = point(455, 1310);
  const orbitSparkC = useAnimatedStyle(() => {
    const t = phase.value * 0.9 + 1.4;
    return {
      opacity: 0.2 + 0.65 * Math.abs(Math.cos(t)),
      transform: [
        { translateX: orbitC.x + 385 * scale * Math.cos(t) - 10 },
        { translateY: orbitC.y + 135 * scale * Math.sin(t) - 10 },
      ],
    };
  });

  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;

  return (
    <View style={styles.root} testID="welcome-screen">
      <View style={[styles.stage, { width: stageW, height: stageH }]}>
        <Image
          source={HERO_ART}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          testID="welcome-hero-image"
        />

        <Animated.View
          pointerEvents="none"
          style={[
            styles.logoHalo,
            {
              left: logo.x - 104 * scale,
              top: logo.y - 104 * scale,
              width: 208 * scale,
              height: 208 * scale,
              borderRadius: 104 * scale,
            },
            glowRing,
          ]}
        />
        <Animated.View pointerEvents="none" style={[styles.spark, logoSpark]}><Text style={styles.sparkGlyph}>✦</Text></Animated.View>
        <Animated.View pointerEvents="none" style={[styles.spark, orbitSparkA]}><Text style={styles.sparkGlyph}>✦</Text></Animated.View>
        <Animated.View pointerEvents="none" style={[styles.spark, orbitSparkB]}><Text style={styles.sparkGlyph}>✦</Text></Animated.View>
        <Animated.View pointerEvents="none" style={[styles.spark, orbitSparkC]}><Text style={styles.sparkGlyph}>✧</Text></Animated.View>

        <LinearGradient
          pointerEvents="none"
          colors={["rgba(20,7,10,0)", "rgba(20,7,10,0.36)"]}
          style={styles.bottomGradient}
        />

        <View style={[styles.ctaContainer, { bottom: Math.max(insets.bottom + 27, 38) }]}>
          <Pressable
            testID="welcome-start-button"
            accessibilityRole="button"
            accessibilityLabel="Comenzar"
            onPress={() => router.push("/onboarding")}
            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          >
            <Text style={styles.ctaText}>Comenzar</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#170B0D",
  },
  stage: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#170B0D",
  },
  logoHalo: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "rgba(255,214,129,0.64)",
    shadowColor: "#FFE5A6",
    shadowOpacity: 0.8,
    shadowRadius: 19,
    shadowOffset: { width: 0, height: 0 },
  },
  spark: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  sparkGlyph: {
    fontSize: 25,
    color: "#FFF7CD",
    textShadowColor: "#FFD481",
    textShadowRadius: 18,
    textShadowOffset: { width: 0, height: 0 },
  },
  bottomGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "18%",
  },
  ctaContainer: {
    position: "absolute",
    left: 26,
    right: 26,
  },
  cta: {
    height: 61,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(253,223,170,0.72)",
    backgroundColor: "rgba(51,29,30,0.48)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FFC778",
    shadowOpacity: 0.3,
    shadowRadius: 19,
    shadowOffset: { width: 0, height: 0 },
  },
  ctaPressed: {
    backgroundColor: "rgba(125,68,61,0.55)",
  },
  ctaText: {
    color: "#FFF3DA",
    fontSize: 21,
    fontWeight: "600",
    letterSpacing: 0.4,
  },
});
