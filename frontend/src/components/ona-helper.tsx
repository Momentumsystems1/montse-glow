import { Modal, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OnaMascot } from "@/src/components/ona";
import { Body, Button, Display, PressableScale } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const OPTIONS = [
  { id: "book", icon: "calendar", title: "Reservar una cita", desc: "Te propongo los mejores huecos de la agenda", path: "/reservar" },
  { id: "ask", icon: "message-circle", title: "Tengo una duda", desc: "Sobre tu piel, un producto o un tratamiento", path: "/asesora" },
] as const;

// Panel de Ona: ayuda a reservar o a resolver una duda.
export function OnaSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.bg} onPress={onClose} testID="ona-sheet-backdrop" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} testID="ona-sheet">
        <View style={styles.sheetOna}><OnaMascot size={96} onPress={() => {}} testID="ona-sheet-mascot" /></View>
        <Display size={26} style={{ textAlign: "center" }}>Hola, soy Ona. ¿En qué te ayudo?</Display>
        {OPTIONS.map((o) => (
          <PressableScale key={o.id} testID={`ona-option-${o.id}`} onPress={() => { onClose(); router.push(o.path); }} style={styles.option}>
            <View style={styles.icon}><Feather name={o.icon} size={18} color={colors.brand} /></View>
            <View style={{ flex: 1 }}>
              <Body weight="600" size={15}>{o.title}</Body>
              <Body size={12} muted>{o.desc}</Body>
            </View>
            <Feather name="chevron-right" size={18} color={colors.muted} />
          </PressableScale>
        ))}
        <Body size={12} style={{ textAlign: "center", color: colors.brand }} weight="600" testID="ona-sheet-disclaimer">Mis respuestas son orientativas: no son definitivas hasta que Montse las apruebe.</Body>
        <Button testID="ona-sheet-close" title="Ahora no" variant="ghost" onPress={onClose} />
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  bg: { flex: 1, backgroundColor: c.scrim },
  sheet: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingHorizontal: spacing.xl, paddingTop: 56, gap: spacing.md, marginTop: -12 },
  sheetOna: { position: "absolute", top: -56, left: 0, right: 0, alignItems: "center" },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, minHeight: 60 },
  icon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: c.brandTertiary, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
}));
