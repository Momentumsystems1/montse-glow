import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DEMO_TERMS } from "@/src/demo-legal";
import { Body, Button, Eyebrow, IconButton, Notice } from "@/src/components/ui";
import { makeStyles } from "@/src/theme";

export default function Condiciones() {
  const router = useRouter(); const inset = useSafeAreaInsets(); const s = useStyles();
  return <View style={s.root} testID="demo-terms-screen"><View style={[s.header, { paddingTop: inset.top + 10 }]}><IconButton testID="demo-terms-back" name="arrow-left" onPress={() => router.back()} /><Eyebrow>DOCUMENTACIÓN DEMO</Eyebrow><View style={{ width: 44 }} /></View><ScrollView contentContainerStyle={[s.content, { paddingBottom: inset.bottom + 28 }]}><Body testID="demo-terms-title" style={s.title}>Términos y condiciones</Body><Notice testID="demo-terms-warning">TEXTO DEMO · Borradores para revisión. Los nombres legales y correos de ejemplo no son datos operativos ni documentos listos para firma.</Notice>{DEMO_TERMS.map((section, i) => <View key={section.title} style={s.section}><Body testID={`demo-terms-heading-${i}`} size={17} weight="600">{section.title}</Body><Body testID={`demo-terms-text-${i}`} size={14} muted>{section.text}</Body></View>)}<Button testID="demo-terms-documents" title="Ver el dossier de documentación demo" variant="secondary" icon="file-text" onPress={() => router.push("/documentos")} /><Button testID="demo-terms-privacy" title="Consultar privacidad y mis derechos" variant="secondary" icon="shield" onPress={() => router.push("/privacidad")} /></ScrollView></View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1, backgroundColor: c.surface }, header: { paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 }, content: { padding: 22, gap: 22 }, title: { fontSize: 28, lineHeight: 34, fontWeight: "400" }, section: { gap: 12, borderBottomWidth: 1, borderBottomColor: c.border, paddingBottom: 20 } }));