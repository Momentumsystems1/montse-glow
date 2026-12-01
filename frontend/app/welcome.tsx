import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { WELCOME_EMBLEM } from "@/src/brand-assets";
import Feather from "@/src/components/icon";
import { LivingEmblem } from "@/src/components/living-emblem";
import { Body, Loading, PressableScale } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

export default function Welcome() {
  const { user, loading } = useAuth(); const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const { colors: c } = useTheme();
  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;
  const go = (path: "centro" | "tienda") => router.push({ pathname: "/onboarding", params: { path } });
  return (
    <View style={s.root} testID="welcome-screen">
      <LivingEmblem uri={WELCOME_EMBLEM} testID="welcome-hero-image" />
      <LinearGradient pointerEvents="none" colors={[c.veil, c.veil, c.photoScrim]} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
      <Animated.View entering={FadeIn.duration(900)} style={[s.top, { paddingTop: insets.top + 18 }]}>
        <Body style={s.wordmark}>MONTSE JIMÉNEZ</Body>
        <Body style={s.wordSub}>ESTÉTICA · BARCELONA</Body>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(400).duration(700)} style={[s.bottom, { paddingBottom: insets.bottom + 28 }]}>
        <PressableScale testID="welcome-center-button" onPress={() => go("centro")} style={[s.btn, s.btnLight]}>
          <Body size={13} weight="600" style={[s.btnText, { color: c.header }]}>CENTRO DE ESTÉTICA</Body>
          <Feather name="arrow-right" size={16} color={c.header} />
        </PressableScale>
        <PressableScale testID="welcome-shop-button" onPress={() => go("tienda")} style={[s.btn, s.btnGlass]}>
          <Body size={13} weight="600" style={[s.btnText, { color: c.onSurfaceInverse }]}>TIENDA INTELIGENTE</Body>
          <Feather name="arrow-right" size={16} color={c.onSurfaceInverse} />
        </PressableScale>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles(c => ({
  root: { flex: 1, backgroundColor: c.emblemTone },
  top: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center", gap: 8 },
  wordmark: { color: c.header, fontSize: 15, letterSpacing: 6, fontWeight: "500" },
  wordSub: { color: c.header, fontSize: 11, letterSpacing: 4, opacity: 0.75 },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 24, gap: 12 },
  btn: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24, borderRadius: 2 },
  btnLight: { backgroundColor: c.backgroundPearl },
  btnGlass: { borderWidth: 1, borderColor: c.onSurfaceInverse, backgroundColor: c.scrim },
  btnText: { letterSpacing: 2.4 },
}));
