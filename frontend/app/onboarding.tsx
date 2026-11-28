import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { media } from "@/src/brand";
import { Body, Button, Display, Eyebrow } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

const SLIDES = [
  { img: "onb-asesora", eyebrow: "Conoce a Ona", title: "Una asistente que", accent: "escucha tu piel", body: "Envía una foto y cuéntale a Ona qué te preocupa. Te responde al momento y Montse revisa cada recomendación antes de darla por definitiva." },
  { img: "onb-citas", eyebrow: "Agenda inteligente", title: "Tu cita perfecta,", accent: "en segundos", body: "Te proponemos los mejores momentos según tu tratamiento y la agenda del centro. Sin llamadas, sin esperas." },
  { img: "onb-productos", eyebrow: "La línea Montse Jiménez", title: "El cuidado de cabina,", accent: "también en casa", body: "Tu rutina de mañana y noche con nuestra cosmética, puntos por cada visita y un regalo en tu cumpleaños." },
];

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;

  return (
    <View style={styles.root} testID="onboarding-screen">
      <TechnicalBackground />
      <Animated.View key={`img-${i}`} entering={FadeIn.duration(500)} style={styles.imageWrap}>
        <Image source={{ uri: media(s.img) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
        <LinearGradient colors={[colors.veil, colors.surface]} locations={[0.6, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <View style={[styles.top, { paddingTop: insets.top + spacing.md }]}>
        <View />
        <Pressable testID="onboarding-skip-button" onPress={() => router.replace("/diagnostico")} hitSlop={12} style={styles.skip}>
          <Body size={13} weight="600">Saltar</Body>
        </Pressable>
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Animated.View key={`txt-${i}`} entering={FadeInDown.duration(450)} style={{ gap: spacing.sm }}>
          <Eyebrow>{s.eyebrow}</Eyebrow>
          <View>
            <Display size={34} testID="onboarding-title">{s.title}</Display>
            <Display size={34} italic style={{ color: colors.brand }}>{s.accent}</Display>
          </View>
          <Body muted size={15}>{s.body}</Body>
        </Animated.View>
        <View style={styles.footer}>
          <View style={styles.dots}>
            {SLIDES.map((_, k) => (
              <Pressable key={k} testID={`onboarding-dot-${k}`} onPress={() => setI(k)} hitSlop={8} style={[styles.dot, k === i && styles.dotOn]} />
            ))}
          </View>
          <Button testID="onboarding-next-button" title={last ? "Descubrir mi piel" : "Siguiente"} icon={last ? "arrow-right" : undefined} onPress={() => (last ? router.replace("/diagnostico") : setI(i + 1))} style={{ minWidth: 170 }} />
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  imageWrap: { height: "60%", backgroundColor: c.surfaceSecondary },
  top: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xl },
  skip: { backgroundColor: c.surface, borderRadius: radius.pill, paddingHorizontal: spacing.lg, height: 36, justifyContent: "center" },
  content: { flex: 1, paddingHorizontal: spacing.xl, justifyContent: "space-between", marginTop: -spacing.xl },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dots: { flexDirection: "row", gap: 6, alignItems: "center" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.border },
  dotOn: { width: 28, backgroundColor: c.onSurface },
}));
