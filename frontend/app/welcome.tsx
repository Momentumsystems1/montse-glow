import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { Loading } from "@/src/components/ui";

// Welcome aprobado: imagen fija y brillo sutil únicamente sobre el diamante integrado.
const HERO_ART = require("../assets/welcome-hero.png");
// La fotografía aprobada permanece intacta. Las piezas adicionales viven en la experiencia interior.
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
      duration: 4500,
      easing: Easing.linear,
    }), -1, false);
    return () => cancelAnimation(phase);
  }, [phase]);

  // Efecto luminoso superpuesto al diamante original; sin partículas ni elementos orbitando.
  const logo = point(464, 118);
  const glowRing = useAnimatedStyle(() => ({
    opacity: 0.04 + 0.14 * (1 + Math.sin(phase.value)) / 2,
  }));

  if (loading) return <Loading />;
  if (user && process.env.EXPO_PUBLIC_UI_PREVIEW !== "true") return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;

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
            styles.diamondLight,
            {
              left: logo.x - 70 * scale,
              top: logo.y - 70 * scale,
              width: 140 * scale,
              height: 140 * scale,
              borderRadius: 12 * scale,
            },
            glowRing,
          ]}
        />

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
            onPress={() => router.push(process.env.EXPO_PUBLIC_UI_PREVIEW === "true" ? "/onboarding" : "/legal")}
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
  diamondLight: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "rgba(255,232,174,0.75)",
    transform: [{ rotate: "45deg" }],
    shadowColor: "#FFE5A6",
    shadowOpacity: 0.8,
    shadowRadius: 19,
    shadowOffset: { width: 0, height: 0 },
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
