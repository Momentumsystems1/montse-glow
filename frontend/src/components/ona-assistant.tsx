import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OnaMascot } from "@/src/components/ona";
import { useTheme } from "@/src/theme";

// Always-available assistant entry point. No microphone or AI connection is implied.
export function OnaAssistant() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const go = (path: "/diagnostico" | "/reservar" | "/register") => {
    setOpen(false);
    router.push(path);
  };

  return (
    <>
      <View pointerEvents="box-none" style={[styles.dock, { top: insets.top + 88 }]} testID="ona-global-dock">
        <View style={[styles.orbFrame, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}>
          <OnaMascot size={64} testID="ona-global-button" state={open ? "listening" : "idle"} onPress={() => setOpen(true)} />
        </View>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Cerrar Ona" />
          <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]} testID="ona-assistant-panel">
            <View style={styles.head}>
              <View style={styles.heading}>
                <OnaMascot size={72} state="listening" testID="ona-assistant-avatar" />
                <View style={styles.copy}>
                  <Text style={[styles.kicker, { color: colors.brand }]}>ONA · ASISTENTE</Text>
                  <Text style={[styles.title, { color: colors.onSurface }]}>¿Cómo puedo ayudarte?</Text>
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Cerrar asistente" testID="ona-close" onPress={() => setOpen(false)} style={styles.close}><Text style={{ fontSize: 24, color: colors.muted }}>×</Text></Pressable>
            </View>
            <Text style={[styles.explain, { color: colors.muted }]}>Estoy aquí para acompañarte. Elige qué te gustaría hacer.</Text>
            <Pressable onPress={() => go("/diagnostico")} testID="ona-skin-action" style={[styles.action, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}>
              <Text style={[styles.actionText, { color: colors.onSurface }]}>Conocer mi tipo de piel</Text>
              <Text style={[styles.arrow, { color: colors.brand }]}>›</Text>
            </Pressable>
            <Pressable onPress={() => go("/reservar")} testID="ona-book-action" style={[styles.action, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}>
              <Text style={[styles.actionText, { color: colors.onSurface }]}>Pedir una cita</Text>
              <Text style={[styles.arrow, { color: colors.brand }]}>›</Text>
            </Pressable>
            <Pressable onPress={() => go("/register")} testID="ona-register-action" style={[styles.action, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}>
              <Text style={[styles.actionText, { color: colors.onSurface }]}>Crear mi cuenta</Text>
              <Text style={[styles.arrow, { color: colors.brand }]}>›</Text>
            </Pressable>
            <Text style={[styles.footnote, { color: colors.muted }]}>Las respuestas por voz y la conversación libre se activarán cuando estén integradas.</Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  dock: { position: "absolute", right: 12, zIndex: 50, elevation: 18 },
  orbFrame: { width: 70, height: 70, borderRadius: 35, borderWidth: 1, alignItems: "center", justifyContent: "center", shadowColor: "#D98B45", shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  backdrop: { flex: 1, backgroundColor: "rgba(35,17,20,0.42)", justifyContent: "flex-end" },
  sheet: { borderWidth: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 22, paddingBottom: 42, gap: 12 },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  heading: { flexDirection: "row", alignItems: "center", flex: 1, gap: 10 },
  copy: { flex: 1, gap: 5 },
  kicker: { fontSize: 10, fontWeight: "700", letterSpacing: 2 },
  title: { fontSize: 27, fontFamily: "CormorantSemi", lineHeight: 31 },
  close: { padding: 6 },
  explain: { marginBottom: 5, fontSize: 14, lineHeight: 21 },
  action: { paddingHorizontal: 17, minHeight: 55, borderRadius: 15, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  actionText: { fontSize: 15, fontWeight: "600" },
  arrow: { fontSize: 27 },
  footnote: { fontSize: 11, lineHeight: 16, marginTop: 8 }
});
