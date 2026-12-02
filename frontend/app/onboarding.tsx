import { useState } from "react";
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TEAM_PORTRAIT } from "@/src/brand-assets";
import { Consent, LegalConsent, consentDraft, consentReady } from "@/src/components/legal-consent";
import Feather from "@/src/components/icon";
import { Body, Button, Eyebrow } from "@/src/components/ui";
import { useTheme } from "@/src/theme";

// Montse Editorial: fotografía realista, tipografía editorial y márgenes amplios.
// Inspiración en jerarquía, no reproducción de las pantallas SORA.
const SLIDES = [
  {
    number: "01",
    eyebrow: "EL ESTUDIO DE TU PIEL",
    image: require("../assets/montse-v1/skin-editorial-face.webp"),
    imageAlt: "Retrato de mujer en luz natural",
    title: "Tu piel.\nMás cerca.",
    accent: "Bajo otra luz.",
    description: "Una fotografía. Un recorrido de observación visual. Y el criterio de Montse para interpretar lo importante.",
    mediaLabel: "01 / SKIN STUDIO",
    background: "#D8C2B2",
    imageFocus: "center",
  },
  {
    number: "02",
    eyebrow: "COSMÉTICA MONTSE JIMÉNEZ",
    image: require("../assets/montse-v1/product-gold.jpg"),
    imageAlt: "Sérum de cuidado Montse Jiménez con iluminación dorada",
    title: "Tu ritual.\nA tu medida.",
    accent: "Una belleza cotidiana.",
    description: "Descubre la colección, explora ingredientes y encuentra el cuidado para acompañar tu rutina.",
    mediaLabel: "02 / THE RITUAL",
    background: "#CDA77F",
    imageFocus: "center",
  },
  {
    number: "03",
    eyebrow: "EL CENTRO DE MONTSE",
    image: { uri: TEAM_PORTRAIT },
    imageAlt: "Montse junto a Raquel y Tamara",
    title: "Un equipo.\nCerca de ti.",
    accent: "Tu momento importa.",
    description: "Conoce a las profesionales, elige con quién quieres tu cita y disfruta de una atención verdaderamente personal.",
    mediaLabel: "03 / THE EXPERIENCE",
    background: "#E5C5B9",
    imageFocus: "center",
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
  const wide = width >= 800;
  const enter = () => router.replace({ pathname: "/descubre", params: { path } });
  const back = () => {
    if (legal) { router.back(); return; }
    if (index > 0) setIndex(index - 1);
    else router.replace("/welcome");
  };
  const next = () => index < SLIDES.length - 1 ? setIndex(index + 1) : enter();
  const scan = () => {
    if (Platform.OS === "web") {
      window.location.assign(window.location.pathname.startsWith("/montse-glow/editorial") ? "/montse-glow/editorial/skin-studio.html" : "/skin-studio.html");
    } else {
      Linking.openURL("https://momentum-systems-montse.vercel.app/skin-studio.html");
    }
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

  const imageHeight = wide ? Math.min(height - 155, 690) : Math.max(245, Math.min(height * 0.43, 430));
  const nextControl = <Pressable testID="onboarding-next-button" accessibilityRole="button" onPress={next} style={styles.nextButton}>
    <Body style={styles.nextText}>{index === 2 ? "Descubrir la experiencia" : "Siguiente"}</Body>
    <View style={styles.nextIcon}><Feather name="arrow-right" size={21} color="#FFFFFF"/></View>
  </Pressable>;

  return <View testID="onboarding-screen" style={styles.root}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[
      styles.scroll,
      { paddingTop: insets.top + (wide ? 23 : 10), paddingBottom: insets.bottom + (wide ? 18 : 110) },
    ]}>
      <View style={styles.contentMax}>
        <View style={styles.topBar}>
          <Pressable testID="onboarding-back" accessibilityRole="button" accessibilityLabel="Volver" onPress={back} style={styles.topButton}>
            <Feather name="arrow-left" size={19} color="#3A2D2A" />
          </Pressable>
          <View style={styles.brandWrap}>
            <Body style={styles.brand}>MONTSE JIMÉNEZ</Body>
            <Body style={styles.brandSub}>ESTÉTICA · BARCELONA</Body>
          </View>
          <Pressable testID="onboarding-skip-button" accessibilityRole="button" onPress={enter} style={styles.skipButton}>
            <Body style={styles.skipText}>SALTAR</Body>
          </Pressable>
        </View>

        <View style={[styles.editorial, wide && styles.editorialWide, wide && { height: imageHeight }]}>
          <View style={[styles.imageFrame, { height: imageHeight, backgroundColor: slide.background }, wide && styles.imageWide]}
                testID={`onboarding-image-frame-${index}`}>
            <Image key={index} testID="onboarding-story-image" source={slide.image}
              style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center"
              transition={270} accessibilityLabel={slide.imageAlt}/>
            <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
              colors={["rgba(20,12,16,0)", "rgba(35,21,24,0.12)", "rgba(24,16,16,0.53)"]}
              locations={[0,0.52,1]}/>
            <View style={styles.photoTag}>
              <Body style={styles.photoTagText}>{slide.mediaLabel}</Body>
            </View>
            <View style={styles.photoFooter}>
              <View style={styles.photoRule}/>
              <Body style={styles.photoCaption}>{slide.number} / 03  ·  MONTSE GLOW</Body>
            </View>
          </View>

          <View style={[styles.info,wide && styles.infoWide]} testID="onboarding-copy">
            <Body style={styles.eyebrow}>{slide.eyebrow}</Body>
            <Body testID="onboarding-title" style={[styles.title,wide&&styles.titleWide]}>{slide.title}</Body>
            <Body style={styles.accent}>{slide.accent}</Body>
            <View style={styles.inlineRule}/>
            <Body style={styles.description}>{slide.description}</Body>
            {index === 0 && <Pressable testID="onboarding-try-scan" accessibilityRole="button" onPress={scan} style={styles.scanLink}>
              <Feather name="aperture" size={17} color="#6D493B"/>
              <Body style={styles.scanText}>Probar el estudio visual con mi foto</Body>
              <Feather name="arrow-up-right" size={17} color="#6D493B"/>
            </Pressable>}

            <View style={styles.foot}>
              <View style={styles.progress} accessibilityLabel={`Paso ${index + 1} de 3`}>
                {SLIDES.map((_,i) => <Pressable key={i} testID={`onboarding-dot-${i}`}
                  accessibilityLabel={`Ir al paso ${i+1}`}
                  accessibilityState={{selected:index===i}} onPress={() => setIndex(i)}
                  style={[styles.progressItem,index===i&&styles.progressSelected]} />)}
                <Body style={styles.counter}>0{index+1} / 03</Body>
              </View>
              {wide && nextControl}
              <Pressable testID="onboarding-documents" accessibilityRole="button" onPress={()=>router.push("/documentos")} style={styles.docs}>
                <Feather name="shield" size={13} color="#A78C7A"/>
                <Body style={styles.docsText}>Privacidad y condiciones de la demo</Body>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
    {!wide && <View style={[styles.stickyFooter, { paddingBottom: insets.bottom + 10 }]}>
      {nextControl}
    </View>}
  </View>;
}

const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#FBF7F1"},
 stickyFooter:{position:"absolute",left:0,right:0,bottom:0,paddingHorizontal:18,paddingTop:10,backgroundColor:"rgba(251,247,241,.96)",borderTopWidth:1,borderTopColor:"#E7DBD0",zIndex:20},
 scroll:{flexGrow:1,paddingHorizontal:18},
 contentMax:{width:"100%",maxWidth:1040,alignSelf:"center",flexGrow:1},
 topBar:{minHeight:57,flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:15},
 topButton:{width:42,height:42,borderRadius:6,backgroundColor:"#FFFFFF",borderColor:"#E8DBCF",borderWidth:1,justifyContent:"center",alignItems:"center"},
 brandWrap:{alignItems:"center",flex:1},
 brand:{fontSize:12,letterSpacing:2.1,fontWeight:"600",color:"#37252B",textAlign:"center"},
 brandSub:{fontSize:9,color:"#A48A74",letterSpacing:2,marginTop:4,textAlign:"center"},
 skipButton:{minWidth:56,height:40,justifyContent:"center",alignItems:"center"},
 skipText:{fontSize:10,letterSpacing:1.6,fontWeight:"700",color:"#71554D"},
 editorial:{flexGrow:1,gap:21},
 editorialWide:{flexDirection:"row",gap:0,alignItems:"stretch",minHeight:635,maxHeight:750,backgroundColor:"#F3E9DF"},
 imageFrame:{position:"relative",width:"100%",overflow:"hidden",borderRadius:5},
 imageWide:{width:"52%",height:"100%",borderTopRightRadius:0,borderBottomRightRadius:0},
 photoTag:{position:"absolute",left:16,top:17,paddingHorizontal:10,paddingVertical:8,backgroundColor:"rgba(45,28,30,.53)",borderColor:"rgba(255,255,255,.32)",borderWidth:1},
 photoTagText:{fontSize:10,letterSpacing:1.5,color:"#FFF9F2",fontWeight:"600"},
 photoFooter:{position:"absolute",left:16,right:16,bottom:15,flexDirection:"row",alignItems:"center",gap:10},
 photoRule:{height:1,width:31,backgroundColor:"#FCE6C8"},
 photoCaption:{fontSize:10,letterSpacing:1.4,color:"#FFF8ED",fontWeight:"600"},
 info:{gap:10,paddingHorizontal:5,paddingBottom:0,flexGrow:1},
 infoWide:{width:"48%",paddingHorizontal:46,paddingVertical:40,gap:16},
 eyebrow:{color:"#966D4C",fontSize:10,letterSpacing:2.2,fontWeight:"700"},
 title:{fontSize:39,lineHeight:39.5,color:"#21191A",fontFamily:"OutfitSemi",letterSpacing:-1.9,marginTop:2},
 titleWide:{fontSize:58,lineHeight:59,letterSpacing:-2.3,marginTop:7},
 accent:{fontSize:21,lineHeight:24,color:"#9A6E51",fontFamily:"CormorantItalic"},
 inlineRule:{width:33,height:2,backgroundColor:"#B38A68",marginTop:2},
 description:{fontSize:13.6,lineHeight:20.5,color:"#7B6C66",maxWidth:500},
 scanLink:{minHeight:43,flexDirection:"row",alignItems:"center",gap:10,marginTop:3},
 scanText:{fontSize:12.5,color:"#68473D",fontWeight:"600",textDecorationLine:"underline",textDecorationColor:"#B9A18B",flexShrink:1},
 foot:{marginTop:"auto",gap:12,paddingTop:14},
 progress:{flexDirection:"row",alignItems:"center",gap:6,height:25},
 progressItem:{width:31,height:3,backgroundColor:"#DACBC0",borderRadius:2},
 progressSelected:{backgroundColor:"#5D3C3A"},
 counter:{color:"#8E7C75",fontSize:10,letterSpacing:1.2,marginLeft:"auto"},
 nextButton:{height:55,borderRadius:4,flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingLeft:20,backgroundColor:"#2C2123"},
 nextText:{color:"#FFF7EF",fontSize:14.5,fontWeight:"700"},
 nextIcon:{height:55,width:55,alignItems:"center",justifyContent:"center",borderLeftWidth:1,borderLeftColor:"rgba(255,255,255,.2)"},
 docs:{minHeight:31,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:7},
 docsText:{fontSize:10,color:"#99867B"},
 legalRoot:{flex:1,backgroundColor:"#FBF7F1"},
 legalHeader:{paddingHorizontal:17,flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingBottom:8},
 legalScroll:{padding:22,gap:19,maxWidth:650,width:"100%",alignSelf:"center"},
 legalTitle:{fontSize:30,lineHeight:37,color:"#4D3035",fontWeight:"300"},
 legalPanel:{borderRadius:12,backgroundColor:"rgba(255,255,255,.9)",padding:18,borderWidth:1,borderColor:"#EBD8C5"},
 legalLink:{minHeight:44,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9},
 guestLink:{minHeight:44,alignItems:"center",justifyContent:"center"},
});