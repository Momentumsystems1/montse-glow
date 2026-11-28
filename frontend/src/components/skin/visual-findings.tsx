import { View } from "react-native";
import Feather from "@/src/components/icon";
import { Body, Eyebrow } from "@/src/components/ui";
import { SkinObservation, observationLabels } from "@/src/skin";
import { makeStyles, radius, spacing } from "@/src/theme";

const ORDER=["manchas_tono","rojeces","lineas","imperfecciones","textura","brillos"];
const SYMBOLS:Record<string,string>={manchas_tono:"sun",rojeces:"target",lineas:"activity",imperfecciones:"circle",textura:"grid",brillos:"droplet"};
const LABELS:Record<string,string>={visible:"Posible signo visible",no_evidente:"No se aprecia claramente",no_valorable:"No evaluable con esta foto"};

export function VisualFindings({ observations }: {observations: SkinObservation[]}) {
  const s=useStyles();
  const byCategory=new Map(observations.map(o=>[o.category,o]));
  return <View style={s.wrap} testID="preliminary-visual-findings">
    <Eyebrow>SEIS ASPECTOS OBSERVADOS</Eyebrow>
    <Body size={22} weight="600">Lo que hemos examinado en tu fotografía</Body>
    <Body size={12} muted>Estos son indicios visuales automáticos, no una valoración médica ni estética validada. Pueden confundirse con luz, maquillaje, textura o compresión de la foto.</Body>
    <View style={s.grid}>
      {ORDER.map(key=>{
        const item=byCategory.get(key);
        return <View key={key} style={s.card} testID={`visual-finding-${key}`}>
          <View style={s.head}>
            <View style={s.icon}><Feather name={SYMBOLS[key] as any} size={16} color="#A37A44"/></View>
            <Body size={12} weight="700" style={s.heading}>{observationLabels[key]}</Body>
          </View>
          <Body size={11} weight="600" style={s.status}>{item?LABELS[item.visibility]:"Pendiente de revisar"}</Body>
          {item?.area ? <Body size={11} muted>Zona indicada: {item.area}</Body>:null}
          {item?.evidence ? <Body size={11}>{item.evidence}</Body>:null}
          {item?.limitation ? <Body size={10} muted>Limitación: {item.limitation}</Body>:null}
        </View>;
      })}
    </View>
    <View style={s.notice}>
      <Feather name="shield" size={17} color="#886237"/>
      <Body size={12} style={{flex:1}}>Informe preliminar enviado al equipo para revisión. Montse decidirá qué observaciones son útiles y realizará la valoración estética presencial o recomendará una consulta dermatológica si corresponde. Una fotografía no permite diagnosticar enfermedades ni garantizar un diagnóstico fiable.</Body>
    </View>
  </View>;
}
const useStyles=makeStyles(c=>({
  wrap:{gap:spacing.md},
  grid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",gap:spacing.sm},
  card:{width:"48%",padding:spacing.md,gap:spacing.sm,borderWidth:1,borderColor:c.border,borderRadius:radius.md,backgroundColor:c.glass},
  head:{flexDirection:"row",alignItems:"center",gap:spacing.xs},
  icon:{width:28,height:28,borderRadius:14,backgroundColor:c.brandTertiary,alignItems:"center",justifyContent:"center"},
  heading:{flex:1,lineHeight:17},
  status:{color:c.brand},
  notice:{backgroundColor:c.brandTertiary,padding:spacing.md,borderRadius:radius.md,flexDirection:"row",alignItems:"flex-start",gap:spacing.sm}
}));