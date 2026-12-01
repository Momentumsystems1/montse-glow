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

export function SkinConsent({ policy, consent, adult, setConsent, setAdult }: { policy: PrivacyPolicy; consent: boolean; adult: boolean; setConsent: (v: boolean) => void; setAdult: (v: boolean) => void }) {
  const s = useStyles(); const router = useRouter();
  return <View style={s.panel} testID="skin-consent-panel">
    <Body weight="700" size={16}>Tu foto, bajo tu control.</Body>
    <Body testID="skin-consent-purpose" size={13} muted>Ona organiza tu foto y respuestas para que Montse las revise. El análisis automático puede equivocarse: no recibirás un diagnóstico ni conclusiones automáticas.</Body>
    <Body testID="skin-consent-retention" size={12} muted>Foto e informe: 30 días tras el envío. Puedes retirar tu consentimiento y eliminar el expediente activo desde Privacidad. Servicio opcional; reservar no requiere una foto.</Body>
    <Body testID="skin-consent-provider" size={12} muted>La foto se procesa con OpenAI a través de Emergent. No se comparte tu nombre con el modelo. Consulta destinatarios, transferencias y conservación de proveedores.</Body>
    <Button testID="skin-open-privacy" title="Leer la información de privacidad" variant="secondary" icon="shield" onPress={() => router.push("/privacidad")} />
    <Button testID="skin-open-terms" title="Leer términos y condiciones demo" variant="ghost" onPress={() => router.push("/condiciones")} />
    <Body testID="skin-local-photo-notice" size={12} muted>Puedes hacer tu foto al aceptar. Se mantiene en tu dispositivo hasta que decidas enviarla para comprobar su calidad.</Body>
    {!!policy.legal_name && <Body testID="skin-controller" size={12} muted>Responsable: {policy.legal_name} · {policy.contact_email}</Body>}
      <ConsentCheck id="skin-adult-consent" checked={adult} onPress={() => setAdult(!adult)}>Tengo 18 años o más, la fotografía será de mi propio rostro y he leído y acepto las condiciones de uso de esta demo.</ConsentCheck>
      <ConsentCheck id="skin-explicit-consent" checked={consent} onPress={() => setConsent(!consent)}>He leído la información y consiento expresamente el tratamiento de mi foto, respuestas y datos que puedan revelar información sobre mi piel, con la finalidad de revisión estética por Montse.</ConsentCheck>
  </View>;
}
const useStyles = makeStyles(c => ({
  panel: { ...glassCard(c), padding: 16, borderRadius: radius.lg, gap: 12 },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 48, paddingVertical: 8 },
  check: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: c.borderStrong, alignItems: "center", justifyContent: "center", marginTop: 2 },
  checked: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse }, flex: { flex: 1 },
}));