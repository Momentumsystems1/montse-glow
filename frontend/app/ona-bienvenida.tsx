import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { OnaMascot } from "@/src/components/ona";
import { Body, Button, Display, Eyebrow } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Stage = "hello" | "treatment" | "routine" | "review";
type Answer = "si" | "no" | "prefiero_no_decirlo";
function feedback(treatment: Answer | null, product: string, ingredients: string, how: string) {
  if (!product.trim() || !ingredients.trim() || !how.trim()) {
    return "Todavía no tengo suficiente información para revisar la rutina. Necesito los ingredientes, el producto y cómo lo aplicas.";
  }
  const normalized = (ingredients + " " + product).toLocaleLowerCase("es").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
  const usage = how.toLocaleLowerCase("es").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
  const hasRetinoid = /retinol|retinal|tretinoin|adapalen|isotretinoin|retinyl/.test(normalized);
  const hasAcid = /glycolic|lactic acid|salicylic|mandelic|aha|bha|acido glicolico|acido salicilico/.test(normalized);
  const hasSPF = /spf|sunscreen|protector solar|uv filter|ethylhexyl methoxycinnamate|avobenzone|zinc oxide/.test(normalized);
  const hasNiacinamide = /niacinamide|nicotinamide/.test(normalized);
  const hasHyaluronic = /hyaluronic|hialuronico|sodium hyaluronate/.test(normalized);
  const observations: string[] = [];
  if (hasRetinoid) observations.push("He identificado un retinoide: comprueba las indicaciones del fabricante, la tolerancia cutánea y la fotoprotección.");
  if (hasAcid) observations.push("Veo un ácido exfoliante: ajusta la frecuencia a la tolerancia de la piel y evita combinar exfoliantes fuertes sin asesoramiento.");
  if (hasRetinoid && hasAcid) observations.push("La presencia de retinoides y exfoliantes merece revisar la combinación y la frecuencia por posible irritación.");
  if (hasSPF) observations.push("He encontrado filtros solares: comprueba el SPF indicado y la forma de aplicación y reaplicación del envase.");
  if (hasNiacinamide) observations.push("Identifico niacinamida, un ingrediente habitual en cosmética de cuidado de la barrera y el tono.");
  if (hasHyaluronic) observations.push("Identifico ácido hialurónico o un derivado, habitual en fórmulas hidratantes.");
  if (!observations.length) observations.push("No he identificado con suficiente certeza un activo de mi lista de referencia. No significa que la fórmula sea segura o inadecuada.");
  if (treatment === "si") observations.unshift("Como sigues un tratamiento, no voy a recomendar modificarlo. Conviene verificar los productos con quien te lo haya indicado.");
  if (treatment === "prefiero_no_decirlo") observations.unshift("No necesito conocer tu historial para continuar, pero la revisión será necesariamente limitada.");
  if (/manana|mañana|dia|solar/.test(usage) && hasRetinoid) observations.push("Si lo utilizas durante el día, verifica expresamente las instrucciones de tu producto con Montse antes de cambiar nada.");
  return observations.join("\\n\\n") + "\\n\\nEs una lectura orientativa basada en las palabras que has introducido, no una verificación del INCI completo ni un diagnóstico. Montse debe revisar el producto y tu modo de uso antes de confirmar si es adecuado.";
}

