import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OnaMascot, OnaState } from "@/src/components/ona";
import { useTheme } from "@/src/theme";

type Destination = "/diagnostico" | "/reservar" | "/register";
type Reply = { text: string; label?: string; destination?: Destination };
function respond(message: string): Reply {
  const q = message.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/laser|depil|vello/.test(q)) return { text: "Puedo llevarte a la sección de citas. Allí encontrarás los servicios de depilación disponibles.", label: "Ver citas", destination: "/reservar" };
  if (/cita|reserv|hora|agenda|tratamiento/.test(q)) return { text: "Te acompaño a reservar. Podrás elegir el tratamiento y consultar los horarios disponibles.", label: "Pedir una cita", destination: "/reservar" };
  if (/piel|grasa|seca|sensible|rostro|facial|rutina/.test(q)) return { text: "Podemos empezar con unas preguntas sobre tu piel para orientar tu rutina. No sustituye una valoración profesional.", label: "Conocer mi piel", destination: "/diagnostico" };
  if (/registr|cuenta|alta|perfil|acceso/.test(q)) return { text: "Te llevo a crear tu espacio personal.", label: "Crear mi cuenta", destination: "/register" };
  return { text: "Estoy aquí para ayudarte con tu piel, tus citas o tu cuenta. Por ahora puedo guiarte por esas funciones; la conversación con IA y la voz aún no están conectadas." };
}

export function OnaAssistant() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [state, setState] = useState<OnaState>("idle");
  const go = (path: Destination) => {
    setOpen(false);
    setMessage("");
    setReply(null);
    setState("idle");
    router.push(path);
  };
  const submit = (value: string) => {
    if (!value.trim()) return;
    setMessage(value);
    setReply(respond(value));
    setState("speaking");
  };
  const show = () => { setOpen(true); setState("listening"); };
  const hide = () => { setOpen(false); setState("idle"); };
  return (
    <>
      <View pointerEvents="box-none" style={[styles.dock, { top: insets.top + 88 }]} testID="ona-global-dock">
        <OnaMascot size={72} testID="ona-global-button" state={open ? "listening" : "idle"} onPress={show} />
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={hide}>
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable style={StyleSheet.absoluteFill} onPress={hide} accessibilityLabel="Cerrar Ona" />
          <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Math.max(insets.bottom, 14) + 18 }]} testID="ona-assistant-panel">
            <Pressable accessibilityRole="button" onPress={hide} accessibilityLabel="Cerrar Ona" style={styles.close}><Text style={[styles.closeText, {color:colors.muted}]}>×</Text></Pressable>
            <View style={styles.identity}>
              <OnaMascot size={112} state={state} testID="ona-assistant-avatar" />
              <Text style={[styles.kicker, { color: colors.brand }]}>ONA · MONTSE JIMÉNEZ</Text>
              <Text style={[styles.title, { color: colors.onSurface }]}>¿Cómo puedo ayudarte?</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>Estoy aquí para acompañarte.</Text>
            </View>
            <ScrollView style={styles.conversation} contentContainerStyle={styles.messages} keyboardShouldPersistTaps="handled">
              {reply ? (
                <>
                  <View style={[styles.userBubble, {backgroundColor:colors.surfaceTertiary}]}><Text style={{color:colors.onSurface}}>{message}</Text></View>
                  <View style={[styles.replyBubble, {backgroundColor:colors.brandTertiary}]}><Text style={[styles.replyText,{color:colors.onSurface}]}>{reply.text}</Text></View>
                  {reply.destination ? <Pressable onPress={() => go(reply.destination!)} style={[styles.replyAction,{backgroundColor:colors.surfaceInverse}]}><Text style={{color:colors.onSurfaceInverse,fontWeight:"600"}}>{reply.label}  ›</Text></Pressable> : null}
                </>
              ) : (
                <View style={styles.suggestions}>
                  <Pressable testID="ona-skin-action" onPress={() => go("/diagnostico")} style={[styles.chip,{borderColor:colors.border}]}><Text style={{color:colors.onSurface}}>Conocer mi piel</Text></Pressable>
                  <Pressable testID="ona-book-action" onPress={() => go("/reservar")} style={[styles.chip,{borderColor:colors.border}]}><Text style={{color:colors.onSurface}}>Pedir una cita</Text></Pressable>
                  <Pressable testID="ona-register-action" onPress={() => go("/register")} style={[styles.chip,{borderColor:colors.border}]}><Text style={{color:colors.onSurface}}>Crear mi cuenta</Text></Pressable>
                </View>
              )}
            </ScrollView>
            <View style={[styles.inputRow,{backgroundColor:colors.surfaceSecondary,borderColor:colors.border}]}>
              <TextInput testID="ona-message-input" value={message} onChangeText={(text) => {setMessage(text);setState("listening");}} placeholder="Escribe lo que necesitas..." placeholderTextColor={colors.muted} returnKeyType="send" onSubmitEditing={() => submit(message)} style={[styles.input,{color:colors.onSurface}]} />
              <Pressable testID="ona-send" accessibilityLabel="Enviar a Ona" disabled={!message.trim()} onPress={() => submit(message)} style={[styles.send,{backgroundColor:message.trim()?colors.brandPrimary:colors.border}]}>
                <Text style={{color:colors.onBrandPrimary,fontSize:21}}>↑</Text>
              </Pressable>
            </View>
            <Text style={[styles.footnote,{color:colors.muted}]}>Asistente guiada de prueba. Voz e IA conversacional aún no conectadas.</Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  dock:{position:"absolute",right:10,zIndex:50,elevation:18},
  backdrop:{flex:1,justifyContent:"flex-end",backgroundColor:"rgba(35,17,20,0.42)"},
  sheet:{borderWidth:1,borderTopLeftRadius:28,borderTopRightRadius:28,paddingHorizontal:22,paddingTop:15,maxHeight:"87%"},
  close:{alignSelf:"flex-end",padding:4,zIndex:2},closeText:{fontSize:27},
  identity:{alignItems:"center",gap:3,marginTop:-12},
  kicker:{fontSize:10,fontWeight:"700",letterSpacing:2,marginTop:-5},
  title:{fontSize:31,fontFamily:"CormorantSemi",lineHeight:36,textAlign:"center"},
  subtitle:{fontSize:13},
  conversation:{flexGrow:0,maxHeight:210,marginVertical:14},
  messages:{gap:10},
  suggestions:{flexDirection:"row",flexWrap:"wrap",justifyContent:"center",gap:8},
  chip:{borderWidth:1,borderRadius:24,paddingVertical:11,paddingHorizontal:15},
  userBubble:{alignSelf:"flex-end",padding:12,borderRadius:17,maxWidth:"85%"},
  replyBubble:{alignSelf:"flex-start",padding:14,borderRadius:17,maxWidth:"92%"},
  replyText:{fontSize:14,lineHeight:21},
  replyAction:{alignSelf:"flex-start",borderRadius:18,paddingVertical:10,paddingHorizontal:16},
  inputRow:{borderWidth:1,borderRadius:25,flexDirection:"row",alignItems:"center",paddingHorizontal:14,minHeight:52},
  input:{flex:1,minHeight:43,fontSize:14,paddingRight:8},
  send:{width:34,height:34,borderRadius:17,alignItems:"center",justifyContent:"center"},
  footnote:{fontSize:10,textAlign:"center",marginTop:10,lineHeight:15}
});
