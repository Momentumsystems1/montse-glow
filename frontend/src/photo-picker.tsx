import { useState } from "react";
import { Linking, Modal, Platform, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Body, Button, Display } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export type Picked = { uri: string; mimeType?: string; fileName?: string | null };
type Kind = "camera" | "library";

// Selector de foto con explicación previa y gestión de permisos denegados.
export function usePhotoPicker(onPicked: (p: Picked) => void, reason = "La usaremos solo para seguir la evolución de tu piel. Solo tú y el equipo del centro podréis verla.") {
  const [perm, setPerm] = useState<null | { kind: Kind; blocked: boolean }>(null);
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();

  const pick = async (kind: Kind) => {
    const opts = { mediaTypes: ["images"] as ImagePicker.MediaType[], quality: 0.6, allowsEditing: true, aspect: [3, 4] as [number, number] };
    const res = kind === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) onPicked(res.assets[0]);
  };

  const ask = async (kind: Kind) => {
    if (Platform.OS === "web") return pick(kind);
    const cur = kind === "camera" ? await ImagePicker.getCameraPermissionsAsync() : await ImagePicker.getMediaLibraryPermissionsAsync();
    if (cur.granted) return pick(kind);
    setPerm({ kind, blocked: !cur.canAskAgain });
  };

  const confirm = async () => {
    if (!perm) return;
    if (perm.blocked) {
      Linking.openSettings();
      return setPerm(null);
    }
    const r = perm.kind === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (r.granted) {
      setPerm(null);
      pick(perm.kind);
    } else setPerm({ kind: perm.kind, blocked: !r.canAskAgain });
  };

  const sheet = (
    <Modal visible={!!perm} transparent animationType="fade" onRequestClose={() => setPerm(null)}>
      <View style={styles.bg}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]} testID="permission-sheet">
          <Feather name={perm?.kind === "camera" ? "camera" : "image"} size={28} color={colors.brand} />
          <Display size={24}>{perm?.blocked ? "Activa el acceso en Ajustes" : perm?.kind === "camera" ? "Una foto de tu piel" : "Elige una foto"}</Display>
          <Body muted>
            {perm?.blocked
              ? "Has desactivado el permiso. Puedes activarlo en los ajustes del teléfono o cancelar y elegir otra opción."
              : reason}
          </Body>
          <Button testID="permission-continue-button" title={perm?.blocked ? "Abrir ajustes" : "Continuar"} onPress={confirm} />
          <Button testID="permission-cancel-button" title="Ahora no" variant="ghost" onPress={() => setPerm(null)} />
        </View>
      </View>
    </Modal>
  );

  return { ask, sheet };
}

const useStyles = makeStyles((c) => ({
  bg: { flex: 1, backgroundColor: c.scrim, justifyContent: "flex-end" },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
}));
