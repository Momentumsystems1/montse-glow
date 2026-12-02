import { ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PreliminaryReport } from "@/src/components/skin/preliminary-report";
import { SkinReport } from "@/src/skin";
import { Body, Button, Eyebrow } from "@/src/components/ui";
import { BrandHeader } from "@/src/components/brand-header";

const SAMPLE: SkinReport = {
  id: "visual-demo-only",
  status: "pending_review", stage: "ready", schema_version: 3,
  created_at: "2026-12-02T09:00:00Z", expires_at: "2027-01-01T09:00:00Z",
  capture_id: "visual-demo-only",
  quality: {
    score: 81, sufficient: true, threshold: 75,
    explanation: "Muestra de interfaz; cifra ficticia sin análisis de imagen.",
    guidance: [],
    criteria: {
      lighting: {score:3,reason:"Dato ficticio de ejemplo"},
      sharpness: {score:4,reason:"Dato ficticio de ejemplo"},
      framing: {score:3,reason:"Dato ficticio de ejemplo"},
      visibility: {score:3,reason:"Dato ficticio de ejemplo"},
    },
  },
  preliminary: {
    summary: "EJEMPLO DE INFORME: esta descripción muestra cómo se presentaría una observación estética preliminar. Los textos y las zonas son ficticios, no proceden de una evaluación de la modelo de esta fotografía.",
    zones_reviewed: ["Frente", "Mejillas", "Nariz", "Mentón", "Contorno de ojos"],
    face_box: {x:.21,y:.08,w:.59,h:.82},
    image_size: {w:560,h:440},
    landmarks: {
      left_eye:{x:.40,y:.42},right_eye:{x:.61,y:.42},nose_tip:{x:.51,y:.59},mouth:{x:.51,y:.75},chin:{x:.51,y:.87},
    },
    markers:[
      {category:"rojeces",x:.38,y:.61,label:"Tono · ejemplo"},
      {category:"textura",x:.63,y:.61,label:"Textura · ejemplo"},
      {category:"manchas_tono",x:.43,y:.32,label:"Tono · ejemplo"},
    ],
    observations: [
      {category:"imperfecciones",visibility:"no_evidente",level:"no_aplica",area:"Frente y mejillas (ejemplo)",evidence:"Texto ficticio: no se destacan imperfecciones en este ejemplo de informe."},
      {category:"rojeces",visibility:"visible",level:"leve",area:"Mejillas (ejemplo)",evidence:"Ejemplo de redacción: zonas con diferencias suaves de tono, pendientes de valoración."},
      {category:"ojeras",visibility:"no_valorable",level:"no_aplica",area:"Contorno de ojos",evidence:"Ejemplo de redacción: la iluminación no permite describir con seguridad esta zona."},
      {category:"manchas_tono",visibility:"visible",level:"leve",area:"Frente (ejemplo)",evidence:"Ejemplo ficticio de observación de variaciones superficiales de tono."},
      {category:"lineas",visibility:"no_evidente",level:"no_aplica",area:"Contorno de los ojos",evidence:"Ejemplo ficticio: sin líneas destacadas en la imagen de evaluación hipotética."},
      {category:"textura",visibility:"visible",level:"moderado",area:"Mejillas (ejemplo)",evidence:"Ejemplo de observación de pequeñas irregularidades de textura, sin valoración clínica."},
      {category:"brillos",visibility:"visible",level:"leve",area:"Zona T (ejemplo)",evidence:"Ejemplo ficticio de distribución del brillo superficial con esta iluminación."},
    ],
    pre_evaluation: "EJEMPLO FICTICIO: Ona podría describir variaciones de tono y textura, siempre con incertidumbre. No hemos analizado la fotografía mostrada ni determinado el tipo de piel. Montse contrastaría los hallazgos con el cuestionario y la evaluación presencial.",
    focus: ["Observación de tono", "Revisión de textura", "Valoración en cabina"],
    limitations: [
      "Esta demostración utiliza datos y coordenadas ficticias; no se ha procesado la fotografía mostrada.",
      "Una fotografía no permite determinar con fiabilidad el tipo de piel, la hidratación o la firmeza.",
      "El informe real requiere consentimiento específico, un servidor preparado y la revisión de Montse.",
    ],
  },
};

export default function PreevaluacionDemo() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return <View style={styles.root} testID="skin-demo-screen">
    <BrandHeader prefix="pre-eval" />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll,{paddingBottom:insets.bottom+50}]}>
      <View style={styles.wrap}>
        <View style={styles.hero}>
          <LinearGradient colors={["#E6F3F0","#DDEAE8","#E8E2ED"]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroInner}>
            <Eyebrow>EL CRITERIO DE MONTSE · DEMOSTRACIÓN</Eyebrow>
            <Body style={styles.title}>Tu piel merece una mirada experta.</Body>
            <Body size={14} style={styles.description}>Así se presenta la nueva preevaluación de Ona: un mapa del rostro, observaciones por zona y un informe pendiente de revisión profesional.</Body>
            <View style={styles.warning} testID="skin-demo-warning">
              <Body size={12} weight="700" style={{color:"#5F4446"}}>EJEMPLO FICTICIO · NO ES UN DIAGNÓSTICO</Body>
              <Body size={12} style={{color:"#755E5F"}}>Los valores, marcadores y conclusiones de esta pantalla son ilustrativos. No se ha analizado ninguna fotografía ni enviado información personal.</Body>
            </View>
          </View>
        </View>
        <View style={styles.report}>
          <PreliminaryReport a={SAMPLE} demoPhoto={require("../assets/montse-v1/demo-face.webp")} />
        </View>
        <Button testID="skin-demo-back" title="Volver a la experiencia" icon="arrow-left" variant="secondary" onPress={() => router.replace("/descubre")} />
        <Button testID="skin-demo-docs" title="Consultar privacidad y documentación" icon="shield" variant="secondary" onPress={() => router.push("/documentos")} />
      </View>
    </ScrollView>
  </View>;
}

const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#FFFBF7"},
 scroll:{width:"100%",maxWidth:720,alignSelf:"center",paddingHorizontal:15,paddingTop:15},
 wrap:{gap:18},
 hero:{borderRadius:18,overflow:"hidden",backgroundColor:"#DAE8E5"},
 heroInner:{padding:22,gap:12},
 title:{fontSize:28,lineHeight:34,color:"#4D3036",fontWeight:"300"},
 description:{color:"#795F60",lineHeight:21},
 warning:{borderRadius:12,padding:15,gap:7,borderWidth:1,borderColor:"rgba(255,255,255,.85)",backgroundColor:"rgba(255,255,255,.65)"},
 report:{borderRadius:14,overflow:"hidden",padding:15,backgroundColor:"#F8F3ED",borderWidth:1,borderColor:"#EADFD5"},
});
