import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { storage } from "@/src/utils/storage";

const VERSION = "2026-11-28-draft-1";
const GOLD = "#B98B61";
const INK = "#35292A";
const PAPER = "#FBF7F2";

const DOCUMENTS = {
  terms: {
    title: "Condiciones de uso",
    paragraphs: [
      "Montse Jiménez es una aplicación de acompañamiento estético: información sobre tratamientos y productos, orientación cosmética, gestión de citas y cuenta de cliente. La disponibilidad de cada función puede variar durante el desarrollo.",
      "Las recomendaciones de cuidado y las respuestas de la asistente digital son orientativas. No constituyen diagnóstico médico, prescripción ni sustituyen la evaluación de un profesional sanitario. Ante síntomas, lesiones o reacciones, consulta a un profesional de salud.",
      "El usuario debe proporcionar información veraz, mantener protegidas sus credenciales y utilizar el servicio lícitamente. No está permitido acceder a cuentas ajenas ni difundir contenido ilícito.",
      "Antes de confirmar una reserva o compra se mostrarán, cuando corresponda, el precio total, impuestos, condiciones de cancelación, medios de pago y condiciones específicas de contratación. La mera aceptación de este documento no supone comprar ni reservar un servicio.",
      "El usuario puede solicitar la eliminación de su cuenta y sus datos, con las limitaciones legales aplicables. Los derechos de consumidores y usuarios reconocidos por la legislación española no quedan limitados por estas condiciones.",
      "Este texto es una versión de preparación. Antes de publicar comercialmente deben incorporarse la identidad legal y fiscal del prestador, domicilio, contacto, condiciones reales de venta/reserva y procedimiento de reclamaciones."
    ]
  },
  privacy: {
    title: "Política de privacidad",
    paragraphs: [
      "Responsable: titular legal del centro Montse Jiménez Estética y Micropigmentación (identidad jurídica, NIF, domicilio y correo de privacidad pendientes de confirmar antes de publicación).",
      "Datos tratados según las funciones utilizadas: identificación y contacto para la cuenta; respuestas voluntarias sobre necesidades cosméticas para personalizar recomendaciones; reservas y comunicaciones transaccionales; fotografías únicamente cuando el usuario decide aportarlas; datos técnicos indispensables para seguridad y funcionamiento.",
      "Finalidades y bases jurídicas: creación y gestión de cuenta y prestación del servicio (ejecución contractual); seguridad y obligaciones legales (interés legítimo u obligación legal, según proceda); comunicaciones comerciales (consentimiento opcional); uso de fotografías para análisis estético y cualquier dato de salud o especialmente sensible (consentimiento explícito separado antes de recogerlos).",
      "No se activará el uso de fotografías, cámara, ubicación ni notificaciones por aceptar estas condiciones: se solicitarán los permisos y las autorizaciones específicas cuando sean necesarios. Las recomendaciones cosméticas no equivalen a diagnóstico clínico.",
      "Se deberá identificar a los proveedores con acceso a datos, sus funciones, las transferencias internacionales si existen, las medidas de seguridad y los plazos concretos de conservación antes del lanzamiento. No afirmamos aquí que exista una transferencia ni que no exista.",
      "La persona usuaria puede ejercer acceso, rectificación, supresión, oposición, limitación y portabilidad cuando proceda, retirar consentimientos y reclamar ante la Agencia Española de Protección de Datos (aepd.es). El contacto efectivo para ejercer estos derechos está pendiente de completar.",
      "Si la base jurídica de un tratamiento es el consentimiento de un menor de 14 años, en España se requiere el de sus representantes legales. La aplicación no debe recoger datos de menores sin un mecanismo adecuado."
    ]
  },
  notice: {
    title: "Aviso legal",
    paragraphs: [
      "Servicio digital de Montse Jiménez Estética y Micropigmentación, Barcelona, España.",
      "Antes de la publicación debe completarse la identificación exigida por el artículo 10 de la LSSI: nombre o denominación del titular, NIF, domicilio y medio de contacto directo, entre otros datos que resulten aplicables.",
      "Los contenidos, textos, fotografías, nombres y elementos gráficos pertenecen a sus titulares. No se autoriza su reproducción comercial sin el permiso correspondiente.",
      "Los enlaces y contenidos de terceros pueden estar sometidos a sus propias políticas. Las compras y reservas, cuando se habiliten, mostrarán sus condiciones específicas antes de finalizar la operación."
    ]
  }
} as const;

