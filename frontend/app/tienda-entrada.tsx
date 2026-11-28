import { ImageBackground, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { STOCK } from "@/src/brand";
import { Body, Button, Eyebrow } from "@/src/components/ui";
import { makeStyles, spacing } from "@/src/theme";
export default function TiendaEntrada(){
  const r=useRouter(), insets=useSafeAreaInsets(),s=useStyles();
  return <ScrollView style={s.root} contentContainerStyle={{paddingBottom:insets.bottom+30}}>
    <ImageBackground source={{uri:STOCK.shelf}} style={s.hero}><LinearGradient colors={["transparent","rgba(31,21,24,0.82)"]} style={StyleSheet.absoluteFill}/><Body style={s.heroText}>Tu belleza. Tu piel. Tu elección.</Body></ImageBackground>
    <View style={[s.main,{paddingTop:spacing.xl}]}>
      <Eyebrow>TIENDA INTELIGENTE</Eyebrow>
      <Body style={s.title}>Un cuidado que empieza por conocerte.</Body>
      <Body muted>Para valorar si un producto puede encajar con tu piel y si combinarlo con otros requiere precaución, primero preparamos tu perfil estético.</Body>
      <Button title="Explorar la tienda" onPress={()=>r.push("/catalogo")}/>
      <Button title="Conocer mi piel" variant="secondary" onPress={()=>r.push("/onboarding")}/>
      <Button title="Ya tengo cuenta" variant="secondary" onPress={()=>r.push("/login")}/>
      <Button title="Volver a elegir" variant="ghost" onPress={()=>r.replace("/elige")}/>
      <Body muted size={11}>Ninguna recomendación automática puede garantizar la compatibilidad; las conclusiones individualizadas requieren revisión profesional.</Body>
    </View>
  </ScrollView>;
}
const useStyles=makeStyles(c=>({
 root:{flex:1,backgroundColor:c.surface},hero:{height:320,justifyContent:"flex-end",padding:24},
 heroText:{fontSize:32,lineHeight:39,color:"#FFFFFF",fontWeight:"300"},
 main:{paddingHorizontal:spacing.xl,gap:spacing.lg},title:{fontSize:26,lineHeight:31,color:c.onSurface,fontWeight:"400"}
}));