import { StyleSheet, View } from "react-native";
import { CenterPhoto } from "@/src/components/center-photo";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { HERO } from "@/src/brand";
import { OnaMascot } from "@/src/components/ona";
import { Body, Button, Display, Loading, Logo } from "@/src/components/ui";
import { makeStyles, spacing, useTheme } from "@/src/theme";

export default function Welcome() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;

  return (
    <View style={styles.root} testID="welcome-screen">
      <CenterPhoto uri={HERO} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ left: "49%", top: "50%" }} transition={600} testID="welcome-hero-image" />
      <LinearGradient colors={[colors.surface, colors.surface, colors.veil]} locations={[0, 0.45, 1]} style={styles.topFade} />
      <LinearGradient colors={[colors.veil, colors.surface, colors.surface]} locations={[0, 0.55, 1]} style={styles.bottomFade} />

      <Animated.View entering={FadeIn.duration(900)} style={[styles.logo, { paddingTop: insets.top + spacing.lg }]}>
        <Logo width={210} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(700)} style={[styles.bottom, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Display size={38} style={styles.center}>Tu piel,</Display>
        <Display size={38} italic style={[styles.center, { color: colors.brand, marginTop: -6 }]}>en las mejores manos</Display>
        <Body muted size={15} style={[styles.center, { marginBottom: spacing.md }]}>35 años cuidando tu piel en cabina. Ahora, tu asesora personal también va contigo.</Body>
        <View style={{ alignItems: "center", marginVertical: spacing.sm }}>
          <OnaMascot size={82} onPress={() => router.push("/onboarding")} testID="welcome-ona-mascot" />
          <Body size={12} muted style={{ textAlign: "center", marginTop: 4 }}>Hola, soy Ona</Body>
        </View>
        <Button testID="welcome-start-button" title="Comenzar" onPress={() => router.push("/onboarding")} />
        <Button testID="welcome-login-button" title="Ya tengo cuenta" variant="ghost" onPress={() => router.push("/login")} />
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  topFade: { position: "absolute", top: 0, left: 0, right: 0, height: "30%" },
  bottomFade: { position: "absolute", bottom: 0, left: 0, right: 0, height: "52%" },
  logo: { alignItems: "center" },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.xl, gap: spacing.sm },
  center: { textAlign: "center" },
}));
