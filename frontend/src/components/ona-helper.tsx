import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OnaMascot } from "@/src/components/ona";
import { Body, Button, Display, PressableScale } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

// Tarjeta de inicio con Ona: al tocarla salta, sonríe y ofrece ayuda para reservar o resolver una duda.
export function OnaHelper({ name }: { name: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const go = (path: "/reservar" | "/asesora") => {
    setOpen(false);
    router.push(path);
  };
  const options = [
    { id: "book", icon: "calendar", title: "Reservar una cita", desc: "Te propongo los mejores huecos de la agenda", path: "/reservar" },
    { id: "ask", icon: "message-circle", title: "Tengo una duda", desc: "Sobre tu piel, un producto o un tratamiento", path: "/asesora" },
  ] as const;

  return (
    <>
      <View style={styles.card} testID="home-ona-card">
        <OnaMascot size={150} onPress={() => setOpen(true)} testID="home-ona-mascot" />
        <View style={styles.bubble}>
          <Display size={24}>Hola {name}, soy Ona</Display>
          <Body size={14} muted style={{ textAlign: "center" }}>Tu asistente. Tócame y te ayudo a reservar tu cita o a resolver una duda.</Body>
        </View>
      </View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.bg} onPress={() => setOpen(false)} testID="ona-sheet-backdrop" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]} testID="ona-sheet">
          <View style={styles.sheetOna}><OnaMascot size={120} onPress={() => {}} testID="ona-sheet-mascot" /></View>
          <Display size={28} style={{ textAlign: "center" }}>¿En qué te ayudo?</Display>
          {options.map((o) => (
            <PressableScale key={o.id} testID={`ona-option-${o.id}`} onPress={() => go(o.path)} style={styles.option}>
              <View style={styles.icon}><Feather name={o.icon} size={20} color={colors.brand} /></View>
              <View style={{ flex: 1 }}>
                <Body weight="600" size={16}>{o.title}</Body>
                <Body size={13} muted>{o.desc}</Body>
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </PressableScale>
          ))}
          <Body size={12} style={{ textAlign: "center", color: colors.brand }} weight="600" testID="ona-sheet-disclaimer">Mis respuestas son orientativas: no son definitivas hasta que Montse las apruebe.</Body>
          <Button testID="ona-sheet-close" title="Ahora no" variant="ghost" onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  );
}

const useStyles = makeStyles((c) => ({
  card: { marginHorizontal: spacing.xl, marginTop: spacing.xl, borderRadius: 28, backgroundColor: c.surfaceSecondary, alignItems: "center", paddingTop: spacing.xxl, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl, gap: spacing.md },
  bubble: { alignItems: "center", gap: spacing.xs },
  bg: { flex: 1, backgroundColor: c.scrim },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: spacing.xl, paddingTop: 72, gap: spacing.md, marginTop: -28 },
  sheetOna: { position: "absolute", top: -70, left: 0, right: 0, alignItems: "center" },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, minHeight: 72 },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
}));
