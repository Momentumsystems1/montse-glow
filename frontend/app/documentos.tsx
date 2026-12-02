import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DEMO_TERMS, DEMO_PRIVACY, DEMO_PHOTO_NOTICE, DEMO_PHOTO_CHECKBOX } from "@/src/demo-legal";
import { Body, Eyebrow, IconButton, Notice } from "@/src/components/ui";
import Feather from "@/src/components/icon";
import { makeStyles, spacing, useTheme } from "@/src/theme";

type DocumentKey = "condiciones" | "privacidad" | "fotografia";

const OPTIONS: { id: DocumentKey; title: string; subtitle: string }[] = [
  { id: "condiciones", title: "Condiciones de uso", subtitle: "Reserva, tienda y responsabilidades" },
  { id: "privacidad", title: "Política de privacidad", subtitle: "Datos personales y derechos" },
  { id: "fotografia", title: "Consentimiento fotográfico", subtitle: "Uso opcional de imágenes de piel" },
];

export default function Documentos() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { colors } = useTheme();
  const [active, setActive] = useState<DocumentKey>("condiciones");
  const docs = active === "condiciones" ? DEMO_TERMS : active === "privacidad" ? DEMO_PRIVACY : [
    { title: "1. Finalidad y carácter opcional", text: DEMO_PHOTO_NOTICE },
    { title: "2. Modelo de consentimiento específico", text: DEMO_PHOTO_CHECKBOX },
    { title: "3. Estado actual del servicio", text: "Esta es una demostración de la interfaz. La cámara puede probarse sin enviar imágenes. El tratamiento real, el análisis automatizado y el envío al centro permanecerán desactivados hasta completar las validaciones técnicas, contractuales y de privacidad." },
    { title: "4. Supervisión de Montse", text: "Las observaciones de una fotografía, cuando se active el servicio, serán preliminares y no constituirán un diagnóstico médico. Montse revisará los resultados antes de emitir una valoración estética atribuida al centro." },
  ];

  return <View style={s.root} testID="demo-documents-screen">
    <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
      <IconButton testID="demo-documents-back" name="arrow-left" onPress={() => router.canGoBack() ? router.back() : router.replace("/descubre")} />
      <Eyebrow>DOCUMENTACIÓN · MONTSE JIMÉNEZ</Eyebrow>
      <View style={{ width: 44 }} />
    </View>
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 52 }]} keyboardShouldPersistTaps="handled">
      <View style={s.intro}>
        <Eyebrow>DOCUMENTACIÓN DE LA APP</Eyebrow>
        <Body testID="demo-documents-title" style={s.title}>Un cuidado bien pensado, también en lo legal.</Body>
        <Body size={14} muted>Estos son los documentos previstos para Montse Glow, adaptados a sus funciones de centro, tienda y asesoramiento.</Body>
      </View>
      <Notice testID="demo-documents-warning">BORRADORES PARA REVISIÓN · No constituyen documentos definitivos ni autorizan el tratamiento real de fotografías. Los datos de la titular y los proveedores deben ser validados antes del lanzamiento.</Notice>
      <View style={s.options}>
        {OPTIONS.map((item, index) => <Pressable
          key={item.id}
          testID={`demo-documents-tab-${item.id}`}
          accessibilityRole="button"
          accessibilityState={{ selected: active === item.id }}
          onPress={() => setActive(item.id)}
          style={[s.option, active === item.id && s.optionActive]}>
          <View style={s.number}><Body size={11} weight="600">{String(index + 1).padStart(2, "0")}</Body></View>
          <View style={{ flex: 1, gap: 2 }}><Body size={14} weight="600">{item.title}</Body><Body size={11} muted>{item.subtitle}</Body></View>
          <Feather name={active === item.id ? "check" : "arrow-right"} size={16} color={active === item.id ? colors.brand : colors.onSurface} />
        </Pressable>)}
      </View>
      <View style={s.paper} testID={`demo-documents-content-${active}`}>
        <Eyebrow>PROYECTO MONTSE GLOW · TEXTO DEMO</Eyebrow>
        <Body style={s.docTitle}>{OPTIONS.find(x => x.id === active)?.title}</Body>
        {docs.map((section, index) => <View key={section.title} style={s.section}>
          <Body testID={`demo-documents-section-${index}`} size={16} weight="600">{section.title}</Body>
          <Body size={13} style={s.paragraph}>{section.text}</Body>
        </View>)}
        <Body size={11} muted>Versión para presentación comercial. Pendiente de comprobación y aceptación jurídica por la titular del centro.</Body>
      </View>
    </ScrollView>
  </View>;
}

const useStyles = makeStyles(c => ({
  root: { flex: 1, backgroundColor: c.backgroundPearl },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: c.border },
  content: { padding: spacing.lg, gap: spacing.lg, width: "100%", maxWidth: 760, alignSelf: "center" },
  intro: { gap: 10, paddingVertical: 4 },
  title: { color: c.header, fontSize: 28, lineHeight: 34, fontWeight: "300" },
  options: { gap: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 70, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 5 },
  optionActive: { borderColor: c.brand, backgroundColor: c.backgroundPearl },
  number: { minWidth: 28, alignItems: "center", justifyContent: "center" },
  paper: { padding: 22, gap: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 4 },
  docTitle: { fontSize: 25, lineHeight: 31, color: c.header, fontWeight: "300" },
  section: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 16, gap: 9 },
  paragraph: { lineHeight: 22, color: c.onSurface },
}));