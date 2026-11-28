import { ImageBackground, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Body, Button, Eyebrow, PressableScale } from "@/src/components/ui";
import { STOCK } from "@/src/brand";
import { useAuth } from "@/src/auth";
import { makeStyles, radius, spacing } from "@/src/theme";

/** First choice after the brand welcome: salon or skincare store. */
export default function Elige() {
  const r=useRouter(), insets=useSafeAreaInsets(),s=useStyles();
  const {user}=useAuth();
  const options=[
    { id:"centro",title:"Centro de estética",small:"TRATAMIENTOS EN PERSONA",desc:"Profesionales, valoración personalizada y citas en el centro.",img:STOCK.treatments,go:()=>r.push("/tratamientos") },
    { id:"tienda",title:"Tienda inteligente",small:"COSMÉTICA CON CRITERIO",desc:"Ingredientes, perfil de piel y precauciones al combinar productos.",img:STOCK.shelf,go:()=>r.push(user ? "/(tabs)/tienda" : "/tienda-entrada") },
  ];
  return <ScrollView testID="welcome-choice" style={s.root} contentContainerStyle={[s.content,{paddingTop:insets.top+24,paddingBottom:insets.bottom+30}]}>
    <Eyebrow>MONTSE JIMÉNEZ · BARCELONA</Eyebrow>
    <Body style={s.title}>Estética a otro nivel.</Body>
    <Body style={s.lead}>¿Cómo quieres cuidarte hoy?</Body>
    <Body muted size={13}>Dos experiencias conectadas por el criterio del equipo de Montse.</Body>
    <View style={s.cards}>{options.map(o=><PressableScale testID={`choice-${o.id}`} key={o.id} onPress={o.go} style={s.card}>
      <ImageBackground style={s.picture} imageStyle={s.img} source={{uri:o.img}}>
        <LinearGradient style={StyleSheet.absoluteFill} colors={["rgba(35,21,24,0.12)","rgba(35,21,24,0.85)"]} />
        <View style={s.overlay}><Body size={10} weight="700" style={s.white}>{o.small}</Body>
          <View><Body size={27} weight="500" style={s.white}>{o.title}</Body><Body size={13} style={s.white}>{o.desc}</Body><Body size={12} weight="700" style={s.action}>EXPLORAR  →</Body></View>
        </View>
      </ImageBackground>
    </PressableScale>)}</View>
    {user ? <Button title="Ir a mi espacio" variant="secondary" onPress={()=>r.push("/(tabs)")}/> : <Button title="Ya tengo cuenta" variant="secondary" onPress={()=>r.push("/login")}/>}
    <Body muted size={11}>Las observaciones de fotografías son preliminares. La profesional es quien valida las recomendaciones.</Body>
  </ScrollView>;
}
const useStyles=makeStyles(c=>({
 root:{flex:1,backgroundColor:c.surface},content:{paddingHorizontal:spacing.xl,gap:spacing.lg},
 title:{fontSize:35,lineHeight:43,color:c.onSurface,fontWeight:"300"},
 lead:{fontSize:21,lineHeight:27,color:c.brand,fontWeight:"500"},
 cards:{gap:spacing.lg},card:{borderRadius:radius.md,overflow:"hidden"},picture:{height:240},img:{borderRadius:radius.md},
 overlay:{flex:1,padding:19,justifyContent:"space-between"},white:{color:"#FFFFFF"},action:{color:"#F5D6A9",marginTop:13}
}));