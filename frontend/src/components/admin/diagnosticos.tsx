import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SkinAnalysis, api, fileUrl } from "@/src/api";
import { useApi } from "@/src/use-api";
import { CONCERNS, SENSITIVITY, SKIN_TYPES } from "@/src/brand";
import { Body, Button, Chip, Eyebrow, Loading } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

function Card({ a, onDone }: { a: SkinAnalysis; onDone: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const [skin, setSkin] = useState(a.pre?.skin_type || "");
  const [concerns, setConcerns] = useState<string[]>(a.pre?.concerns || []);
  const [sens, setSens] = useState(a.pre?.sensitivity || "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setSkin(a.pre?.skin_type || "");
    setConcerns(a.pre?.concerns || []);
    setSens(a.pre?.sensitivity || "");
  }, [a.pre]);

  const validate = async () => {
    setBusy(true);
    try {
      await api(`/admin/skin-analyses/${a.id}/validate`, { body: { skin_type: skin, concerns, sensitivity: sens || null, note } });
      toast("Diagnóstico validado y enviado a la clienta");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card} testID={`skin-review-${a.id}`}>
      <Body weight="700" size={16}>{a.client_name}</Body>
      <View style={styles.row}>
        {a.photo_path ? <Image source={{ uri: fileUrl(a.photo_path) }} style={styles.photo} contentFit="cover" testID={`skin-review-photo-${a.id}`} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          {Object.entries(a.answers).map(([k, v]) => <Body key={k} size={12} muted>{k.replace("_", " ")}: <Body size={12} weight="600">{Array.isArray(v) ? v.join(", ") : String(v)}</Body></Body>)}
        </View>
      </View>
      {a.status === "generating" ? <Loading label="Ona está preparando la pre-evaluación..." /> : (
        <>
          <Eyebrow>Pre-evaluación de Ona · corrígela si hace falta</Eyebrow>
          {a.pre ? (
            <View style={{ gap: 2 }}>
              {a.pre.photo_quality && !a.pre.photo_quality.ok ? <Body size={12} style={{ color: colors.error }}>Foto poco fiable: {a.pre.photo_quality.issues.join(", ")}</Body> : null}
              {a.pre.observations.map((o) => <Body key={o} size={13} muted>· {o}</Body>)}
            </View>
          ) : <Body size={12} style={{ color: colors.error }}>Ona no pudo valorar este caso. Indica tú el diagnóstico.</Body>}
          <Body size={12} weight="600">Tipo de piel</Body>
          <View style={styles.tags}>{SKIN_TYPES.map((s) => <Chip key={s.id} testID={`skin-review-type-${a.id}-${s.id}`} label={s.label} selected={skin === s.id} onPress={() => setSkin(s.id)} />)}</View>
          <Body size={12} weight="600">Preocupaciones</Body>
          <View style={styles.tags}>{CONCERNS.map((c) => <Chip key={c.id} testID={`skin-review-concern-${a.id}-${c.id}`} label={c.label} selected={concerns.includes(c.id)} onPress={() => setConcerns(concerns.includes(c.id) ? concerns.filter((x) => x !== c.id) : [...concerns, c.id])} />)}</View>
          <Body size={12} weight="600">Sensibilidad</Body>
          <View style={styles.tags}>{SENSITIVITY.map((s) => <Chip key={s.id} testID={`skin-review-sens-${a.id}-${s.id}`} label={s.id[0].toUpperCase() + s.id.slice(1)} selected={sens === s.id} onPress={() => setSens(s.id)} />)}</View>
          <TextInput testID={`skin-review-note-${a.id}`} value={note} onChangeText={setNote} multiline style={styles.input} placeholder="Nota personal para la clienta (opcional)" placeholderTextColor={colors.muted} />
          <Button testID={`skin-review-validate-${a.id}`} title="Validar diagnóstico" icon="check" onPress={validate} loading={busy} disabled={!skin} />
        </>
      )}
    </View>
  );
}

export function DiagnosticosPanel({ onChange }: { onChange: () => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const q = useApi<SkinAnalysis[]>("/admin/skin-analyses");
  const refetch = q.refetch;
  const generating = (q.data || []).some((d) => d.status === "generating");
  useEffect(() => {
    if (!generating) return;
    const t = setInterval(() => refetch(), 5000);
    return () => clearInterval(t);
  }, [generating, refetch]);
  if (q.isLoading) return <Loading />;
  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => refetch()} tintColor={colors.brand} />} keyboardShouldPersistTaps="handled">
      <Body muted>La clienta ve la pre-evaluación con el aviso «pendiente de revisión». Solo pasa a ser su diagnóstico cuando la validas.</Body>
      {(q.data || []).length === 0 ? <Body muted testID="skin-review-empty">No hay pre-diagnósticos pendientes.</Body> : null}
      {(q.data || []).map((a) => <Card key={a.id} a={a} onDone={() => { refetch(); onChange(); }} />)}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: "row", gap: spacing.md },
  photo: { width: 96, height: 128, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  input: { minHeight: 72, backgroundColor: c.surface, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, padding: spacing.md, fontFamily: fonts.text, fontSize: 14, color: c.onSurface, textAlignVertical: "top" },
}));
