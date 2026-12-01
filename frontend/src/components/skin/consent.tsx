import { View } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { Body, Button, PressableScale } from "@/src/components/ui";
import { PrivacyPolicy } from "@/src/skin";
import { glassCard, makeStyles, radius, useTheme } from "@/src/theme";

export function ConsentCheck({ id, checked, onPress, children }: { id: string; checked: boolean; onPress: () => void; children: string }) {
  const s = useStyles(); const { colors: c } = useTheme();
  return <PressableScale testID={id} selected={checked} label={children} onPress={onPress} style={s.checkRow}>
    <View style={[s.check, checked && s.checked]}>{checked && <Feather name="check" size={15} color={c.onSurfaceInverse} />}</View>
    <Body size={13} style={s.flex}>{children}</Body>
  </PressableScale>;
}

// Consentimiento en un solo gesto: el botón «Acepto y hago mi foto» es la declaración afirmativa.
export function SkinConsent({ policy }: { policy: PrivacyPolicy }) {
  const s = useStyles(); const router = useRouter(); const { colors: c } = useTheme();
  const point = (icon: string, text: string, id: string) => <View style={s.point}><Feather name={icon as any} size={16} color={c.brand} /><Body testID={id} size={13} style={s.flex}>{text}</Body></View>;
  return <View style={s.panel} testID="skin-consent-panel">
    <Body weight="700" size={16}>Tu foto, bajo tu control.</Body>
    {point("eye", "Solo la ve Montse. Ona prepara las observaciones; no recibirás un diagnóstico automático.", "skin-consent-purpose")}
    {point("clock", `Se guarda ${policy.retention_days} días y puedes retirarla cuando quieras desde Privacidad.`, "skin-consent-retention")}
    {point("smartphone", "La foto queda en tu móvil hasta que tú decidas enviarla.", "skin-local-photo-notice")}
    <Body testID="skin-consent-statement" size={12} muted>Al pulsar «Acepto y hago mi foto» confirmas que tienes 18 años o más, que la foto es de tu rostro y que consientes expresamente el tratamiento de tu foto y respuestas para su revisión estética por Montse (art. 9.2.a RGPD). Responsable: {policy.legal_name} · {policy.contact_email}</Body>
    <View style={s.links}>
      <PressableScale testID="skin-open-privacy" onPress={() => router.push("/privacidad")} style={s.link}><Body size={12} weight="600" style={s.underline}>Privacidad</Body></PressableScale>
      <PressableScale testID="skin-open-terms" onPress={() => router.push("/condiciones")} style={s.link}><Body size={12} weight="600" style={s.underline}>Condiciones</Body></PressableScale>
    </View>
  </View>;
}
const useStyles = makeStyles(c => ({
  panel: { ...glassCard(c), padding: 16, borderRadius: radius.lg, gap: 12 },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 48, paddingVertical: 8 },
  check: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: c.borderStrong, alignItems: "center", justifyContent: "center", marginTop: 2 },
  checked: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse }, flex: { flex: 1 },
  point: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  links: { flexDirection: "row", gap: 20 }, link: { minHeight: 44, justifyContent: "center" }, underline: { textDecorationLine: "underline" },
}));