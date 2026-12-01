import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { Body } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

export type Consent = { terms: boolean; privacy: boolean; adult: boolean; marketing: boolean };
export const EMPTY_CONSENT: Consent = { terms: false, privacy: false, adult: false, marketing: false };
// Se conserva entre el onboarding y la creación de cuenta.
export const consentDraft: { value: Consent } = { value: EMPTY_CONSENT };
export const consentReady = (c: Consent) => c.terms && c.privacy && c.adult;

function Row({ on, onToggle, testID, children }: { on: boolean; onToggle: () => void; testID: string; children: React.ReactNode }) {
  const s = useStyles(); const { colors: c } = useTheme();
  return (
    <Pressable testID={testID} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onToggle} style={s.row}>
      <View style={[s.box, on && s.boxOn]}>{on ? <Feather name="check" size={14} color={c.onSurfaceInverse} /> : null}</View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export function LegalConsent({ value, onChange }: { value: Consent; onChange: (c: Consent) => void }) {
  const router = useRouter(); const s = useStyles();
  const t = (k: keyof Consent) => () => onChange({ ...value, [k]: !value[k] });
  const all = value.terms && value.privacy && value.adult && value.marketing;
  const link = (label: string, id: string) => <Body size={13} weight="600" style={s.link} testID={id}>{label}</Body>;
  return (
    <View style={s.wrap} testID="legal-consent">
      <Row testID="consent-all" on={all} onToggle={() => onChange({ terms: !all, privacy: !all, adult: !all, marketing: !all })}>
        <Body size={14} weight="600">Aceptar todo</Body>
      </Row>
      <View style={s.divider} />
      <Row testID="consent-terms" on={value.terms} onToggle={t("terms")}>
        <Body size={13}>He leído y acepto las <Body size={13} weight="600" style={s.link}>condiciones de uso</Body> <Body size={11} muted>(obligatorio)</Body></Body>
      </Row>
      <Row testID="consent-privacy" on={value.privacy} onToggle={t("privacy")}>
        <Body size={13}>He leído la <Body size={13} weight="600" style={s.link}>política de privacidad</Body> y consiento el tratamiento de mis datos para gestionar mi cuenta y citas <Body size={11} muted>(obligatorio)</Body></Body>
      </Row>
      <Row testID="consent-adult" on={value.adult} onToggle={t("adult")}>
        <Body size={13}>Confirmo que soy mayor de 18 años <Body size={11} muted>(obligatorio)</Body></Body>
      </Row>
      <Row testID="consent-marketing" on={value.marketing} onToggle={t("marketing")}>
        <Body size={13}>Quiero recibir novedades, promociones y regalos del Club <Body size={11} muted>(opcional, puedes retirarlo cuando quieras)</Body></Body>
      </Row>
      <View style={s.docs}>
        <Pressable testID="consent-open-terms" onPress={() => router.push("/condiciones")} hitSlop={8} style={s.doc}>{link("Leer condiciones", "consent-terms-link")}</Pressable>
        <Pressable testID="consent-open-privacy" onPress={() => router.push("/privacidad")} hitSlop={8} style={s.doc}>{link("Leer privacidad", "consent-privacy-link")}</Pressable>
      </View>
      <Body size={11} muted>Las fotos de piel solo se tratan con un consentimiento específico, que te pediremos al usarlas. Textos legales en versión demo.</Body>
    </View>
  );
}

const useStyles = makeStyles(c => ({
  wrap: { gap: 16 },
  row: { flexDirection: "row", gap: 16, alignItems: "flex-start", minHeight: 44 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: c.borderStrong, alignItems: "center", justifyContent: "center", marginTop: 1, backgroundColor: c.surface },
  boxOn: { backgroundColor: c.header, borderColor: c.header },
  divider: { height: 1, backgroundColor: c.border },
  link: { textDecorationLine: "underline", color: c.header },
  docs: { flexDirection: "row", gap: 24 },
  doc: { minHeight: 44, justifyContent: "center" },
}));
