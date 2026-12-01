import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { CAMPAIGN_ASSETS, TEAM_PORTRAIT, WELCOME_EMBLEM } from "@/src/brand-assets";
import Feather from "@/src/components/icon";
import { Body, Eyebrow, Loading, PressableScale } from "@/src/components/ui";
import { OnaMascot } from "@/src/components/ona";
import { OnaSheet } from "@/src/components/ona-helper";
import { SparkleField } from "@/src/components/sparkles";
import { makeStyles, useTheme } from "@/src/theme";

function Choice({ testID, img, num, title, text, onPress }: { testID: string; img: string; num: string; title: string; text: string; onPress: () => void }) {
  const s = useStyles(); const { colors: c } = useTheme();
  return (
    <PressableScale testID={testID} onPress={onPress} style={s.choice}>
      <Image source={{ uri: img }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      <LinearGradient colors={[c.veil, c.photoScrim]} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
      <View style={s.choiceCopy}>
        <Body style={s.choiceNum}>{num}</Body>
        <Body style={s.choiceTitle}>{title}</Body>
        <Body size={12} style={{ color: c.inverseMuted }}>{text}</Body>
        <View style={s.choiceCta}><Body size={12} weight="600" style={{ color: c.onSurfaceInverse, letterSpacing: 1 }}>EMPEZAR</Body><Feather name="arrow-right" size={14} color={c.onSurfaceInverse} /></View>
      </View>
    </PressableScale>
  );
}

export default function Welcome() {
  const { user, loading } = useAuth(); const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const { colors: c } = useTheme();
  const { height } = useWindowDimensions(); const [ona, setOna] = useState(false);
  const breathe = useSharedValue(0);
  useEffect(() => { breathe.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true); }, [breathe]);
  const emblemSt = useAnimatedStyle(() => ({ transform: [{ scale: 1.04 + breathe.value * 0.03 }, { translateY: -breathe.value * 6 }] }));
  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;
  const go = (path: "centro" | "tienda") => router.push({ pathname: "/onboarding", params: { path } });
  const heroH = Math.max(420, height * 0.62);
  return (
    <View style={s.root} testID="welcome-screen">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={[s.hero, { height: heroH }]} testID="welcome-hero">
          <Animated.View style={[StyleSheet.absoluteFill, emblemSt]}>
            <Image testID="welcome-hero-image" source={{ uri: WELCOME_EMBLEM }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={400} />
          </Animated.View>
          <SparkleField testID="welcome-sparkles" />
          <LinearGradient colors={[c.veil, c.veil, c.backgroundPearl]} locations={[0, 0.72, 1]} style={StyleSheet.absoluteFill} />
          <View style={[s.heroTop, { paddingTop: insets.top + 16 }]}>
            <Body style={s.wordmark}>MONTSE JIMÉNEZ</Body>
            <Body style={s.wordSub}>ESTÉTICA · BARCELONA</Body>
          </View>
        </View>
        <Animated.View entering={FadeInDown.duration(500)} style={s.intro}>
          <Eyebrow>Bienvenida</Eyebrow>
          <Body testID="welcome-tagline" style={s.title}>{"La luz de tu piel,\ncon firma propia."}</Body>
          <Body testID="welcome-description" size={14} muted>¿Por dónde quieres empezar?</Body>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(120).duration(500)} style={s.choices}>
          <Choice testID="welcome-center-button" img={TEAM_PORTRAIT} num="01 · EL CENTRO" title="Centro en Barcelona" text="Tratamientos de cabina con Montse y su equipo." onPress={() => go("centro")} />
          <Choice testID="welcome-shop-button" img={CAMPAIGN_ASSETS.hyaluronic} num="02 · LA TIENDA" title="Tienda inteligente" text="Tu ritual en casa, elegido con criterio." onPress={() => go("tienda")} />
        </Animated.View>
        <PressableScale testID="welcome-ona-guide" onPress={() => setOna(true)} style={s.onaRow}>
          <OnaMascot size={44} testID="welcome-ona-orb" />
          <View style={{ flex: 1, gap: 2 }}><Body weight="600">Soy Ona, la aprendiz de Montse.</Body><Body size={12} muted>Tócame y te enseño la app.</Body></View>
        </PressableScale>
        <View style={s.access}>
          <PressableScale testID="welcome-login-button" onPress={() => router.push("/login")} style={s.login}><Body size={14}>¿Ya tienes cuenta? <Body size={14} weight="600" style={{ textDecorationLine: "underline" }}>Entrar</Body></Body></PressableScale>
          <PressableScale testID="welcome-guest-shop" onPress={() => router.push("/tienda-publica")} style={s.login}><Body size={12} muted>Ver la colección sin registrarme</Body></PressableScale>
          <PressableScale testID="welcome-demo-terms" onPress={() => router.push("/condiciones")} style={s.login}><Body size={11} muted>Versión demo · condiciones y privacidad</Body></PressableScale>
        </View>
      </ScrollView>
      <OnaSheet open={ona} onClose={() => setOna(false)} />
    </View>
  );
}

const useStyles = makeStyles(c => ({
  root: { flex: 1, backgroundColor: c.backgroundPearl },
  hero: { overflow: "hidden", backgroundColor: c.emblemTone },
  heroTop: { alignItems: "center", gap: 6 },
  wordmark: { color: c.header, fontSize: 15, letterSpacing: 6, fontWeight: "500" },
  wordSub: { color: c.header, fontSize: 9, letterSpacing: 4, opacity: 0.75 },
  intro: { paddingHorizontal: 24, marginTop: -36, gap: 10 },
  title: { fontSize: 34, lineHeight: 39, letterSpacing: -0.9, fontWeight: "300", color: c.header },
  choices: { flexDirection: "row", gap: 12, paddingHorizontal: 24, marginTop: 24 },
  choice: { flex: 1, height: 250, borderRadius: 4, overflow: "hidden", justifyContent: "flex-end", backgroundColor: c.surfaceTertiary },
  choiceCopy: { padding: 14, gap: 6 },
  choiceNum: { color: c.brandSecondary, fontSize: 9, letterSpacing: 2 },
  choiceTitle: { color: c.onSurfaceInverse, fontSize: 19, lineHeight: 22, fontWeight: "300" },
  choiceCta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.sheen },
  onaRow: { marginHorizontal: 24, marginTop: 28, paddingVertical: 16, flexDirection: "row", alignItems: "center", gap: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border },
  access: { paddingHorizontal: 24, paddingTop: 8 },
  login: { minHeight: 44, justifyContent: "center", alignItems: "center" },
}));
