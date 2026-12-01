import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SLIDES = [
  {
    image: require("../assets/montse-v1/crystal-emblem.jpg"),
    kicker: "BIENVENIDA A MONTSE JIMÉNEZ",
    title: "Un cuidado que\nempieza por ti.",
    description: "35 años escuchando tu piel. Una experiencia pensada para acompañarte dentro y fuera del centro.",
  },
  {
    image: require("../assets/montse-v1/background-champagne.jpg"),
    kicker: "01 / EL CENTRO",
    title: "En las mejores\nmanos.",
    description: "Conoce los tratamientos y solicita una cita para recibir una valoración personalizada de las profesionales.",
  },
  {
    image: require("../assets/montse-v1/product-aqua.jpg"),
    kicker: "02 / TIENDA INTELIGENTE",
    title: "Tu ritual,\ntambién en casa.",
    description: "Explora la cosmética y descubre propuestas de cuidado con la orientación de Montse.",
  },
] as const;

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;
  const finish = () => router.replace("/elegir-experiencia");
  const heroHeight = Math.max(280, Math.min(height * 0.53, width > 680 ? 480 : 500));
  return (
    <View style={styles.root} testID="onboarding-screen">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 28 }]}>
        <View style={styles.top}>
          <View style={styles.brand}>
            <Image source={require("../assets/montse-v1/crystal-emblem.jpg")} style={styles.emblem} contentFit="cover" />
            <View>
              <Text style={styles.brandTitle}>MONTSE JIMÉNEZ</Text>
              <Text style={styles.brandCaption}>ESTÉTICA · BARCELONA</Text>
            </View>
          </View>
          <Pressable testID="onboarding-skip-button" accessibilityRole="button" onPress={finish} style={styles.skip}>
            <Text style={styles.skipText}>Saltar</Text>
          </Pressable>
        </View>

        <View style={[styles.hero, { height: heroHeight }]}>
          <Image key={index} source={slide.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={350} testID={`onboarding-image-${index}`} />
          <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill} colors={["rgba(35,21,24,0)","rgba(35,21,24,0.07)","rgba(35,21,24,0.33)"]} locations={[0,0.6,1]} />
          <Text style={styles.heroNumber}>0{index + 1} / 03</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.kicker}>{slide.kicker}</Text>
          <Text testID="onboarding-title" style={styles.title}>{slide.title}</Text>
          <Text style={styles.description}>{slide.description}</Text>
        </View>

        <View style={styles.bottom}>
          <View style={styles.dots}>
            {SLIDES.map((_,i) => (
              <Pressable key={i} testID={`onboarding-dot-${i}`} accessibilityLabel={`Ir al paso ${i+1}`} onPress={()=>setIndex(i)} style={[styles.dot,i===index&&styles.activeDot]} />
            ))}
          </View>
          <Pressable testID="onboarding-next-button" accessibilityRole="button" onPress={()=>last?finish():setIndex(index+1)} style={styles.next}>
            <Text style={styles.nextText}>{last ? "Elegir experiencia" : "Siguiente"}</Text>
            <Text style={styles.nextArrow}>→</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
 root:{flex:1,backgroundColor:"#FFFBF7"},
 wrap:{flexGrow:1,alignSelf:"center",width:"100%",maxWidth:650,paddingHorizontal:20,gap:20},
 top:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",minHeight:54},
 brand:{flexDirection:"row",alignItems:"center",gap:10},
 emblem:{height:43,width:43,borderRadius:22},
 brandTitle:{color:"#44232D",fontSize:12,letterSpacing:2,fontWeight:"700"},
 brandCaption:{color:"#A47645",fontSize:9,letterSpacing:1.9,marginTop:4},
 skip:{minHeight:44,justifyContent:"center",paddingHorizontal:12},
 skipText:{color:"#77585D",fontSize:13},
 hero:{borderRadius:18,overflow:"hidden",backgroundColor:"#CC9B76",justifyContent:"flex-end"},
 heroNumber:{position:"absolute",bottom:19,right:22,color:"#FFF5EA",fontSize:12,letterSpacing:2,fontWeight:"600"},
 content:{gap:10,paddingHorizontal:5},
 kicker:{fontSize:10,fontWeight:"700",color:"#B17E47",letterSpacing:2.1},
 title:{fontSize:36,lineHeight:39,fontWeight:"300",letterSpacing:-.8,color:"#472A30"},
 description:{fontSize:14,lineHeight:22,color:"#806D6B",maxWidth:500},
 bottom:{marginTop:"auto",paddingHorizontal:3,gap:20},
 dots:{flexDirection:"row",gap:8,alignItems:"center"},
 dot:{width:8,height:8,borderRadius:5,backgroundColor:"#DDC9BC"},
 activeDot:{width:29,backgroundColor:"#AE7C49"},
 next:{borderRadius:5,minHeight:56,backgroundColor:"#45222F",paddingHorizontal:20,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 nextText:{color:"#FFF8F0",fontWeight:"600",fontSize:15},
 nextArrow:{color:"#F9D8A2",fontSize:24}
});
