import { useEffect } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { Easing, FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { WELCOME } from "@/src/brand";
import { Button, Display, Loading } from "@/src/components/ui";
import { fonts, makeStyles, spacing, useTheme } from "@/src/theme";

// Vértices del diamante del fondo (en % de la pantalla): los brillos viajan de uno a otro
const PATHS: [number, number][][] = [
  [[50, 22], [78, 27], [93, 42], [78, 27]],
  [[50, 22], [22, 27], [6, 42], [22, 27]],
  [[30, 34], [50, 22], [70, 34], [50, 22]],
];

function Sparkle({ path, delay, t }: { path: [number, number][]; delay: number; t: any }) {
  const { colors } = useTheme();
  const st = useAnimatedStyle(() => {
    const k = (t.value + delay) % 1;
    const xs = path.map((p) => p[0]);
    const ys = path.map((p) => p[1]);
    const stops = path.map((_, i) => i / (path.length - 1));
    return { left: `${interpolate(k, stops, xs)}%`, top: `${interpolate(k, stops, ys)}%`, opacity: 0.55 + 0.45 * Math.sin(k * Math.PI * 6) };
  });
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", width: 8, height: 8, marginLeft: -4, marginTop: -4, borderRadius: 4, backgroundColor: colors.onSurfaceInverse, boxShadow: `0 0 26px 12px ${colors.glow}` }, st]} />;
}

export default function Welcome() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const desktop = width >= 820;
  const imageWidth = desktop ? Math.min(540, Math.round(height * 0.62)) : width;
  const intro = useSharedValue(0); // 0 = página en blanco con el nombre · 1 = bienvenida
  const t = useSharedValue(0);
  useEffect(() => {
    intro.set(withDelay(1300, withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) })));
    t.set(withRepeat(withTiming(1, { duration: 5000, easing: Easing.linear }), -1, false)); // un único bucle corto
  }, [intro, t]);
  const cover = useAnimatedStyle(() => ({ opacity: 1 - intro.value }));
  const name = useAnimatedStyle(() => ({ opacity: 1 - intro.value, transform: [{ translateY: interpolate(intro.value, [0, 1], [0, -300]) }, { scale: interpolate(intro.value, [0, 1], [1, 0.72]) }] }));
  // La luz del diamante baña la foto y los productos
  const light = useAnimatedStyle(() => ({ opacity: 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t.value * Math.PI * 2)) }));
  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;

  return (
    <View style={styles.root} testID="welcome-screen">
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center" }]}>
        <Image source={{ uri: WELCOME }} style={{ height: "100%", width: imageWidth }} contentFit={desktop ? "contain" : "cover"} contentPosition="top" transition={400} testID="welcome-hero-image" />
      </View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, light]}>
        <LinearGradient colors={[colors.glow, colors.brandSecondary, colors.veil]} locations={[0, 0.4, 0.85]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      {PATHS.map((p, i) => <Sparkle key={i} path={p} delay={i * 0.31} t={t} />)}
      <LinearGradient pointerEvents="none" colors={[colors.veil, colors.orbBottom, colors.orbBottom]} locations={[0, 0.5, 1]} style={styles.bottomFade} />

      <Animated.View entering={FadeInDown.delay(2300).duration(700)} style={[styles.bottom, { paddingBottom: insets.bottom + spacing.xl, width: desktop ? Math.min(imageWidth, 520) : "100%", alignSelf: "center" }]}>
        <Display size={30} italic style={styles.tagline} testID="welcome-tagline">Estética a otro nivel</Display>
        <Button testID="welcome-start-button" variant="gold" icon="arrow-right" title="Comenzar" onPress={() => router.push("/onboarding")} />
        <Button testID="welcome-login-button" title="Ya tengo cuenta" variant="ghost" onPress={() => router.push("/login")} style={styles.login} />
      </Animated.View>

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.cover, cover]} testID="welcome-intro" />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, name]}>
        <Text style={styles.name}>MONTSE JIMÉNEZ</Text>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.orbBottom },
  bottomFade: { position: "absolute", bottom: 0, left: 0, right: 0, height: "30%" },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.xl, gap: spacing.sm },
  tagline: { textAlign: "center", color: c.brandSecondary, marginBottom: spacing.sm },
  login: { borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.glass },
  cover: { backgroundColor: c.surface },
  center: { alignItems: "center", justifyContent: "center" },
  name: { fontFamily: fonts.text, fontSize: 26, letterSpacing: 7, color: c.onSurface },
}));
