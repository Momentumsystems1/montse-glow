import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CAMPAIGN_ASSETS, TEAM_PORTRAIT, WELCOME_EMBLEM } from "@/src/brand-assets";
import { CATEGORY_PHOTOS } from "@/src/brand";
import { Consent, LegalConsent, consentDraft, consentReady } from "@/src/components/legal-consent";
import Feather from "@/src/components/icon";
import { Body, Button, Display, Eyebrow } from "@/src/components/ui";
import { makeStyles, spacing, useTheme } from "@/src/theme";

type Slide = { img: string; eyebrow: string; title: string; accent: string; body: string };
const ONA: Slide = { img: WELCOME_EMBLEM, eyebrow: "Ona, la aprendiz de Montse", title: "Siempre a mano,", accent: "nunca sin Montse", body: "Ona te guía por la app y prepara tus consultas. Cualquier sugerencia sobre tu piel la revisa Montse antes de recomendarte nada." };
const PATHS: Record<string, Slide[]> = {
  centro: [
    { img: TEAM_PORTRAIT, eyebrow: "01 · El centro", title: "Un equipo que", accent: "conoce tu piel", body: "Montse y su equipo en Nou Barris, Barcelona. Eliges tratamiento y profesional, y lo mantenemos durante toda la reserva." },
    { img: CATEGORY_PHOTOS.Faciales, eyebrow: "02 · Tu agenda", title: "Tu cita,", accent: "en tres toques", body: "Te proponemos los mejores huecos, avisos antes de tu visita y el tiempo real para llegar al centro." },
  ],
  tienda: [
    { img: CAMPAIGN_ASSETS.hyaluronic, eyebrow: "01 · La tienda inteligente", title: "La cosmética", accent: "de cabina, en casa", body: "La línea Montse Jiménez, con ingredientes explicados y compatibilidad con tu tipo de piel." },
    { img: CAMPAIGN_ASSETS.tone, eyebrow: "02 · El Club", title: "Cada compra", accent: "suma luz", body: "Puntos en cada pedido y visita, tarjetas Marfil, Plata, Oro y Platino, y un regalo en tu cumpleaños." },
  ],
};

export default function Onboarding() {
  const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const { colors } = useTheme();
  const { path = "centro" } = useLocalSearchParams<{ path?: string }>();
  const slides = [...(PATHS[path] || PATHS.centro), ONA];
  const [i, setI] = useState(0);
  const [consent, setConsent] = useState<Consent>(consentDraft.value);
  const legal = i === slides.length;
  const total = slides.length + 1;
  const back = () => (i > 0 ? setI(i - 1) : router.back());
  const next = () => {
    if (!legal) return setI(i + 1);
    consentDraft.value = consent;
    router.push("/register");
  };
  const progress = <View style={s.progress}>{Array.from({ length: total }).map((_, k) => <View key={k} style={[s.bar, k <= i && s.barOn]} />)}</View>;

  if (legal) return (
    <View style={[s.root, { paddingTop: insets.top + spacing.sm }]} testID="onboarding-legal">
      <View style={s.topRow}><Pressable testID="onboarding-back" onPress={back} hitSlop={12} style={s.icon}><Feather name="arrow-left" size={20} color={colors.onSurface} /></Pressable>{progress}<View style={s.icon} /></View>
      <ScrollView contentContainerStyle={[s.legalBody, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Animated.View entering={FadeInDown.duration(400)} style={{ gap: spacing.sm }}>
          <Eyebrow>Último paso</Eyebrow>
          <Display size={32} testID="onboarding-title">Tus acuerdos,</Display>
          <Display size={32} italic style={{ color: colors.brand, marginTop: -6 }}>claros y a tu medida</Display>
          <Body muted size={14}>Para crear tu espacio necesitamos tu aceptación. Lo opcional puedes cambiarlo cuando quieras desde Cuenta › Privacidad.</Body>
        </Animated.View>
        <View style={s.legalCard}><LegalConsent value={consent} onChange={setConsent} /></View>
        <Button testID="onboarding-accept-button" title="Aceptar y crear mi cuenta" icon="arrow-right" disabled={!consentReady(consent)} onPress={next} />
        <Pressable testID="onboarding-guest" onPress={() => router.replace(path === "tienda" ? "/tienda-publica" : "/tratamientos")} style={s.guest}><Body size={13} muted>Seguir explorando sin cuenta</Body></Pressable>
      </ScrollView>
    </View>
  );

  const sl = slides[i];
  return (
    <View style={s.root} testID="onboarding-screen">
      <Animated.View key={`img-${i}`} entering={FadeIn.duration(500)} style={s.imageWrap}>
        <Image source={{ uri: sl.img }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={300} />
        <LinearGradient colors={[colors.veil, colors.backgroundPearl]} locations={[0.62, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={[s.topRow, s.topAbs, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="onboarding-back" onPress={back} hitSlop={12} style={[s.icon, s.iconBg]}><Feather name="arrow-left" size={20} color={colors.onSurface} /></Pressable>
        {progress}
        <Pressable testID="onboarding-skip-button" onPress={() => setI(slides.length)} hitSlop={12} style={[s.icon, s.iconBg]}><Body size={12} weight="600">Saltar</Body></Pressable>
      </View>
      <View style={[s.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Animated.View key={`txt-${i}`} entering={FadeInDown.duration(450)} style={{ gap: spacing.sm }}>
          <Eyebrow>{sl.eyebrow}</Eyebrow>
          <View><Display size={34}>{sl.title}</Display><Display size={34} italic style={{ color: colors.brand }}>{sl.accent}</Display></View>
          <Body muted size={15}>{sl.body}</Body>
        </Animated.View>
        <Button testID="onboarding-next-button" title="Continuar" icon="arrow-right" onPress={next} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.backgroundPearl },
  imageWrap: { height: "58%", backgroundColor: c.surfaceTertiary },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, gap: spacing.md },
  topAbs: { position: "absolute", top: 0, left: 0, right: 0 },
  icon: { minWidth: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, paddingHorizontal: 8 },
  iconBg: { backgroundColor: c.glass },
  progress: { flex: 1, flexDirection: "row", gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: c.border },
  barOn: { backgroundColor: c.header },
  content: { flex: 1, paddingHorizontal: spacing.xl, justifyContent: "space-between", marginTop: -spacing.lg },
  legalBody: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.lg },
  legalCard: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, padding: spacing.lg, borderRadius: 4 },
  guest: { minHeight: 44, alignItems: "center", justifyContent: "center" },
}));
