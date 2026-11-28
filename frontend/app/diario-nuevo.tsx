import { useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useQueryClient } from "@tanstack/react-query";
import { apiUpload } from "@/src/api";
import { miPielPath } from "@/src/brand";
import { Picked, usePhotoPicker } from "@/src/photo-picker";
import { FEELINGS } from "@/src/components/mipiel/diario";
import { Body, Button, Chip, Display, Eyebrow, Field, IconButton, PressableScale } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function DiarioNuevo() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [feeling, setFeeling] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const picker = usePhotoPicker(setPhoto);

  const save = async () => {
    if (!photo && !note.trim()) return toast("Añade una foto o una nota", "error");
    setBusy(true);
    try {
      const fields: Record<string, string> = { note: note.trim() };
      if (feeling) fields.feeling = String(feeling);
      const files: Record<string, any> = photo ? { photo: { uri: photo.uri, name: photo.fileName || "piel.jpg", mimeType: photo.mimeType || "image/jpeg" } } : {};
      await apiUpload("/diary", fields, files);
      qc.invalidateQueries({ queryKey: [miPielPath()] });
      toast("Entrada guardada en tu diario");
      router.back();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root} testID="diary-new-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="x" testID="diary-close-button" onPress={() => router.back()} />
        <Body weight="600" size={15}>Nueva entrada</Body>
        <View style={{ width: 44 }} />
      </View>
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: insets.bottom + spacing.xl }} keyboardShouldPersistTaps="handled">
        <View>
          <Display size={30}>¿Cómo está</Display>
          <Display size={30} italic style={{ color: colors.brand, marginTop: -6 }}>tu piel hoy?</Display>
        </View>

        {photo ? (
          <View style={styles.preview}>
            <Image source={{ uri: photo.uri }} style={styles.previewImg} contentFit="cover" testID="diary-photo-preview" />
            <PressableScale testID="diary-remove-photo" onPress={() => setPhoto(null)} style={styles.remove}>
              <Feather name="x" size={18} color={colors.onSurface} />
            </PressableScale>
          </View>
        ) : (
          <View style={styles.pickRow}>
            <PressableScale testID="diary-camera-button" onPress={() => picker.ask("camera")} style={styles.pick}>
              <Feather name="camera" size={24} color={colors.brand} />
              <Body weight="600" size={14}>Hacer foto</Body>
            </PressableScale>
            <PressableScale testID="diary-gallery-button" onPress={() => picker.ask("library")} style={styles.pick}>
              <Feather name="image" size={24} color={colors.brand} />
              <Body weight="600" size={14}>Galería</Body>
            </PressableScale>
          </View>
        )}
        <Body size={12} muted>Consejo: misma luz natural y sin maquillaje para comparar mejor.</Body>

        <View style={{ gap: spacing.sm }}>
          <Eyebrow>La noto</Eyebrow>
          <View style={styles.feelings}>
            {FEELINGS.map((f, i) => <Chip key={f} testID={`diary-feeling-${i + 1}`} label={f} selected={feeling === i + 1} onPress={() => setFeeling(feeling === i + 1 ? null : i + 1)} />)}
          </View>
        </View>

        <Field testID="diary-note-input" label="Notas (opcional)" value={note} onChangeText={setNote} placeholder="Qué he usado, cómo he dormido, cambios que noto..." multiline style={{ minHeight: 100, paddingTop: spacing.md, textAlignVertical: "top" }} />
        <Button testID="diary-save-button" title="Guardar en mi diario" onPress={save} loading={busy} />
      </KeyboardAwareScrollView>
      {picker.sheet}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  pickRow: { flexDirection: "row", gap: spacing.md },
  pick: { flex: 1, height: 120, borderRadius: radius.lg, ...glassCard(c), alignItems: "center", justifyContent: "center", gap: spacing.sm, borderWidth: 1, borderColor: c.border, borderStyle: "dashed" },
  preview: { alignSelf: "center" },
  previewImg: { width: 210, height: 280, borderRadius: radius.lg, ...glassCard(c) },
  remove: { position: "absolute", top: spacing.sm, right: spacing.sm, width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  feelings: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
}));
