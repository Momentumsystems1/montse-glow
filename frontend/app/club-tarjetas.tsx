import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { MemberCard } from "@/src/components/member-card";
import { Body, Eyebrow, IconButton } from "@/src/components/ui";
import { makeStyles } from "@/src/theme";

export default function ClubTarjetas() {
  const { user } = useAuth(); const router = useRouter(); const inset = useSafeAreaInsets(); const s = useStyles();
  return <View style={s.root} testID="card-collection-screen"><View style={[s.header, { paddingTop: inset.top + 10 }]}><IconButton testID="card-collection-back" name="arrow-left" onPress={() => router.back()} /><Eyebrow>CLUB MONTSE JIMÉNEZ</Eyebrow><View style={{ width: 44 }} /></View><ScrollView contentContainerStyle={[s.content, { paddingBottom: inset.bottom + 36 }]}><Body style={s.title}>Cuatro acabados.{`\n`}Una misma firma.</Body><Body testID="card-collection-notice" size={13} muted>Vista de la colección para conocer sus materiales. No modifica tu nivel ni tus puntos. Toca cada tarjeta para girarla.</Body>{["Marfil", "Plata", "Oro", "Platino"].map(tier => <View key={tier} style={s.item}><Eyebrow>{tier}</Eyebrow><MemberCard testID={`preview-card-${tier.toLowerCase()}`} name={user?.name || "Nombre de la clienta"} tier={tier} points={user?.points || 0} onPromos={() => router.push(user ? "/mi-piel?tab=club" : "/login")} /></View>)}</ScrollView></View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1, backgroundColor: c.surfaceTertiary }, header: { paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 }, content: { padding: 24, gap: 22, maxWidth: 600, width: "100%", alignSelf: "center" }, title: { fontSize: 30, lineHeight: 35, fontWeight: "300", letterSpacing: -0.6 }, item: { gap: 12, paddingVertical: 12 } }));