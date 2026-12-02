import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TEAM_PORTRAIT } from "@/src/brand-assets";
import { Consent, LegalConsent, consentDraft, consentReady } from "@/src/components/legal-consent";
import Feather from "@/src/components/icon";
import { Body, Button, Eyebrow } from "@/src/components/ui";
import { useTheme } from "@/src/theme";

const SLIDES = [
  {
    image: { uri: TEAM_PORTRAIT },
    backdrop: ["#F5DFD5", "#F5E9E2", "#DFC0B9"] as const,
    caption: "01 / LAS PERSONAS",
    title: "En las mejores manos.",
    italic: "Siempre cerca.",
    description: "Conoce a Montse y su equipo. Elige a la profesional que te acompañará en cada tratamiento.",
    imageLabel: "Montse con su equipo profesional, imagen de presentación",
  },
  {
    image: require("../assets/montse-v1/product-gold.jpg"),
    backdrop: ["#F7E5CB", "#EEE4D6", "#D5B18B"] as const,
    caption: "02 / TU RITUAL",
    title: "Un cuidado personal.",
    italic: "También en casa.",
    description: "Descubre la cosmética Montse Jiménez y una selección de productos para tu rutina diaria.",
    imageLabel: "Sérum de Montse Jiménez con luz dorada",
  },
  {
    image: require("../assets/montse-v1/crystal-emblem.jpg"),
    backdrop: ["#DFEDE9", "#F2F4EC", "#DDD5C5"] as const,
    caption: "03 / TU TIEMPO",
    title: "Tu momento importa.",
    italic: "Tú tienes la última palabra.",
    description: "La agenda propone horarios. El centro revisa cada solicitud y tú confirmas antes de cerrar una cita.",
    imageLabel: "Emblema geométrico dorado de Montse Jiménez",
  },
] as const;

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { colors } = useTheme();
  const { path = "centro", step } = useLocalSearchParams<{ path?: string; step?: string }>();
  const [index, setIndex] = useState(0);
  const [consent, setConsent] = useState<Consent>(consentDraft.value);
  const legal = step === "legal";
  const slide = SLIDES[index];

  const enter = () => router.replace({ pathname: "/descubre", params: { path } });
  const back = () => {
    if (legal) { router.back(); return; }
    if (index > 0) setIndex(index - 1);
    else router.replace("/welcome");
  };
  const next = () => {
    if (index < SLIDES.length - 1) setIndex(index + 1);
    else enter();
  };

  if (legal) return <View style={[styles.legalRoot, { paddingTop: insets.top + 10 }]} testID="onboarding-legal">
    <View style={styles.legalHeader}>
      <Pressable testID="onboarding-back" onPress={back} style={styles.topButton}><Feather name="arrow-left" size={19} color={colors.header} /></Pressable>
      <Body style={styles.brand}>MONTSE JIMÉNEZ</Body>
      <View style={styles.topButton} />
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.legalScroll,{paddingBottom:insets.bottom+30}]}>
      <Eyebrow>CREA TU ESPACIO PERSONAL</Eyebrow>
      <Body testID="onboarding-title" style={styles.legalTitle}>Tus acuerdos, claros y a tu medida.</Body>
      <Body muted size={14}>Antes de crear una cuenta, revisa las condiciones. La publicidad es opcional; las fotografías requieren una autorización específica posterior.</Body>
      <View style={styles.legalPanel}><LegalConsent value={consent} onChange={setConsent} /></View>
      <Pressable testID="onboarding-demo-documents" onPress={() => router.push("/documentos")} style={styles.legalLink}>
        <Feather name="file-text" size={18} color="#93683F" /><Body size={13} weight="600">Consultar documentos de la demo</Body><Feather name="arrow-right" size={16} color="#93683F" />
      </Pressable>
      <Button testID="onboarding-accept-button" title="Aceptar y crear mi cuenta" icon="arrow-right" disabled={!consentReady(consent)} onPress={() => { consentDraft.value = consent; router.push("/register"); }} />
      <Pressable testID="onboarding-guest" style={styles.guestLink} onPress={enter}><Body size={13} muted>Seguir explorando sin cuenta →</Body></Pressable>
    </ScrollView>
  </View>;

  const imageHeight = Math.max(255, Math.min(height * 0.46, width >= 800 ? 520 : 410));
  return <View style={styles.root} testID="onboarding-screen">
    <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
      colors={slide.backdrop as unknown as [string,string,string]}
      start={{x:0,y:0}} end={{x:1,y:1}} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[
      styles.scroll,
      { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 25 },
    ]}>
      <View style={styles.contentMax}>
        <View style={styles.topBar}>
          <Pressable testID="onboarding-back" accessibilityRole="button" accessibilityLabel="Volver" onPress={back} style={styles.topButton}>
            <Feather name="arrow-left" size={20} color="#5F4141" />
          </Pressable>
          <View style={styles.brandWrap}>
            <Body style={styles.brand}>MONTSE JIMÉNEZ</Body>
            <Body style={styles.brandSub}>ESTÉTICA · BARCELONA</Body>
          </View>
          <Pressable testID="onboarding-skip-button" accessibilityRole="button" onPress={enter} style={styles.skipButton}><Body size={12} weight="600" style={{color:"#744D4A"}}>Saltar</Body></Pressable>
        </View>

        <View style={styles.progress} accessibilityLabel={`Paso ${index+1} de 3`}>
          {SLIDES.map((_,i) => <View key={i} style={[styles.progressBar,i<=index&&styles.progressOn]} />)}
        </View>

        <View style={[styles.imageFrame,{height:imageHeight}]} testID={`onboarding-image-frame-${index}`}>
          <Image key={index} testID="onboarding-story-image" source={slide.image}
            style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center"
            transition={260} accessibilityLabel={slide.imageLabel}/>
          <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
            colors={["rgba(40,22,25,0)", "rgba(45,28,30,0.04)", "rgba(45,23,29,0.20)"]}
            locations={[0,0.5,1]} />
          <View style={styles.imageIndex}><Body style={styles.imageIndexText}>0{index+1} / 03</Body></View>
        </View>

        <View style={styles.copyCard}>
          <BlurView intensity={28} tint="light" pointerEvents="none" style={StyleSheet.absoluteFill}/>
          <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
            colors={["rgba(255,255,255,0.82)", "rgba(255,252,247,0.66)"]} />
          <View style={styles.copyInner} testID="onboarding-copy">
            <Body style={styles.eyebrow}>{slide.caption}</Body>
            <Body testID="onboarding-title" style={styles.title}>{slide.title}</Body>
            <Body style={styles.italic}>{slide.italic}</Body>
            <Body style={styles.description}>{slide.description}</Body>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.indicators}>
            {SLIDES.map((_,i)=><Pressable key={i} testID={`onboarding-dot-${i}`}
              accessibilityLabel={`Ir al paso ${i+1}`}
              accessibilityState={{selected:i===index}} onPress={()=>setIndex(i)}
              style={[styles.indicator,i===index&&styles.indicatorActive]} />)}
          </View>
          <Pressable testID="onboarding-next-button" accessibilityRole="button"
            onPress={next} style={styles.cta}>
            <Body style={styles.ctaText}>{index === 2 ? "Descubrir la experiencia" : "Continuar"}</Body>
            <Feather name="arrow-right" size={19} color="#FFF8ED" />
          </Pressable>
          <Pressable testID="onboarding-documents" accessibilityRole="button" onPress={()=>router.push("/documentos")} style={styles.documents}>
            <Feather name="shield" size={14} color="#8F6B62"/>
            <Body style={styles.documentsText}>Documentación y privacidad de la demo</Body>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
 root:{flex:1,backgroundColor:"#FAF3EA"},
 scroll:{flexGrow:1,paddingHorizontal:18},
 contentMax:{width:"100%",maxWidth:650,alignSelf:"center",flexGrow:1},
 topBar:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",minHeight:50,gap:12},
 topButton:{width:44,height:44,borderRadius:14,backgroundColor:"rgba(255,255,255,.62)",borderColor:"rgba(255,255,255,.85)",borderWidth:1,justifyContent:"center",alignItems:"center"},
 brandWrap:{alignItems:"center",flex:1},
 brand:{fontSize:12,letterSpacing:2,color:"#54343B",fontWeight:"600",textAlign:"center"},
 brandSub:{fontSize:9,color:"#9A7759",letterSpacing:2.1,marginTop:3,textAlign:"center"},
 skipButton:{minWidth:58,height:44,borderRadius:14,alignItems:"center",justifyContent:"center",backgroundColor:"rgba(255,255,255,.49)",borderColor:"rgba(255,255,255,.72)",borderWidth:1},
 progress:{flexDirection:"row",gap:6,marginTop:16,marginBottom:15},
 progressBar:{flex:1,height:3,borderRadius:4,backgroundColor:"rgba(117,81,73,.18)"},
 progressOn:{backgroundColor:"#986F49"},
 imageFrame:{position:"relative",overflow:"hidden",borderRadius:20,backgroundColor:"#DFB5A2",borderColor:"rgba(255,255,255,.76)",borderWidth:1},
 imageIndex:{position:"absolute",top:15,right:15,backgroundColor:"rgba(66,31,34,.5)",paddingHorizontal:11,paddingVertical:7,borderRadius:20,borderWidth:1,borderColor:"rgba(255,255,255,.35)"},
 imageIndexText:{fontSize:10,letterSpacing:1.6,color:"#FFF6E9",fontWeight:"600"},
 copyCard:{position:"relative",overflow:"hidden",borderRadius:19,borderWidth:1,borderColor:"rgba(255,255,255,.88)",backgroundColor:"rgba(255,255,255,.66)",marginHorizontal:10,marginTop:-30,boxShadow:"0 10px 24px rgba(67,36,29,.10)"},
 copyInner:{paddingHorizontal:19,paddingVertical:17,gap:5},
 eyebrow:{color:"#A1764D",fontSize:10,fontWeight:"700",letterSpacing:2},
 title:{fontSize:27,lineHeight:32,color:"#4D3035",fontWeight:"300",letterSpacing:-.6,marginTop:2},
 italic:{fontSize:26,lineHeight:31,color:"#A27346",fontFamily:"CormorantItalic"},
 description:{fontSize:13,lineHeight:19,color:"#74635F",marginTop:7},
 footer:{paddingTop:17,marginTop:"auto",gap:13},
 indicators:{flexDirection:"row",alignItems:"center",gap:7,paddingLeft:3},
 indicator:{width:8,height:8,backgroundColor:"rgba(118,84,70,.30)",borderRadius:6},
 indicatorActive:{width:29,backgroundColor:"#9F7349"},
 cta:{height:55,backgroundColor:"#522A38",borderRadius:12,paddingHorizontal:21,flexDirection:"row",alignItems:"center",justifyContent:"space-between",boxShadow:"0 9px 18px rgba(80,39,47,.16)"},
 ctaText:{fontSize:15,color:"#FFF7EA",fontWeight:"600"},
 documents:{minHeight:38,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8},
 documentsText:{fontSize:11,color:"#8E6C63",textDecorationLine:"underline"},
 legalRoot:{flex:1,backgroundColor:"#FBF5EE"},
 legalHeader:{paddingHorizontal:17,flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingBottom:8},
 legalScroll:{padding:22,gap:19,maxWidth:650,width:"100%",alignSelf:"center"},
 legalTitle:{fontSize:30,lineHeight:37,color:"#4D3035",fontWeight:"300"},
 legalPanel:{borderRadius:18,backgroundColor:"rgba(255,255,255,.85)",padding:18,borderWidth:1,borderColor:"#EBD8C5"},
 legalLink:{minHeight:44,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9},
 guestLink:{minHeight:44,alignItems:"center",justifyContent:"center"},
});
