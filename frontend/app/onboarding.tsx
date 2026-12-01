import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ASSETS={
 champagne:require("../assets/montse-v1/background-champagne.jpg"),
 blue:require("../assets/montse-v1/background-purple.jpg"),
 emerald:require("../assets/montse-v1/background-green.jpg"),
 gold:require("../assets/montse-v1/product-gold.jpg"),
 rose:require("../assets/montse-v1/product-rose.jpg"),
 aqua:require("../assets/montse-v1/product-aqua.jpg"),
 emblem:require("../assets/montse-v1/crystal-emblem.jpg"),
};
export default function Onboarding(){
 const router=useRouter(); const insets=useSafeAreaInsets(); const {width}=useWindowDimensions(); const wide=width>800;
 const preview=process.env.EXPO_PUBLIC_UI_PREVIEW==="true";
 return <ScrollView style={s.root} contentContainerStyle={[s.content,{paddingTop:insets.top+(preview?76:24),paddingBottom:insets.bottom+50}]} showsVerticalScrollIndicator={false} testID="initial-choice-screen">
  <View style={s.brandRow}>
   <Image source={ASSETS.emblem} style={s.emblem} contentFit="cover"/>
   <View><Text style={s.brand}>MONTSE JIMÉNEZ</Text><Text style={s.brandSub}>ESTÉTICA · BARCELONA</Text></View>
  </View>
  <ImageBackground source={ASSETS.champagne} style={[s.hero,wide&&s.heroWide]} imageStyle={{borderRadius:24}} resizeMode="cover">
   <LinearGradient colors={["rgba(35,17,18,.07)","rgba(31,13,20,.78)"]} style={s.heroInner}>
    <Text style={s.overlineLight}>UNA EXPERIENCIA DE BELLEZA PERSONAL</Text>
    <Text style={s.heroTitle}>La belleza de{"\n"}sentirte tú.</Text>
    <Text style={s.heroCopy}>Un cuidado que comienza escuchándote. Descubre el centro, conoce tu piel y explora nuestro universo cosmético.</Text>
    <Pressable testID="choice-center" accessibilityRole="button" onPress={()=>router.push("/diagnostico")} style={s.primary}><Text style={s.primaryText}>Descubre tu experiencia</Text><Text style={s.primaryArrow}>→</Text></Pressable>
   </LinearGradient>
  </ImageBackground>
  <View style={s.chapter}><Text style={s.chapterLabel}>ELIGE TU EXPERIENCIA</Text><Text style={s.chapterTitle}>Tu momento empieza aquí.</Text></View>
  <View style={[s.cards,wide&&s.cardsWide]}>
   <Pressable onPress={()=>router.push("/reservar")} style={[s.card,wide&&s.cardWide]} testID="choice-appointment">
    <ImageBackground source={ASSETS.rose} resizeMode="cover" style={s.cardArt} imageStyle={{borderRadius:18}}>
     <LinearGradient colors={["rgba(30,8,19,.03)","rgba(41,11,30,.86)"]} style={s.cardShade}>
      <Text style={s.cardKicker}>01 / EL CENTRO</Text><Text style={s.cardTitle}>Experiencias{"\n"}en cabina</Text>
      <Text style={s.cardBody}>Tratamientos, profesionales y propuestas de cita.</Text><Text style={s.cardLink}>Conocer el centro  →</Text>
     </LinearGradient>
    </ImageBackground>
   </Pressable>
   <Pressable onPress={()=>router.push("/(tabs)/tienda")} style={[s.card,wide&&s.cardWide]} testID="choice-shop">
    <ImageBackground source={ASSETS.gold} resizeMode="cover" style={s.cardArt} imageStyle={{borderRadius:18}}>
     <LinearGradient colors={["rgba(20,18,14,.02)","rgba(31,18,12,.87)"]} style={s.cardShade}>
      <Text style={s.cardKicker}>02 / COSMÉTICA DE AUTOR</Text><Text style={s.cardTitle}>Tienda{"\n"}inteligente</Text>
      <Text style={s.cardBody}>Descubre una colección visual y tu cuidado en casa.</Text><Text style={s.cardLink}>Explorar productos  →</Text>
     </LinearGradient>
    </ImageBackground>
   </Pressable>
  </View>
  <View style={s.ribbon}>
   <ImageBackground source={ASSETS.blue} style={s.ribbonImg} imageStyle={{borderRadius:18}}>
    <LinearGradient colors={["rgba(5,20,68,.4)","rgba(4,11,36,.82)"]} style={s.ribbonInside}>
     <View style={{flex:1}}><Text style={s.cardKicker}>03 / CONOCE TU PIEL</Text><Text style={s.ribbonTitle}>Un ritual que empieza por conocerte</Text><Text style={s.ribbonBody}>Cuestionario orientativo y valoración profesional posterior.</Text></View>
     <Pressable testID="choice-skin" onPress={()=>router.push("/diagnostico")} style={s.circle}><Text style={s.circleText}>→</Text></Pressable>
    </LinearGradient>
   </ImageBackground>
  </View>
  <View style={s.footer}><Text style={s.footerText}>MONTSÉ JIMÉNEZ · UNA EXPERIENCIA CREADA PARA TI</Text><Text style={s.disclaimer}>Las imágenes de productos son propuestas visuales de demostración.</Text></View>
 </ScrollView>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:"#FFFBF7"},
 content:{width:"100%",maxWidth:1050,alignSelf:"center",paddingHorizontal:20,gap:20},
 brandRow:{flexDirection:"row",alignItems:"center",gap:12,marginBottom:4},
 emblem:{width:54,height:54,borderRadius:27},
 brand:{fontSize:15,letterSpacing:2.5,color:"#392327",fontWeight:"600"},
 brandSub:{fontSize:9,color:"#B58C59",letterSpacing:2.2,marginTop:4},
 hero:{minHeight:390,borderRadius:24,overflow:"hidden"},
 heroWide:{minHeight:460},
 heroInner:{flex:1,justifyContent:"flex-end",padding:30,gap:14},
 overlineLight:{color:"#FFE3B3",fontSize:10,letterSpacing:2.2,fontWeight:"700"},
 heroTitle:{fontFamily:"CormorantSemi",fontSize:54,lineHeight:52,color:"#FFFFFF"},
 heroCopy:{fontSize:14,lineHeight:22,color:"#F8EBE5",maxWidth:480},
 primary:{backgroundColor:"#F8E1BC",borderRadius:6,flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingVertical:16,paddingHorizontal:19,marginTop:10,maxWidth:300},
 primaryText:{color:"#4C2B28",fontSize:14,fontWeight:"700"},
 primaryArrow:{fontSize:21,color:"#8E6238"},
 chapter:{gap:6,marginTop:14},
 chapterLabel:{fontSize:10,color:"#A77747",letterSpacing:2.2,fontWeight:"700"},
 chapterTitle:{fontFamily:"CormorantSemi",fontSize:36,color:"#39252C"},
 cards:{gap:16},
 cardsWide:{flexDirection:"row"},
 card:{flex:1,overflow:"hidden",borderRadius:18},
 cardWide:{minWidth:0},
 cardArt:{height:350},
 cardShade:{flex:1,padding:24,justifyContent:"flex-end",gap:9},
 cardKicker:{color:"#F9D8A5",letterSpacing:1.6,fontSize:10,fontWeight:"700"},
 cardTitle:{fontFamily:"CormorantSemi",fontSize:35,lineHeight:36,color:"#FFFFFF"},
 cardBody:{fontSize:12,lineHeight:19,color:"#F8ECE3",maxWidth:340},
 cardLink:{fontSize:12,fontWeight:"700",color:"#FFE6B8",marginTop:9},
 ribbon:{marginTop:3},
 ribbonImg:{minHeight:178},
 ribbonInside:{minHeight:178,padding:24,flexDirection:"row",gap:18,alignItems:"center"},
 ribbonTitle:{fontFamily:"CormorantSemi",fontSize:28,color:"#FFFFFF",marginVertical:6},
 ribbonBody:{color:"#D9E5F8",fontSize:12,lineHeight:18,maxWidth:470},
 circle:{width:48,height:48,borderRadius:24,backgroundColor:"#FFE3B4",alignItems:"center",justifyContent:"center"},
 circleText:{color:"#302438",fontSize:24},
 footer:{paddingVertical:20,alignItems:"center",gap:7},
 footerText:{fontSize:9,letterSpacing:1.5,color:"#B38458",textAlign:"center"},
 disclaimer:{fontSize:11,color:"#8B8180",textAlign:"center"},
});
