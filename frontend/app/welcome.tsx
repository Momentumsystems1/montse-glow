import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { WELCOME_HERO } from "@/src/brand-assets";
import Feather from "@/src/components/icon";
import { Body, Loading, PressableScale } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

export default function Welcome() {
  const { user, loading } = useAuth(); const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const { colors: c } = useTheme();
  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;
  const go = (path: "centro" | "tienda") => router.push({ pathname: "/onboarding", params: { path } });
  return (
    <View style={s.root} testID="welcome-screen">
      <Image source={{ uri: WELCOME_HERO }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={400} accessibilityLabel="Montse Jiménez Estética" testID="welcome-hero-image" />
      <LinearGradient pointerEvents="none" colors={["transparent", c.photoScrim]} locations={[0.72, 1]} style={StyleSheet.absoluteFill} />
      <Animated.View entering={FadeInDown.delay(400).duration(700)} style={[s.bottom, { paddingBottom: insets.bottom + 24 }]}>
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
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 24, gap: 8 },
  btn: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24, borderRadius: 2 },
  btnLight: { backgroundColor: c.backgroundPearl },
  btnGlass: { borderWidth: 1, borderColor: c.onSurfaceInverse, backgroundColor: c.scrim },
  btnText: { letterSpacing: 2.4 },
}));
