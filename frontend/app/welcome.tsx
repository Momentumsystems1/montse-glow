import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { BrandHeader } from "@/src/components/brand-header";
import { Body, Button, Eyebrow, Loading, PressableScale } from "@/src/components/ui";
import { OnaMascot } from "@/src/components/ona";
import { OnaSheet } from "@/src/components/ona-helper";
import { CAMPAIGN_ASSETS } from "@/src/brand-assets";

const EMBLEM = require("../assets/montse-v1/crystal-emblem.jpg");
const CENTER_ART = require("../assets/montse-v1/background-champagne.jpg");
const SHOP_ART = require("../assets/montse-v1/product-gold.jpg");

export default function Welcome() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [ona, setOna] = useState(false);
  if (loading) return <Loading />;
  if (user) return <Redirect href={user.role === "admin" ? "/admin" : "/(tabs)"} />;
  const heroHeight = Math.max(480, Math.min(height - 70, width > 800 ? 720 : 690));
  return (
    <View style={styles.root} testID="welcome-screen">
      <BrandHeader prefix="welcome" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={[styles.hero, { height: heroHeight }]} testID="welcome-brand-hero">
          <Image source={EMBLEM} style={StyleSheet.absoluteFill} contentFit="cover" testID="welcome-hero-image" />
          <LinearGradient pointerEvents="none" colors={["rgba(87,46,22,0)", "rgba(70,31,20,0.12)", "rgba(37,18,18,0.67)"]} locations={[0, 0.62, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>ESTÉTICA · BARCELONA</Text>
            <Text testID="welcome-tagline" style={[styles.heroName,{fontSize:width>600?58:36,lineHeight:width>600?66:42}]}>MONTSE JIMÉNEZ</Text>
            <Text style={styles.heroSub}>La belleza de sentirte tú.</Text>
            <Pressable testID="welcome-start-button" accessibilityRole="button" onPress={() => router.push("/onboarding")} style={styles.heroButton}>
              <Text style={styles.heroButtonText}>Comenzar</Text><Text style={styles.heroButtonText}>→</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.intro}>
          <Eyebrow>UNA FIRMA. DOS FORMAS DE CUIDARTE.</Eyebrow>
          <Text style={styles.sectionHeading}>El cuidado empieza aquí.</Text>
          <Body muted size={14}>Descubre el centro y nuestra propuesta de cosmética de autor.</Body>
        </View>
        <View style={styles.columns}>
          <Pressable testID="welcome-center-button" onPress={() => router.push("/tratamientos")} style={styles.column}>
            <Image source={CENTER_ART} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient colors={["rgba(31,21,24,0.06)","rgba(36,18,22,0.75)"]} style={styles.columnCopy}>
              <Text style={styles.columnKicker}>01 / EL CENTRO</Text>
              <Text style={styles.columnTitle}>Tu momento.{"\n"}En Barcelona.</Text>
              <Text style={styles.columnCta}>Descubrir tratamientos  →</Text>
            </LinearGradient>
          </Pressable>
          <Pressable testID="welcome-shop-button" onPress={() => router.push("/tienda-publica")} style={styles.column}>
            <Image source={SHOP_ART} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient colors={["rgba(31,21,24,0.02)","rgba(36,18,22,0.8)"]} style={styles.columnCopy}>
              <Text style={styles.columnKicker}>02 / TIENDA INTELIGENTE</Text>
              <Text style={styles.columnTitle}>El cuidado lleva{"\n"}su firma.</Text>
              <Text style={styles.columnCta}>Explorar productos  →</Text>
            </LinearGradient>
          </Pressable>
        </View>
        <PressableScale testID="welcome-ona-guide" onPress={() => setOna(true)} style={styles.onaRow}>
          <OnaMascot size={48} testID="welcome-ona-orb" />
          <View style={{flex:1,gap:4}}>
            <Body weight="600">Soy Ona, la aprendiz digital de Montse.</Body>
            <Body muted size={12}>Te acompaño a descubrir la experiencia.</Body>
          </View>
        </PressableScale>
        <View style={styles.access}>
          <Button title="Crear mi espacio personal" variant="secondary" onPress={() => router.push("/onboarding")} />
          <Button testID="welcome-login-button" title="Ya tengo cuenta" variant="ghost" onPress={() => router.push("/login")} />
          <PressableScale testID="welcome-demo-terms" onPress={() => router.push("/condiciones")} style={styles.legal}><Body size={11} muted>Versión demo · condiciones y privacidad</Body></PressableScale>
        </View>
      </ScrollView>
      <OnaSheet open={ona} onClose={() => setOna(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
 root:{flex:1,backgroundColor:"#FFFBF7"},
 hero:{width:"100%",maxWidth:960,alignSelf:"center",position:"relative",backgroundColor:"#BB8866",overflow:"hidden"},
 heroCopy:{position:"absolute",bottom:0,left:0,right:0,alignItems:"center",paddingHorizontal:20,paddingBottom:32,gap:8},
 heroEyebrow:{color:"#FFF2DB",fontSize:10,letterSpacing:3,fontWeight:"700"},
 heroName:{color:"#FFFFFF",fontWeight:"400",letterSpacing:3.2,textAlign:"center",textShadowColor:"rgba(45,19,10,.4)",textShadowRadius:10},
 heroSub:{fontSize:16,color:"#FFF0D7",marginBottom:15,letterSpacing:.5,textAlign:"center"},
 heroButton:{minWidth:220,maxWidth:310,width:"78%",minHeight:53,flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:22,backgroundColor:"rgba(255,244,224,.9)",borderWidth:1,borderColor:"#E9CD9C",borderRadius:3},
 heroButtonText:{color:"#4C2B27",fontSize:15,fontWeight:"600"},
 intro:{maxWidth:950,width:"100%",alignSelf:"center",paddingHorizontal:22,paddingTop:34,paddingBottom:22,gap:8},
 sectionHeading:{fontSize:33,color:"#4D2B31",fontWeight:"300",letterSpacing:-.6},
 columns:{width:"100%",maxWidth:950,alignSelf:"center",flexDirection:"row",gap:12,paddingHorizontal:18},
 column:{flex:1,minHeight:270,backgroundColor:"#B28A6D",overflow:"hidden",borderRadius:4},
 columnCopy:{flex:1,justifyContent:"flex-end",padding:18,gap:9},
 columnKicker:{color:"#FFE6B7",fontSize:9,fontWeight:"700",letterSpacing:1.6},
 columnTitle:{color:"#FFFFFF",fontSize:23,lineHeight:28,fontWeight:"400"},
 columnCta:{color:"#FFF0D8",fontSize:12,fontWeight:"600",marginTop:8},
 onaRow:{marginHorizontal:22,marginTop:28,paddingVertical:20,flexDirection:"row",alignItems:"center",gap:14,borderTopWidth:1,borderBottomWidth:1,borderColor:"#E5D6CA"},
 access:{maxWidth:650,width:"100%",alignSelf:"center",padding:22,gap:9},
 legal:{alignItems:"center",paddingVertical:12}
});