type DocumentKey = keyof typeof DOCUMENTS;
function CheckRow({ checked, label, onPress, testID }: { checked: boolean; label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} testID={testID} onPress={onPress} style={styles.checkRow}>
      <View style={[styles.checkbox, checked && styles.checkboxOn]}>{checked ? <Text style={styles.tick}>✓</Text> : null}</View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export default function Legal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [document, setDocument] = useState<DocumentKey | null>(null);
  const [terms, setTerms] = useState(false);
  const [informed, setInformed] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [saving, setSaving] = useState(false);
  const canContinue = terms && informed && !saving;

  const continueToApp = async () => {
    if (!canContinue) return;
    setSaving(true);
    const saved = await storage.setItem("montse_legal_ack_v1", JSON.stringify({
      version: VERSION,
      acceptedAt: new Date().toISOString(),
      termsAccepted: true,
      privacyInformationAcknowledged: true,
      marketingConsent: marketing,
      source: "onboarding"
    }));
    setSaving(false);
    if (!saved) {
      Alert.alert("No se ha podido guardar", "Vuelve a intentarlo para continuar.");
      return;
    }
    router.replace("/onboarding");
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 16 }]} testID="legal-screen">
      <View style={styles.header}>
        <Text style={styles.brand}>MONTSE JIMÉNEZ</Text>
        <Text style={styles.headline}>Tu confianza,{"\n"}nuestro compromiso.</Text>
        <Text style={styles.intro}>Antes de comenzar, conoce cómo funciona la aplicación y cómo tratamos tu información.</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollInner} showsVerticalScrollIndicator={false}>
        {(["terms", "privacy", "notice"] as DocumentKey[]).map((key) => (
          <View key={key} style={styles.document}>
            <Pressable onPress={() => setDocument(document === key ? null : key)} accessibilityRole="button" testID={`legal-open-${key}`} style={styles.documentHead}>
              <Text style={styles.documentTitle}>{DOCUMENTS[key].title}</Text>
              <Text style={styles.chevron}>{document === key ? "−" : "+"}</Text>
            </Pressable>
            {document === key ? <View style={styles.documentBody}>{DOCUMENTS[key].paragraphs.map((p, i) => <Text style={styles.paragraph} key={i}>{p}</Text>)}</View> : null}
          </View>
        ))}
        <Text style={styles.note}>Documentación provisional para revisión jurídica y validación del titular antes del lanzamiento comercial.</Text>
        <View style={styles.checks}>
          <CheckRow testID="legal-accept-terms" checked={terms} onPress={() => setTerms(!terms)} label="He leído y acepto las Condiciones de uso. (Obligatorio)" />
          <CheckRow testID="legal-ack-privacy" checked={informed} onPress={() => setInformed(!informed)} label="He leído la Política de privacidad y el Aviso legal. (Obligatorio: confirmación de información, no consentimiento general)" />
          <CheckRow testID="legal-optin-marketing" checked={marketing} onPress={() => setMarketing(!marketing)} label="Quiero recibir novedades, ofertas y comunicaciones comerciales. (Opcional; puedo retirar mi consentimiento)" />
        </View>
        <Text style={styles.small}>Para analizar fotografías de piel o utilizar datos especialmente sensibles se solicitará un consentimiento explícito independiente antes de activarlos.</Text>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) + 10 }]}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canContinue }} disabled={!canContinue} testID="legal-continue" onPress={continueToApp} style={[styles.button, !canContinue && styles.buttonOff]}>
          <Text style={styles.buttonText}>{saving ? "Guardando..." : "He leído y acepto · Continuar"}</Text>
        </Pressable>
        <Pressable onPress={() => router.replace("/welcome")} style={styles.back}><Text style={styles.backText}>Volver</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PAPER },
  header: { paddingHorizontal: 26, paddingBottom: 18 },
  brand: { color: GOLD, letterSpacing: 2.4, fontSize: 12, fontWeight: "700" },
  headline: { color: INK, fontSize: 34, lineHeight: 39, fontFamily: "CormorantSemi", marginTop: 12 },
  intro: { fontSize: 14, lineHeight: 21, color: "#726363", marginTop: 10 },
  scroll: { flex: 1 },
  scrollInner: { paddingHorizontal: 26, paddingBottom: 20 },
  document: { borderBottomWidth: 1, borderColor: "#E6DDD4" },
  documentHead: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  documentTitle: { fontSize: 16, color: INK, fontWeight: "600" },
  chevron: { fontSize: 24, color: GOLD },
  documentBody: { paddingBottom: 16, gap: 12 },
  paragraph: { color: "#5B5151", fontSize: 13, lineHeight: 20 },
  note: { color: "#876D58", fontSize: 12, lineHeight: 18, marginTop: 15 },
  checks: { marginTop: 20, gap: 16 },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  checkbox: { width: 23, height: 23, borderWidth: 1.5, borderColor: GOLD, borderRadius: 5, justifyContent: "center", alignItems: "center", marginTop: 1 },
  checkboxOn: { backgroundColor: GOLD },
  tick: { color: "#fff", fontWeight: "800", fontSize: 15 },
  checkLabel: { flex: 1, color: INK, fontSize: 13, lineHeight: 19 },
  small: { color: "#726363", fontSize: 12, lineHeight: 18, marginTop: 18 },
  footer: { paddingHorizontal: 26, paddingTop: 12, borderTopWidth: 1, borderColor: "#E9E0D9", backgroundColor: PAPER },
  button: { backgroundColor: "#493337", height: 55, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  buttonOff: { opacity: 0.4 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  back: { alignItems: "center", paddingTop: 12 },
  backText: { color: "#856D63", fontSize: 13 }
});
