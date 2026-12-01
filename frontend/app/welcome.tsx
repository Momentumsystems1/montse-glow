import { ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { CATEGORY_PHOTOS } from "@/src/brand";
import { CAMPAIGN_ASSETS } from "@/src/brand-assets";
import { BrandHeader } from "@/src/components/brand-header";
import { Body, Button, Eyebrow, Loading, PressableScale } from "@/src/components/ui";
import { OnaMascot } from "@/src/components/ona";
import { OnaSheet } from "@/src/components/ona-helper";
import { useState } from "react";
import { makeStyles, useTheme } from "@/src/theme";

export default function Welcome() {
  const { user, loading } = useAuth(); const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const { colors: c } = useTheme(); const [ona, setOna] = useState(false);
  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;
  return <View style={s.root} testID="welcome-screen"><BrandHeader prefix="welcome" />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      <Animated.View entering={FadeInDown.duration(450)} style={s.intro}><Eyebrow>UNA FIRMA. DOS FORMAS DE CUIDARTE.</Eyebrow><Body testID="welcome-tagline" style={s.title}>{"Estética\na otro nivel."}</Body><Body testID="welcome-description" size={14} muted>El criterio de Montse, en el centro y en tu ritual de cada día.</Body></Animated.View>
      <View style={s.centerSection} testID="welcome-center-section"><View style={s.photo}><Image testID="welcome-hero-image" source={{ uri: CATEGORY_PHOTOS.Faciales }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} /><LinearGradient colors={[c.veil, c.photoScrim]} style={StyleSheet.absoluteFill} /><View style={s.photoCopy}><Body style={s.lightEyebrow}>01 / EL CENTRO</Body><Body testID="welcome-center-title" style={s.photoTitle}>{"Tu momento.\nEn Barcelona."}</Body><Body size={12} style={s.light}>Montse Jiménez · Nou Barris</Body></View></View><View style={s.copy}><Body size={14} muted>Tratamientos, atención personal y un equipo que conoce tu piel.</Body><Button testID="welcome-center-button" title="Descubrir el centro" icon="arrow-right" onPress={() => router.push("/tratamientos")} /></View></View>
      <View style={s.shopSection} testID="welcome-shop-section"><View style={s.sectionHeading}><Eyebrow>02 / LA TIENDA INTELIGENTE</Eyebrow><Body testID="welcome-shop-title" style={s.sectionTitle}>{"El cuidado lleva\nsu firma."}</Body></View><Image testID="welcome-shop-image" source={{ uri: CAMPAIGN_ASSETS.hyaluronic }} style={s.shopPhoto} contentFit="cover" transition={300} /><View style={s.copy}><Body size={14}>Fórmulas para tu ritual. Orientación para elegir con criterio.</Body><Button testID="welcome-shop-button" title="Explorar la colección" icon="shopping-bag" onPress={() => router.push("/tienda-publica")} /></View></View>
      <PressableScale testID="welcome-ona-guide" onPress={() => setOna(true)} style={s.onaRow}><OnaMascot size={48} testID="welcome-ona-orb" /><View style={{ flex: 1, gap: 4 }}><Body weight="600">Soy Ona, la aprendiz de Montse.</Body><Body size={12} muted>Te acompaño para descubrir la app.</Body></View></PressableScale>
      <View style={s.access}><Button testID="welcome-start-button" title="Crear mi espacio personal" variant="secondary" onPress={() => router.push("/onboarding")} /><Button testID="welcome-login-button" title="Ya tengo cuenta" variant="ghost" onPress={() => router.push("/login")} /><PressableScale testID="welcome-demo-terms" onPress={() => router.push("/condiciones")} style={s.legal}><Body size={11} muted>Versión demo · condiciones y privacidad</Body></PressableScale></View>
    </ScrollView><OnaSheet open={ona} onClose={() => setOna(false)} />
  </View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1, backgroundColor: c.backgroundPearl }, intro: { padding: 24, paddingVertical: 30, gap: 14 }, title: { fontSize: 39, lineHeight: 43, letterSpacing: -1.1, fontWeight: "300", color: c.header }, centerSection: { backgroundColor: c.backgroundPearl }, photo: { height: 290, position: "relative", justifyContent: "flex-end", overflow: "hidden" }, photoCopy: { padding: 24, gap: 10 }, lightEyebrow: { color: c.brandSecondary, fontSize: 10, letterSpacing: 2 }, photoTitle: { color: c.onSurfaceInverse, fontSize: 30, lineHeight: 34, fontWeight: "300" }, light: { color: c.inverseMuted }, copy: { padding: 24, gap: 18 }, shopSection: { backgroundColor: c.sectionWarm, paddingTop: 26, marginTop: 12 }, sectionHeading: { paddingHorizontal: 24, paddingBottom: 20, gap: 12 }, sectionTitle: { color: c.header, fontSize: 31, lineHeight: 36, fontWeight: "300", letterSpacing: -0.6 }, shopPhoto: { width: "100%", height: 330 }, onaRow: { margin: 24, paddingVertical: 18, flexDirection: "row", alignItems: "center", gap: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border }, access: { paddingHorizontal: 24, gap: 8 }, legal: { minHeight: 44, justifyContent: "center", alignItems: "center" } }));