import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { Body, Eyebrow, PressableScale } from "@/src/components/ui";
import { OnaMascot } from "@/src/components/ona";
import { OnaSheet } from "@/src/components/ona-helper";
import { makeStyles, useTheme } from "@/src/theme";

const TOOLS = [
  { id: "skin", title: "Mi expediente", sub: "Foto y revisión de Montse", icon: "aperture", path: "/analisis" },
  { id: "scan", title: "Escanear", sub: "Entiende tus ingredientes", icon: "maximize", path: "/escaner" },
  { id: "shelf", title: "Mi neceser", sub: "Organiza tus cuidados", icon: "layers", path: "/neceser" },
  { id: "treatments", title: "Tratamientos", sub: "Encuentra tu momento", icon: "sparkles", path: "/tratamientos" },
];
export function HomeTools() {
  const s = useStyles(); const { colors: c } = useTheme(); const router = useRouter(); const [guide, setGuide] = useState(false);
  return <View style={s.root} testID="home-tools"><Eyebrow>EL CUIDADO, MÁS SENCILLO</Eyebrow><View style={s.head}><Body testID="home-tools-title" style={s.title}>{"Tu piel.\nTu propio ritual."}</Body><OnaMascot testID="home-ona-guide" size={56} onPress={() => setGuide(true)} /></View><View style={s.grid}>{TOOLS.map(t => <PressableScale key={t.id} testID={`home-quick-${t.id}`} onPress={() => router.push(t.path as any)} style={s.item}><Feather name={t.icon} size={22} color={c.header} /><Body size={14} weight="600">{t.title}</Body><Body size={11} muted>{t.sub}</Body><Feather name="arrow-right" size={14} color={c.brand} /></PressableScale>)}</View><PressableScale testID="home-guide-link" onPress={() => setGuide(true)} style={s.guide}><Body size={12}>¿Por dónde empezar? Ona te acompaña.</Body><Feather name="arrow-right" size={15} color={c.header} /></PressableScale><OnaSheet open={guide} onClose={() => setGuide(false)} /></View>;
}
const useStyles = makeStyles(c => ({ root: { padding: 16, paddingVertical: 24, gap: 16, backgroundColor: c.sectionWarm }, head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, title: { fontSize: 28, lineHeight: 32, fontWeight: "300", color: c.header, letterSpacing: -0.6 }, grid: { flexDirection: "row", flexWrap: "wrap", marginTop: 4 }, item: { width: "50%", paddingVertical: 16, paddingRight: 12, gap: 8, borderTopWidth: 1, borderTopColor: c.borderStrong }, guide: { minHeight: 44, flexDirection: "row", gap: 12, alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: c.borderStrong, paddingTop: 8 } }));