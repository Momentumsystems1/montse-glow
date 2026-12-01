import { ImageBackground, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Onboarding() {
 const router = useRouter();
 const insets = useSafeAreaInsets();
 return <ScrollView style={s.root} contentContainerStyle={[s.content,{paddingTop:insets.top+34,paddingBottom:insets.bottom+35}]} testID="initial-choice-screen">
  <Image source={require("../assets/montse-v1/crystal-emblem.jpg")} style={s.emblem} resizeMode="cover" />
  <Text style={s.overline}>MONTSE JIMÉNEZ · BARCELONA</Text>
  <Text style={s.title}>Un universo{"\n"}para cuidarte.</Text>
  <Text style={s.subtitle}>¿Qué te gustaría hacer hoy?</Text>
  <Pressable testID="choice-center" accessibilityRole="button" onPress={()=>router.push("/diagnostico")} style={s.card}>
   <ImageBackground source={require("../assets/montse-v1/background-champagne.jpg")} resizeMode="cover" style={s.image} imageStyle={{borderRadius:22}}>
    <LinearGradient colors={["rgba(37,13,28,0.12)","rgba(35,12,24,0.86)"]} style={s.overlay}>
     <Text style={s.cardKicker}>01 / EXPERIENCIA PERSONAL</Text><Text style={s.cardTitle}>Ir al centro</Text>
     <Text style={s.cardCopy}>Conoce tus necesidades y solicita una valoración profesional.</Text>
     <Text style={s.arrow}>Descubrir  →</Text>
    </LinearGradient>
   </ImageBackground>
  </Pressable>
  <Pressable testID="choice-shop" accessibilityRole="button" onPress={()=>router.push("/register?next=tienda")} style={s.card}>
   <ImageBackground source={require("../assets/montse-v1/product-green.jpg")} resizeMode="cover" style={s.image} imageStyle={{borderRadius:22}}><LinearGradient colors={["rgba(17,44,41,0.07)","rgba(8,38,34,.84)"]} style={[s.overlay,s.store]}>
    <Text style={s.cardKicker}>02 / COSMÉTICA DE AUTOR</Text><Text style={s.cardTitle}>Tienda inteligente</Text>
    <Text style={s.cardCopy}>Explora los productos y el acompañamiento de Ona.</Text>
    <Text style={s.arrow}>Entrar en la tienda  →</Text>
   </LinearGradient></ImageBackground>
  </Pressable>
  <Pressable testID="choice-already-account" onPress={()=>router.push("/login")} style={s.signIn}><Text style={s.signInText}>¿Ya tienes cuenta? Entrar</Text></Pressable>
 </ScrollView>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:"#FBF7F1"},
 emblem:{width:54,height:54,borderRadius:27,alignSelf:"center",marginBottom:8},
 content:{paddingHorizontal:22,maxWidth:560,width:"100%",alignSelf:"center",gap:17},
 overline:{fontSize:10,letterSpacing:2.4,color:"#A47748",fontWeight:"700"},
 title:{fontFamily:"CormorantSemi",fontSize:47,lineHeight:48,color:"#30232A"},
 subtitle:{fontSize:15,color:"#796C6C",marginBottom:8},
 card:{borderRadius:22,overflow:"hidden",minHeight:208,backgroundColor:"#24443D"},
 image:{minHeight:245,justifyContent:"flex-end"},
 overlay:{flex:1,padding:23,justifyContent:"flex-end",minHeight:208,gap:9},
 store:{minHeight:214},
 cardKicker:{color:"#F8DCB0",fontSize:10,letterSpacing:1.8,fontWeight:"700"},
 cardTitle:{fontFamily:"CormorantSemi",color:"#FFFFFF",fontSize:35,lineHeight:39},
 cardCopy:{color:"#F5EBE5",fontSize:13,lineHeight:19,maxWidth:300},
 arrow:{color:"#FFE2B5",fontSize:13,fontWeight:"700",marginTop:8},
 signIn:{padding:17,alignItems:"center"},
 signInText:{color:"#986C43",textDecorationLine:"underline",fontSize:13}
});
