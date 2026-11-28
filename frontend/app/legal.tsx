import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { storage } from "@/src/utils/storage";

const VERSION = "2026-11-28-draft-1";
const GOLD = "#C88C49";
const INK = "#352328";
const PAPER = "#FFFCFA";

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
const documentOrder: DocumentKey[] = ["terms", "privacy", "notice"];
const subheads: Record<DocumentKey,string> = {
  terms: "Cómo funciona tu experiencia",
  privacy: "Tus datos, tus decisiones",
  notice: "Información del centro",
};
const numbering: Record<DocumentKey,string> = { terms: "01", privacy: "02", notice: "03" };

function CheckRow({ checked, title, detail, onPress, testID, optional=false }: {
  checked:boolean;title:string;detail:string;onPress:()=>void;testID:string;optional?:boolean
}) {
  return (
    <Pressable testID={testID} accessibilityRole="checkbox" accessibilityState={{checked}} onPress={onPress} style={styles.checkRow}>
      <View style={[styles.checkbox, checked && styles.checkboxOn]}>
        {checked ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <View style={{flex:1,gap:3}}>
        <Text style={styles.checkTitle}>{title}</Text>
        <Text style={styles.checkDetail}>{detail}</Text>
      </View>
      {optional ? <Text style={styles.optional}>OPCIONAL</Text> : null}
    </Pressable>
  );
}

export default function Legal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const [document,setDocument] = useState<DocumentKey|null>(null);
  const [terms,setTerms] = useState(false);
  const [informed,setInformed] = useState(false);
  const [marketing,setMarketing] = useState(false);
  const [saving,setSaving] = useState(false);
  const canContinue=terms&&informed&&!saving;
  const narrow = width < 410;

  const continueToApp=async()=>{
    if(!canContinue)return;
    setSaving(true);
    const saved=await storage.setItem("montse_legal_ack_v1",JSON.stringify({
      version:VERSION,acceptedAt:new Date().toISOString(),
      termsAccepted:true,privacyInformationAcknowledged:true,
      marketingConsent:marketing,source:"onboarding"
    }));
    setSaving(false);
    if(!saved){Alert.alert("No se ha podido guardar","Vuelve a intentarlo para continuar.");return;}
    router.replace("/onboarding");
  };

  return (
    <View style={styles.root} testID="legal-screen">
      <LinearGradient colors={["#251316","#411E26","#1B1012"]} style={StyleSheet.absoluteFill}/>
      <View style={[styles.stage,{paddingTop:insets.top+12,paddingBottom:Math.max(insets.bottom,12)+12}]}>
        <View style={styles.brandLine}>
          <View style={styles.brandMark}><Text style={styles.brandSymbol}>✧</Text></View>
          <View style={{flex:1}}>
            <Text style={styles.brandName}>MONTSE JIMÉNEZ</Text>
            <Text style={styles.brandCaption}>ESTÉTICA · BARCELONA</Text>
          </View>
          <Text style={styles.step}>01 / 02</Text>
        </View>

        <View style={styles.paper}>
          <ScrollView style={styles.scroll} contentContainerStyle={[styles.content,{paddingHorizontal:narrow?21:29}]} showsVerticalScrollIndicator={false}>
            <View style={styles.goldRule}/>
            <Text style={styles.kicker}>BIENVENIDA A TU ESPACIO</Text>
            <Text style={styles.headline}>Tu confianza,{"\n"}nuestro compromiso.</Text>
            <Text style={styles.intro}>Una experiencia personal empieza con claridad. Conoce cómo cuidamos tu información antes de continuar.</Text>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Documentación legal</Text>
              <Text style={styles.sectionMeta}>3 DOCUMENTOS</Text>
            </View>

            <View style={styles.docPanel}>
              {documentOrder.map((key,i)=>(
                <View key={key} style={[styles.docRow,i>0&&styles.docDivider]}>
                  <Pressable accessibilityRole="button" accessibilityState={{expanded:document===key}} testID={`legal-open-${key}`} onPress={()=>setDocument(document===key?null:key)} style={styles.docTrigger}>
                    <Text style={styles.docNumber}>{numbering[key]}</Text>
                    <View style={{flex:1,gap:3}}>
                      <Text style={styles.docTitle}>{DOCUMENTS[key].title}</Text>
                      <Text style={styles.docSubtitle}>{subheads[key]}</Text>
                    </View>
                    <View style={styles.expandCircle}><Text style={styles.expand}>{document===key?"−":"+"}</Text></View>
                  </Pressable>
                  {document===key ? (
                    <View style={styles.docBody}>
                      {DOCUMENTS[key].paragraphs.map((p,i)=><Text key={i} style={styles.paragraph}>{p}</Text>)}
                    </View>
                  ):null}
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Antes de continuar</Text>
            <View style={styles.acceptPanel}>
              <CheckRow testID="legal-accept-terms" checked={terms} onPress={()=>setTerms(!terms)}
                title="Acepto las Condiciones de uso" detail="He podido consultar el documento completo."/>
              <View style={styles.acceptDivider}/>
              <CheckRow testID="legal-ack-privacy" checked={informed} onPress={()=>setInformed(!informed)}
                title="He leído la Política de privacidad y el Aviso legal"
                detail="Confirmo haber recibido la información. No es un consentimiento general para tratar mis datos."/>
              <View style={styles.acceptDivider}/>
              <CheckRow testID="legal-optin-marketing" checked={marketing} onPress={()=>setMarketing(!marketing)} optional
                title="Quiero recibir novedades"
                detail="Ofertas y comunicaciones comerciales. Puedo retirar este consentimiento."/>
            </View>
            <Text style={styles.footnote}>Las fotografías, la cámara y los datos especialmente sensibles necesitarán permisos o consentimientos específicos cuando corresponda.</Text>
            <Text style={styles.draft}>Documentación provisional, pendiente de completar y validar antes del lanzamiento comercial.</Text>
          </ScrollView>

          <View style={[styles.footer,{paddingHorizontal:narrow?21:29}]}>
            <Pressable testID="legal-continue" accessibilityRole="button" accessibilityState={{disabled:!canContinue}}
              disabled={!canContinue} onPress={continueToApp} style={[styles.cta,!canContinue&&styles.ctaDisabled]}>
              <LinearGradient colors={canContinue?["#FFE4AA","#D9A15E","#F6D6A0"]:["#E5D8CD","#C5B9B0"]} start={{x:0,y:0}} end={{x:1,y:0.7}} style={styles.ctaGradient}>
                <Text style={styles.ctaText}>{saving?"Guardando…":"Aceptar y continuar"}</Text>
                <Text style={styles.ctaArrow}>→</Text>
              </LinearGradient>
            </Pressable>
            <Pressable testID="legal-back" onPress={()=>router.replace("/welcome")} style={styles.back}>
              <Text style={styles.backText}>Volver a la bienvenida</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:"#231315"},
  stage:{flex:1,width:"100%",maxWidth:540,alignSelf:"center"},
  brandLine:{height:74,flexDirection:"row",alignItems:"center",paddingHorizontal:27,gap:14},
  brandMark:{width:39,height:39,borderRadius:20,borderWidth:1,borderColor:"#EFC386",alignItems:"center",justifyContent:"center",backgroundColor:"#5E362D"},
  brandSymbol:{fontSize:29,color:"#F5C47B",lineHeight:33},
  brandName:{fontSize:13,letterSpacing:2.2,fontWeight:"500",color:"#FFF8EF"},
  brandCaption:{fontSize:9,letterSpacing:2.1,marginTop:4,color:"#E5B47B"},
  step:{fontSize:11,color:"#D8A96F",letterSpacing:1.6},
  paper:{flex:1,overflow:"hidden",backgroundColor:PAPER,borderTopLeftRadius:26,borderTopRightRadius:26,borderBottomLeftRadius:20,borderBottomRightRadius:20},
  scroll:{flex:1},
  content:{paddingTop:28,paddingBottom:18},
  goldRule:{height:3,width:42,borderRadius:2,backgroundColor:"#D9A15E",marginBottom:15},
  kicker:{fontSize:10,letterSpacing:2.2,fontWeight:"700",color:"#AF7B4A"},
  headline:{fontFamily:"CormorantSemi",fontSize:37,lineHeight:39,color:INK,marginTop:10,letterSpacing:-.4},
  intro:{fontSize:14,lineHeight:22,color:"#78666A",marginTop:11,marginBottom:25,maxWidth:420},
  sectionHeading:{flexDirection:"row",alignItems:"baseline",justifyContent:"space-between",marginBottom:10},
  sectionTitle:{fontFamily:"CormorantSemi",fontSize:24,lineHeight:27,color:INK,marginBottom:11},
  sectionMeta:{fontSize:9,letterSpacing:1.3,color:"#AA8F83"},
  docPanel:{borderWidth:1,borderColor:"#EDE0D5",borderRadius:17,backgroundColor:"#FFFFFF",marginBottom:24,overflow:"hidden"},
  docRow:{backgroundColor:"#FFFFFF"},
  docDivider:{borderTopWidth:1,borderColor:"#F0E9E3"},
  docTrigger:{minHeight:69,flexDirection:"row",alignItems:"center",paddingHorizontal:14,gap:13},
  docNumber:{fontSize:11,fontWeight:"700",color:"#C29769",width:19},
  docTitle:{fontSize:14,fontWeight:"600",color:INK},
  docSubtitle:{fontSize:11,color:"#9C8784"},
  expandCircle:{width:28,height:28,borderRadius:14,backgroundColor:"#F9F1E9",alignItems:"center",justifyContent:"center"},
  expand:{fontSize:19,lineHeight:25,color:"#B37B46"},
  docBody:{paddingHorizontal:22,paddingBottom:17,paddingTop:3,gap:11},
  paragraph:{fontSize:12.5,lineHeight:19.5,color:"#594C50"},
  acceptPanel:{borderWidth:1,borderColor:"#EDE0D5",borderRadius:17,overflow:"hidden",backgroundColor:"#FFFFFF"},
  acceptDivider:{height:1,backgroundColor:"#F1E8E1",marginLeft:49},
  checkRow:{flexDirection:"row",alignItems:"flex-start",paddingVertical:16,paddingHorizontal:14,gap:13},
  checkbox:{width:23,height:23,borderRadius:6,borderWidth:1.5,borderColor:"#C69B6D",marginTop:2,alignItems:"center",justifyContent:"center"},
  checkboxOn:{backgroundColor:"#A97040",borderColor:"#A97040"},
  tick:{color:"#FFFFFF",fontSize:15,fontWeight:"700"},
  checkTitle:{fontSize:13,color:INK,fontWeight:"600",lineHeight:18},
  checkDetail:{fontSize:11.5,color:"#8E7C7A",lineHeight:17},
  optional:{fontSize:8,color:"#BB8E64",letterSpacing:.5,marginTop:5},
  footnote:{fontSize:11.5,color:"#847678",lineHeight:18,marginTop:14},
  draft:{fontSize:10.5,color:"#A79085",lineHeight:16,marginTop:9},
  footer:{paddingVertical:12,borderTopWidth:1,borderColor:"#EEE1D8",backgroundColor:PAPER},
  cta:{height:52,borderRadius:13,overflow:"hidden"},
  ctaDisabled:{opacity:.64},
  ctaGradient:{flex:1,alignItems:"center",justifyContent:"center",flexDirection:"row",gap:12},
  ctaText:{fontSize:15,fontWeight:"700",color:"#402727"},
  ctaArrow:{fontSize:23,color:"#50322B",lineHeight:25},
  back:{alignItems:"center",paddingTop:12,paddingBottom:2},
  backText:{fontSize:12,color:"#8C6E67"}
});