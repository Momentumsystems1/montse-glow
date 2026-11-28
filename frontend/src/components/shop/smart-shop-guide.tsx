import { View } from "react-native";
import Feather from "@/src/components/icon";
import { Body, Button, Eyebrow } from "@/src/components/ui";
import { makeStyles, radius, spacing } from "@/src/theme";

export function SmartShopGuide({ validated, hasPossibleConflicts, goSkin, goBag, goScan }: {
  validated: boolean; hasPossibleConflicts: boolean; goSkin:()=>void; goBag:()=>void; goScan:()=>void;
}) {
  const s=useStyles();
  return <View style={s.wrap} testID="smart-shop-guide">
    <View style={s.heading}><Feather name="shield" size={18} color="#A37A44"/><Eyebrow>TIENDA INTELIGENTE</Eyebrow></View>
    <Body size={22} weight="600" style={s.title}>Cosmética que tiene en cuenta tu piel.</Body>
    <Body size={13} muted>Descubre productos por necesidad, comprueba ingredientes y revisa cómo encajan con lo que ya utilizas.</Body>
    <View style={s.status}>
      <Feather name={validated?"check-circle":"info"} size={16} color={validated?"#267354":"#A37A44"}/>
      <Body style={{flex:1}} size={12}>{validated?"Tu perfil estético ha sido revisado por una profesional.":"Tu perfil aún no ha sido revisado por una profesional. Las recomendaciones son orientativas."}</Body>
    </View>
    {hasPossibleConflicts ? <View style={s.warning} testID="smart-shop-conflict-warning">
      <Feather name="alert-triangle" size={17} color="#9D4A3F"/>
      <Body style={{flex:1}} size={12} weight="600">Hay posibles incompatibilidades en los productos de tu neceser. Revisa las advertencias antes de añadir otros.</Body>
    </View>:null}
    <View style={s.actions}>
      <Button title="Mi piel" icon="aperture" variant="secondary" style={s.action} onPress={goSkin} testID="smart-shop-skin" />
      <Button title="Mi neceser" icon="layers" variant="secondary" style={s.action} onPress={goBag} testID="smart-shop-shelf" />
    </View>
    <Button title="Escanear ingredientes" icon="maximize" variant="gold" onPress={goScan} testID="smart-shop-scan"/>
    <Body size={11} muted>No detectar advertencias no significa que una combinación sea segura. Montse debe validar las recomendaciones individualizadas.</Body>
  </View>;
}
const useStyles=makeStyles(c=>({
  wrap:{padding:spacing.lg,gap:spacing.md,borderRadius:radius.lg,backgroundColor:c.glass,borderWidth:1,borderColor:c.borderStrong},
  heading:{flexDirection:"row",alignItems:"center",gap:spacing.sm},
  title:{lineHeight:28,color:c.onSurface,letterSpacing:-.3},
  status:{flexDirection:"row",alignItems:"flex-start",gap:spacing.sm,padding:12,borderRadius:radius.md,backgroundColor:c.surfaceSecondary},
  warning:{flexDirection:"row",alignItems:"flex-start",gap:spacing.sm,padding:13,borderRadius:radius.md,backgroundColor:"#FFF1E9",borderWidth:1,borderColor:"#E3C0AB"},
  actions:{flexDirection:"row",gap:spacing.sm},
  action:{flex:1,paddingHorizontal:5}
}));