import { ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CATEGORY_PHOTOS } from "@/src/brand";
import { CAMPAIGN_ASSETS, TEAM_PORTRAIT } from "@/src/brand-assets";
import Feather from "@/src/components/icon";
import { Body, Button, Eyebrow, IconButton, PressableScale } from "@/src/components/ui";
import { makeStyles, spacing, useTheme } from "@/src/theme";

const VALUES = [
  { icon: "award", title: "35 años de oficio", text: "Toda una trayectoria dedicada a la estética facial y corporal en Barcelona." },
  { icon: "heart", title: "Atención personal", text: "Cada protocolo se adapta a tu piel; Montse revisa personalmente cada recomendación." },
  { icon: "book-open", title: "Formación continua", text: "Técnicas y cosmética actualizadas, con el criterio de quien conoce la piel en cabina." },
];

function Door({ testID, img, eyebrow, title, onPress }: { testID: string; img: string; eyebrow: string; title: string; onPress: () => void }) {
  const s = useStyles(); const { colors: c } = useTheme();
  return (
    <PressableScale testID={testID} onPress={onPress} style={s.door}>
      <Image source={{ uri: img }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      <LinearGradient colors={[c.veil, c.photoScrim]} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
      <View style={s.doorCopy}>
        <Body style={s.doorEyebrow}>{eyebrow}</Body>
        <View style={s.doorRow}><Body style={s.doorTitle}>{title}</Body><Feather name="arrow-right" size={18} color={c.onSurfaceInverse} /></View>
      </View>
    </PressableScale>
  );
}

// Para quien se salta el onboarding: centro, tienda y la trayectoria de Montse.
export default function Descubre() {
  const router = useRouter(); const insets = useSafeAreaInsets(); const s = useStyles(); const { colors: c } = useTheme();
  const { path } = useLocalSearchParams<{ path?: string }>();
  const doors = [
    <Door key="c" testID="discover-treatments" img={CATEGORY_PHOTOS.Faciales} eyebrow="EL CENTRO" title="Tratamientos de cabina" onPress={() => router.push("/tratamientos")} />,
    <Door key="t" testID="discover-shop" img={CAMPAIGN_ASSETS.hyaluronic} eyebrow="LA TIENDA INTELIGENTE" title="Cosmética Montse Jiménez" onPress={() => router.push("/tienda-publica")} />,
  ];
  return (
    <View style={s.root} testID="discover-screen">
      <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="discover-back" onPress={() => router.back()} />
        <Body style={s.brand}>MONTSE JIMÉNEZ</Body>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}>
        <Animated.View entering={FadeInDown.duration(450)} style={s.intro}>
          <Eyebrow>Descubre a tu ritmo</Eyebrow>
          <Body style={s.title}>{"Explora sin\ncompromiso."}</Body>
        </Animated.View>
        <View style={s.doors}>{path === "tienda" ? doors.reverse() : doors}</View>

        <View style={s.montse} testID="discover-montse">
          <Image source={{ uri: TEAM_PORTRAIT }} style={s.portrait} contentFit="cover" contentPosition="top" transition={300} />
          <View style={s.montseCopy}>
            <Body style={s.lightEyebrow}>LA ESTETICISTA</Body>
            <Body style={s.montseTitle}>{"Montse Jiménez,\nexperiencia y dedicación."}</Body>
            <Body size={14} style={{ color: c.inverseMuted }}>Directora del centro con 35 años de experiencia. Una forma de trabajar cercana y exigente, que hoy comparte con su equipo y con su línea cosmética.</Body>
            <View style={s.values}>
              {VALUES.map(v => (
                <View key={v.title} style={s.value}>
                  <View style={s.valueIcon}><Feather name={v.icon as any} size={18} color={c.brandPrimary} /></View>
                  <View style={{ flex: 1, gap: 2 }}><Body size={14} weight="600" style={{ color: c.onSurfaceInverse }}>{v.title}</Body><Body size={12} style={{ color: c.inverseMuted }}>{v.text}</Body></View>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={s.access}>
          <PressableScale testID="discover-demo-documents" onPress={() => router.push("/documentos")} style={s.docsLink}>
            <View style={{ flex: 1, gap: 5 }}>
              <Body weight="600" size={15}>Documentación de la aplicación</Body>
              <Body muted size={12}>Condiciones, privacidad y fotografías · borradores para revisión</Body>
            </View>
            <Feather name="arrow-right" size={19} color={c.brand} />
          </PressableScale>
          <Button testID="discover-create-account" title="Crear mi espacio" icon="arrow-right" onPress={() => router.push({ pathname: "/onboarding", params: { step: "legal", path: path || "centro" } })} />
          <PressableScale testID="discover-login" onPress={() => router.push("/login")} style={s.login}><Body size={14}>¿Ya tienes cuenta? <Body size={14} weight="600" style={{ textDecorationLine: "underline" }}>Entrar</Body></Body></PressableScale>
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(c => ({
  root: { flex: 1, backgroundColor: c.backgroundPearl },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: c.border },
  brand: { color: c.header, fontSize: 13, letterSpacing: 5, fontWeight: "500" },
  intro: { padding: spacing.xl, gap: 10 },
  title: { fontSize: 32, lineHeight: 36, letterSpacing: -0.8, fontWeight: "300", color: c.header },
  doors: { paddingHorizontal: spacing.xl, gap: spacing.md },
  door: { height: 190, overflow: "hidden", justifyContent: "flex-end", backgroundColor: c.surfaceTertiary, borderRadius: 2 },
  doorCopy: { padding: spacing.lg, gap: 6 },
  doorEyebrow: { color: c.brandSecondary, fontSize: 10, letterSpacing: 2.2 },
  doorRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  doorTitle: { color: c.onSurfaceInverse, fontSize: 22, fontWeight: "300" },
  montse: { marginTop: spacing.xxl, backgroundColor: c.header },
  portrait: { width: "100%", aspectRatio: 1 },
  montseCopy: { padding: spacing.xl, gap: spacing.md },
  lightEyebrow: { color: c.brandPrimary, fontSize: 10, letterSpacing: 2.4 },
  montseTitle: { color: c.onSurfaceInverse, fontSize: 28, lineHeight: 33, fontWeight: "300" },
  values: { gap: spacing.lg, marginTop: spacing.sm },
  value: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  valueIcon: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  access: { padding: spacing.xl, gap: spacing.sm },
  docsLink: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, borderRadius: 4, minHeight: 75, marginBottom: 8 },
  login: { minHeight: 44, alignItems: "center", justifyContent: "center" },
}));