export default function OnaBienvenida() {
  const { next, stage: initialStage } = useLocalSearchParams<{next?: string; stage?: string}>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [stage, setStage] = useState<Stage>(initialStage === "treatment" ? "treatment" : "hello");
  const [treatment, setTreatment] = useState<Answer | null>(null);
  const [treatmentDetails, setTreatmentDetails] = useState("");
  const [product, setProduct] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [how, setHow] = useState("");
  const [labelPhoto, setLabelPhoto] = useState<string | null>(null);
  const [review, setReview] = useState("");
  const [busy, setBusy] = useState(false);

  const destination = () => {
    if (next === "diagnostico") router.replace("/reservar?intent=diagnostico");
    else if (next === "laser") router.replace("/reservar?category=Depilaci%C3%B3n");
    else router.replace("/(tabs)");
  };
  const saveReview = async () => {
    setBusy(true);
    const response = feedback(treatment, product, ingredients, how);
    // Datos sobre tratamientos y fotografías solo en memoria de esta pantalla.
    // No se envían a terceros ni se guardan automáticamente sin consentimiento adicional.
    setBusy(false);
    setReview(response);
    setStage("review");
  };
  const captureLabel = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) { Alert.alert("Permiso necesario", "Autoriza la cámara para fotografiar la etiqueta."); return; }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 0.9 });
    if (!result.canceled && result.assets[0]?.uri) setLabelPhoto(result.assets[0].uri);
  };
  const chooseLabel = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { Alert.alert("Permiso necesario", "Autoriza las fotos para seleccionar una etiqueta."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 0.9 });
    if (!result.canceled && result.assets[0]?.uri) setLabelPhoto(result.assets[0].uri);
  };
  return (
    <View style={[styles.root, {paddingTop:insets.top+12}]} testID="ona-first-introduction">
      <ScrollView contentContainerStyle={{paddingHorizontal:24,paddingBottom:24,alignItems:"stretch"}} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <OnaMascot size={150} state={stage==="hello"?"speaking":stage==="review"?"speaking":"listening"} testID="ona-introduction-orb" />
          <Eyebrow>ONA · MONTSE JIMÉNEZ</Eyebrow>
          <Display size={32} style={{textAlign:"center"}}>{stage==="hello"?"¡Hola! Soy Ona.":stage==="treatment"?"Te escucho.":stage==="routine"?"Cuéntame tu rutina.":"Esto es lo que sé."}</Display>
        </View>

        {stage==="hello" ? <>
          <Body size={17} style={styles.center}>Soy la aprendiz digital de Montse. Estoy aquí para conocerte y preparar mejor tu visita.</Body>
          <Body muted style={styles.center}>¿Te gustaría que realizase una preevaluación orientativa de tu piel?</Body>
          <Button testID="ona-first-evaluate" title="Sí, quiero mi preevaluación" onPress={()=>router.push(next === "diagnostico" ? "/analisis?next=ona-diagnostico" : next === "laser" ? "/analisis?next=ona-laser" : "/analisis?next=ona")} />
          <Button testID="ona-first-later" title="Ahora no, continuemos" variant="secondary" onPress={()=>setStage("treatment")} />
          <Body muted size={12} style={styles.center}>La preevaluación es opcional; una foto requiere autorización específica y no es un diagnóstico médico.</Body>
        </> : null}

        {stage==="treatment" ? <>
          <Body size={17} style={styles.center}>¿Estás siguiendo algún tratamiento dermatológico o estético actualmente?</Body>
          {([{id:"si",label:"Sí, estoy siguiendo uno"},{id:"no",label:"No, actualmente ninguno"},{id:"prefiero_no_decirlo",label:"Prefiero no indicarlo"}] as const).map(x=>(
            <Pressable key={x.id} testID={`ona-treatment-${x.id}`} onPress={()=>setTreatment(x.id)} style={[styles.choice,treatment===x.id&&styles.selected]}>
              <Body weight="600">{x.label}</Body><Text style={{color:colors.brand}}>{treatment===x.id?"●":"○"}</Text>
            </Pressable>
          ))}
          {treatment==="si" ? <TextInput testID="ona-treatment-details" multiline placeholder="Si quieres, indica el nombre del tratamiento (opcional)" placeholderTextColor={colors.muted} value={treatmentDetails} onChangeText={setTreatmentDetails} style={styles.input}/> : null}
          <Button title="Continuar" testID="ona-treatment-next" disabled={!treatment} onPress={()=>setStage("routine")}/>
          <Body muted size={12} style={styles.center}>No compartas información médica que no quieras facilitar. No modificaremos tratamientos indicados por profesionales.</Body>
        </> : null}

        {stage==="routine" ? <>
          <Body size={17} style={styles.center}>¿Qué productos utilizas y cómo te los aplicas?</Body>
          <Body muted style={styles.center}>Puedes fotografiar la lista de ingredientes y contarme tu rutina. Por ahora hay que transcribir los ingredientes: la app todavía no reconoce automáticamente el texto de la foto.</Body>
          <TextInput testID="ona-product" placeholder="Producto y marca" placeholderTextColor={colors.muted} value={product} onChangeText={setProduct} style={styles.input}/>
          <Pressable testID="ona-label-camera" onPress={captureLabel} style={styles.choice}><Body weight="600">Fotografiar ingredientes</Body><Text style={{color:colors.brand}}>+</Text></Pressable>
          <Pressable testID="ona-label-photo" onPress={chooseLabel} style={styles.choice}><Body weight="600">Elegir foto de la galería</Body><Text style={{color:colors.brand}}>+</Text></Pressable>
          {labelPhoto ? <Image source={{uri:labelPhoto}} style={styles.photo} contentFit="contain" /> : null}
          <TextInput testID="ona-ingredients" multiline placeholder="Copia los ingredientes (INCI) de la etiqueta" placeholderTextColor={colors.muted} value={ingredients} onChangeText={setIngredients} style={[styles.input,styles.multiline]}/>
          <TextInput testID="ona-how-used" multiline placeholder="¿Cuándo, cuánto y cómo lo aplicas? ¿Con qué otros productos?" placeholderTextColor={colors.muted} value={how} onChangeText={setHow} style={[styles.input,styles.multiline]}/>
          <Button title="Revisar mi rutina" testID="ona-review-routine" onPress={saveReview} loading={busy} disabled={!product.trim()||!ingredients.trim()||!how.trim()}/>
          <Button title="Continuar sin revisar" variant="ghost" onPress={destination}/>
        </> : null}

        {stage==="review" ? <>
          <View style={styles.review}><Body weight="600">Orientación inicial</Body><Body>{review}</Body></View>
          <Body muted size={12} style={styles.center}>No es una evaluación de seguridad ni una aprobación del tratamiento. Para valorar correctamente dosis, frecuencia, interacciones y contraindicaciones se necesita revisión profesional.</Body>
          <Button title={next==="diagnostico"?"Elegir mi cita con Montse":"Continuar"} testID="ona-review-continue" onPress={destination}/>
        </> : null}
      </ScrollView>
      {stage!=="review"&&stage!=="routine"?<View style={[styles.bottom,{paddingBottom:insets.bottom+12}]}><Button title="Ir a mi cita o a la aplicación" variant="ghost" testID="ona-intro-skip" onPress={destination}/></View>:null}
    </View>
  );
}

const useStyles=makeStyles(c=>({
  root:{flex:1,backgroundColor:c.surface},
  hero:{alignItems:"center",paddingVertical:12,gap:10,marginBottom:15},
  center:{textAlign:"center",marginBottom:16},
  choice:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",padding:16,borderWidth:1,borderColor:c.border,borderRadius:radius.lg,backgroundColor:c.surfaceSecondary,marginBottom:12},
  selected:{borderColor:c.brand,backgroundColor:c.brandTertiary},
  input:{backgroundColor:c.surfaceSecondary,borderWidth:1,borderColor:c.border,borderRadius:radius.md,padding:14,color:c.onSurface,fontSize:15,marginBottom:14},
  multiline:{minHeight:108,textAlignVertical:"top"},
  photo:{width:"100%",height:130,marginBottom:14,backgroundColor:c.surfaceSecondary,borderRadius:radius.md},
  review:{backgroundColor:c.brandTertiary,borderRadius:radius.lg,padding:18,gap:12,marginBottom:20},
  bottom:{paddingHorizontal:24,paddingVertical:8}
}));
