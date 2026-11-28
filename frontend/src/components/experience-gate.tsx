import { ImageBackground, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Feather from "@/src/components/icon";
import { STOCK } from "@/src/brand";
import { Body, PressableScale } from "@/src/components/ui";
import { makeStyles, radius, spacing } from "@/src/theme";

/** Two complementary businesses under one personal account. */
export function ExperienceGate({ center, shop }: {center:()=>void;shop:()=>void}) {
  const s=useStyles();
  const options=[
    {key:"center",eyebrow:"EN PERSONA",title:"Centro de estética",desc:"Tratamientos, profesionales y valoración presencial.",image:STOCK.treatments,icon:"calendar",action:center},
    {key:"shop",eyebrow:"CUIDADO PERSONAL",title:"Tienda inteligente",desc:"Cosmética, ingredientes y posibles incompatibilidades.",image:STOCK.shelf,icon:"shopping-bag",action:shop}
  ] as const;
  return <View style={s.wrap} testID="two-experiences">
    <Body size={10} weight="700" style={s.caption}>DOS FORMAS DE CUIDARTE</Body>
    <Body size={22} weight="500" style={s.title}>Un mismo criterio, dos experiencias.</Body>
    <View style={s.cards}>
      {options.map(o=><PressableScale testID={`experience-${o.key}`} key={o.key} label={o.title} onPress={o.action} style={s.card}>
        <ImageBackground source={{uri:o.image}} style={s.photo} imageStyle={s.img}>
          <LinearGradient style={StyleSheet.absoluteFill} colors={["rgba(35,21,24,0.12)","rgba(35,21,24,0.88)"]} start={{x:0,y:0}} end={{x:0,y:1}} />
          <View style={s.content}>
            <View style={s.top}><Body size={10} weight="700" style={s.eyebrow}>{o.eyebrow}</Body><Feather name={o.icon} size={19} color="#F6DFC1"/></View>
            <View style={s.bottom}><Body size={20} weight="700" style={s.name}>{o.title}</Body><Body size={12} style={s.desc}>{o.desc}</Body><Body size={13} weight="700" style={s.open}>Explorar  →</Body></View>
          </View>
        </ImageBackground>
      </PressableScale>)}
    </View>
    <Body size={11} muted>Ona te acompaña en ambos espacios. Las observaciones automáticas requieren revisión profesional.</Body>
  </View>;
}
const useStyles=makeStyles(c=>({
  wrap:{gap:spacing.md},
  caption:{letterSpacing:1.9,color:c.brand},
  title:{lineHeight:28,color:c.onSurface,letterSpacing:-0.4},
  cards:{flexDirection:"row",gap:spacing.md},
  card:{width:"48%",flex:1,borderRadius:radius.lg,overflow:"hidden",backgroundColor:c.surfaceInverse},
  photo:{height:222},
  img:{borderRadius:radius.lg},
  content:{flex:1,padding:14,justifyContent:"space-between"},
  top:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  eyebrow:{color:"#F5D7B3",letterSpacing:1},
  bottom:{gap:7},
  name:{color:"#FFFFFF",lineHeight:23},
  desc:{color:"#F6EDE7",lineHeight:17},
  open:{color:"#F5D6A9",marginTop:4}
}));