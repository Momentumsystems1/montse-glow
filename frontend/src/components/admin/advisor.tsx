import { useEffect, useState } from "react";
import { RefreshControl, TextInput, View } from "react-native";
import { Image } from "expo-image";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { api, fileUrl, tokenSync } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Eyebrow, Loading } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

function DraftCard({ d, onDone }: { d: any; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [text, setText] = useState(d.ai_draft || "");
  const [busy, setBusy] = useState(false);
  useEffect(() => setText(d.ai_draft || ""), [d.ai_draft]);

  const approve = async () => {
    setBusy(true);
    try {
      await api(`/admin/advisor/${d.id}/approve`, { body: { content: text } });
      toast("Respuesta enviada a la clienta");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  const regen = async () => {
    await api(`/admin/advisor/${d.id}/regenerate`, { method: "POST" });
    toast("Generando una nueva propuesta...", "info");
    onDone();
  };

  const q = d.question || {};
  return (
    <View style={styles.card} testID={`advice-draft-${d.id}`}>
      <Body weight="700">{d.client_name}</Body>
      <View style={styles.qRow}>
        {q.photo_path ? <Image source={{ uri: fileUrl(q.photo_path), headers: { Authorization: `Bearer ${tokenSync()}` } }} style={styles.photo} contentFit="cover" testID={`advice-photo-${d.id}`} /> : null}
        <Body style={{ flex: 1 }} muted>{q.content || "(Solo foto)"}</Body>
      </View>
      <View style={styles.aiLabel}>
        <Feather name="aperture" size={13} color={colors.brand} />
        <Eyebrow>Respuesta de Ona · edítala si quieres</Eyebrow>
      </View>
      {d.status === "generating" ? (
        <Loading label="Ona está analizando..." />
      ) : (
        <>
          <TextInput testID={`advice-edit-input-${d.id}`} value={text} onChangeText={setText} multiline style={styles.input} placeholder="Escribe la respuesta para la clienta" placeholderTextColor={colors.muted} />
          {d.error ? <Body size={12} style={{ color: colors.error }}>Ona no pudo responder. Escribe la respuesta o regenera.</Body> : null}
          <View style={styles.actions}>
            <Button testID={`approve-advice-${d.id}`} title="Aprobar y enviar" icon="send" onPress={approve} loading={busy} disabled={text.trim().length < 2} style={{ flex: 1, minHeight: 44 }} />
            <Button testID={`regenerate-advice-${d.id}`} title="Regenerar" variant="secondary" onPress={regen} style={{ minHeight: 44 }} />
          </View>
        </>
      )}
    </View>
  );
}

export function AdvisorPanel({ onChange }: { onChange: () => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const q = useApi<any[]>("/admin/advisor/queue");
  const generating = (q.data || []).some((d) => d.status === "generating");
  useEffect(() => {
    if (!generating) return;
    const t = setInterval(() => q.refetch(), 5000);
    return () => clearInterval(t);
  }, [generating, q]);
  const done = () => {
    q.refetch();
    onChange();
  };
  if (q.isLoading) return <Loading />;
  return (
    <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xl }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={done} tintColor={colors.brand} />}>
      <Body muted>La clienta ya ve la respuesta de Ona marcada como provisional. Pasa a definitiva cuando la apruebas o la corriges.</Body>
      {(q.data || []).length === 0 ? <Body muted testID="advice-queue-empty">No hay consultas pendientes.</Body> : null}
      {(q.data || []).map((d) => <DraftCard key={d.id} d={d} onDone={done} />)}
    </KeyboardAwareScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  qRow: { flexDirection: "row", gap: spacing.md },
  photo: { width: 90, height: 120, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  aiLabel: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.sm },
  input: { minHeight: 180, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, padding: spacing.md, fontFamily: fonts.text, fontSize: 14, color: c.onSurface, textAlignVertical: "top", backgroundColor: c.surface },
  actions: { flexDirection: "row", gap: spacing.sm },
}));
