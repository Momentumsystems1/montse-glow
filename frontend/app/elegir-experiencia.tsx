import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CENTER = require("../assets/montse-v1/background-champagne.jpg");
const SHOP = require("../assets/montse-v1/product-green.jpg");
const LOGO = require("../assets/montse-v1/crystal-emblem.jpg");

export default function ElegirExperiencia() {
 const router = useRouter();
 const insets = useSafeAreaInsets();
 const { width } = useWindowDimensions();
 const wide = width >= 740;
 const choices = [
  { id: "centro", number:"01 / EXPERIENCIA PERSONAL", title:"Centro de\nestética", description:"Tratamientos faciales y corporales. Descubre el centro y solicita tu cita.", image:CENTER, href:"/tratamientos" },
  { id: "tienda", number:"02 / COSMÉTICA DE AUTOR", title:"Tienda\ninteligente", description:"Encuentra tus productos y explora tu ritual de cuidado en casa.", image:SHOP, href:"/tienda-publica" },
 ] as const;
 return (
  <View style={styles.root} testID="choose-experience-screen">
   <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.wrap, {paddingTop:insets.top+24,paddingBottom:insets.bottom+40}]}>
    <View style={styles.header}>
     <Image source={LOGO} contentFit="cover" style={styles.logo}/>
     <Text style={styles.wordmark}>MONTSE JIMÉNEZ</Text>
     <Text style={styles.subtitle}>Una firma. Dos formas de cuidarte.</Text>
    </View>
    <View style={styles.intro}>
     <Text style={styles.kicker}>EMPIEZA TU EXPERIENCIA</Text>
     <Text style={styles.title}>¿A dónde quieres ir?</Text>
     <Text style={styles.hint}>Puedes explorar ambas opciones y volver cuando quieras.</Text>
    </View>
    <View style={[styles.cards,wide&&styles.cardsWide]}>
     {choices.map(x=>(
      <Pressable key={x.id} testID={`experience-${x.id}`} accessibilityRole="button" accessibilityLabel={x.id==="centro"?"Ir al centro de estética":"Ir a la tienda inteligente"} onPress={()=>router.push(x.href as any)} style={styles.card}>
       <Image source={x.image} style={StyleSheet.absoluteFill} contentFit="cover" />
       <LinearGradient style={StyleSheet.absoluteFill} colors={["rgba(29,12,16,0.03)","rgba(33,14,24,0.83)"]} locations={[0.2,1]} />
       <View style={styles.cardContent}>
        <Text style={styles.number}>{x.number}</Text>
        <Text style={styles.cardTitle}>{x.title}</Text>
        <Text style={styles.cardDescription}>{x.description}</Text>
        <View style={styles.cardAction}><Text style={styles.actionText}>Explorar</Text><Text style={styles.actionText}>→</Text></View>
       </View>
      </Pressable>
     ))}
    </View>
    <Pressable testID="choose-back-welcome" accessibilityRole="button" style={styles.back} onPress={()=>router.replace("/welcome")}><Text style={styles.backText}>Volver a la bienvenida</Text></Pressable>
   </ScrollView>
  </View>
 );
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#FFF9F4"},
 wrap:{flexGrow:1,maxWidth:1050,width:"100%",alignSelf:"center",paddingHorizontal:20,gap:24},
 header:{alignItems:"center",gap:9},
 logo:{width:74,height:74,borderRadius:37},
 wordmark:{color:"#572D32",fontSize:14,fontWeight:"600",letterSpacing:2.7},
 subtitle:{color:"#A07866",fontSize:12},
 intro:{alignItems:"center",gap:8,paddingTop:14},
 kicker:{fontSize:10,fontWeight:"700",color:"#B5844D",letterSpacing:2.1},
 title:{fontSize:36,fontWeight:"300",color:"#44262D",textAlign:"center"},
 hint:{fontSize:13,color:"#806D70",textAlign:"center"},
 cards:{gap:16},
 cardsWide:{flexDirection:"row"},
 card:{flex:1,borderRadius:18,minHeight:365,overflow:"hidden",backgroundColor:"#B18B79"},
 cardContent:{flex:1,padding:25,justifyContent:"flex-end",gap:12},
 number:{color:"#FFE3B2",fontSize:10,fontWeight:"700",letterSpacing:2.1},
 cardTitle:{color:"#FFFFFF",fontSize:37,lineHeight:41,fontWeight:"300"},
 cardDescription:{color:"#FFF0E7",fontSize:14,lineHeight:20,maxWidth:310},
 cardAction:{marginTop:8,borderWidth:1,borderColor:"rgba(255,244,227,.8)",backgroundColor:"rgba(55,30,31,.18)",minHeight:48,paddingHorizontal:16,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 actionText:{color:"#FFFFFF",fontWeight:"600",fontSize:14},
 back:{minHeight:48,alignItems:"center",justifyContent:"center"},
 backText:{color:"#936747",textDecorationLine:"underline",fontSize:13}
});
