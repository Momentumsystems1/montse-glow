import { useRef, useState } from "react";
import { Linking, Modal, View } from "react-native";
import { Camera } from "expo-camera";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Body, Button, Display } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

// Acceso a la cámara en directo: explica el motivo antes del permiso y ofrece Ajustes si está bloqueado.
export function useCameraAccess(reason: string) {
  const [state, setState] = useState<null | { blocked: boolean }>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();

  const ensure = async (): Promise<boolean> => {
    const cur = await Camera.getCameraPermissionsAsync();
    if (cur.granted) return true;
    setState({ blocked: !cur.canAskAgain });
    return new Promise((res) => (resolver.current = res));
  };

  const done = (ok: boolean) => {
    setState(null);
    resolver.current?.(ok);
    resolver.current = null;
  };

  const confirm = async () => {
    if (state?.blocked) {
      Linking.openSettings();
      return done(false);
    }
    const r = await Camera.requestCameraPermissionsAsync();
    if (r.granted) done(true);
    else setState({ blocked: !r.canAskAgain });
  };

  const sheet = (
    <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => done(false)}>
      <View style={styles.bg}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]} testID="camera-permission-sheet">
          <Feather name="camera" size={28} color={colors.brand} />
          <Display size={24}>{state?.blocked ? "Activa la cámara en Ajustes" : "Necesitamos tu cámara"}</Display>
          <Body muted>{state?.blocked ? "Has desactivado el permiso de cámara. Actívalo en los ajustes del teléfono o usa una foto de tu galería." : reason}</Body>
          <Button testID="camera-permission-continue" title={state?.blocked ? "Abrir ajustes" : "Continuar"} onPress={confirm} />
          <Button testID="camera-permission-cancel" title="Ahora no" variant="ghost" onPress={() => done(false)} />
        </View>
      </View>
    </Modal>
  );
  return { ensure, sheet };
}

const useStyles = makeStyles((c) => ({
  bg: { flex: 1, backgroundColor: c.scrim, justifyContent: "flex-end" },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
}));
