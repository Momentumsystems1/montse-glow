import { useEffect } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SkinAnalysis } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { CONCERNS, SKIN_TYPES, labelOf } from "@/src/brand";
import { Body, Button, Display, ErrorState, Eyebrow, IconButton, Loading } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Prediagnostico() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{next?: string}>();
  const onaReturn = next?.startsWith("ona") ? (next === "ona-diagnostico" ? "/ona-bienvenida?stage=treatment&next=diagnostico" : next === "ona-laser" ? "/ona-bienvenida?stage=treatment&next=laser" : "/ona-bienvenida?stage=treatment") : null;
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const { refresh } = useAuth();
  const q = useApi<SkinAnalysis | null>("/skin-analysis/latest");
  const a = q.data;
  const refetch = q.refetch;
  const waiting = a?.status === "generating";
  const validated = a?.status === "validated";

  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => refetch(), 4000);
    return () => clearInterval(t);
  }, [waiting, refetch]);
  useEffect(() => {
    if (validated) refresh();
  }, [validated, refresh]);

  const pre = a?.pre;
  const fin = a?.final;
  const Level = ({ label, value }: { label: string; value?: string }) => (
    <View style={styles.stat}><Body size={11} muted style={{ letterSpacing: 1 }}>{label}</Body><Display size={22}>{value || "—"}</Display></View>
  );

  return (
    <View style={styles.root} testID="prediagnosis-screen">
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="prediagnosis-back" onPress={() => router.back()} />
        <Body weight="600" size={15}>{validated ? "Mi diagnóstico de piel" : "Pre-diagnóstico de piel"}</Body>
        <View style={{ width: 44 }} />
      </View>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorState onRetry={() => refetch()} /> : !a ? (
        <View style={styles.empty}>
          <Display size={28} style={{ textAlign: "center" }}>Aún no tienes pre-diagnóstico</Display>
          <Body muted style={{ textAlign: "center" }}>Una foto guiada y un breve cuestionario. Después, Montse lo revisa personalmente.</Body>
          <Button testID="prediagnosis-start" title="Empezar" onPress={() => router.replace("/analisis")} style={{ alignSelf: "stretch" }} />
        </View>
      ) : waiting ? (
        <View style={styles.empty} testID="prediagnosis-generating"><Loading label="Analizando tu foto y tus respuestas..." /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: insets.bottom + spacing.xxl }}>
          {validated && fin ? (
            <>
              <View style={[styles.banner, { borderColor: colors.success }]} testID="prediagnosis-validated">
                <Feather name="check-circle" size={22} color={colors.success} />
                <Body size={13} style={{ flex: 1 }}><Body size={13} weight="700">Diagnóstico validado por {fin.validated_by}</Body> el {fin.validated_at.slice(8, 10)}/{fin.validated_at.slice(5, 7)}.</Body>
              </View>
              <View>
                <Eyebrow>Tu tipo de piel</Eyebrow>
                <Display size={38} testID="prediagnosis-skin-type">Piel {labelOf(SKIN_TYPES, fin.skin_type).toLowerCase()}</Display>
              </View>
              {fin.concerns.length ? <View style={styles.tags}>{fin.concerns.map((c) => <View key={c} style={styles.tag}><Body size={13}>{labelOf(CONCERNS, c)}</Body></View>)}</View> : null}
              {fin.note ? (
                <View style={styles.note}>
                  <Eyebrow>Nota de {fin.validated_by}</Eyebrow>
                  <Display size={20} italic>«{fin.note}»</Display>
                </View>
              ) : null}
            </>
          ) : (
            <>
              <View style={[styles.banner, styles.pending]} testID="prediagnosis-pending-banner">
                <Feather name="alert-circle" size={22} color={colors.onBrandTertiary} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Body size={14} weight="700" style={{ color: colors.onBrandTertiary }}>Pendiente de revisión por Montse</Body>
                  <Body size={13} style={{ color: colors.onBrandTertiary }}>Esto es una pre-evaluación automática orientativa. No la tomes como un diagnóstico hasta que Montse la revise. Te avisaremos.</Body>
                </View>
              </View>
              {!pre ? (
                <Body muted testID="prediagnosis-no-pre">No pudimos generar la pre-evaluación automática. Montse revisará tu foto y tus respuestas directamente.</Body>
              ) : (
                <>
                  <View>
                    <Eyebrow>Pre-evaluación · fiabilidad {pre.confidence}</Eyebrow>
                    <Display size={34} testID="prediagnosis-skin-type">Posible piel {labelOf(SKIN_TYPES, pre.skin_type).toLowerCase()}</Display>
                  </View>
                  {pre.photo_quality && !pre.photo_quality.ok ? (
                    <View style={styles.note} testID="prediagnosis-photo-issues">
                      <Body weight="600">La foto no era ideal</Body>
                      <Body size={13} muted>{pre.photo_quality.issues.join(". ")}. Puedes repetirla para una valoración más fiable.</Body>
                    </View>
                  ) : null}
                  <View style={styles.stats}>
                    <Level label="HIDRATACIÓN" value={pre.hydration} />
                    <Level label="GRASA" value={pre.oiliness} />
                    <Level label="SENSIBILIDAD" value={pre.sensitivity} />
                  </View>
                  {pre.concerns.length ? <View style={styles.tags}>{pre.concerns.map((c) => <View key={c} style={styles.tag}><Body size={13}>{labelOf(CONCERNS, c)}</Body></View>)}</View> : null}
                  <View style={{ gap: spacing.sm }}>
                    <Eyebrow>Lo que hemos observado</Eyebrow>
                    {pre.observations.map((o) => <View key={o} style={styles.li}><Feather name="eye" size={15} color={colors.brand} style={{ marginTop: 3 }} /><Body style={{ flex: 1 }}>{o}</Body></View>)}
                  </View>
                  {pre.see_professional ? <View style={styles.note}><Body size={13}>{pre.see_professional}</Body></View> : null}
                </>
              )}
            </>
          )}
          <Button testID="prediagnosis-repeat" title="Repetir pre-diagnóstico" icon="camera" variant="secondary" onPress={() => router.replace("/analisis")} />
          {onaReturn ? <Button testID="prediagnosis-ona-continue" title="Continuar con Ona" onPress={() => router.replace(onaReturn)} /> : null}
          <Button testID="prediagnosis-book" title="Reservar una valoración en cabina" variant="ghost" onPress={() => router.push("/reservar?intent=diagnostico")} />
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  banner: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderWidth: 1.5, borderRadius: radius.lg, padding: spacing.lg },
  pending: { backgroundColor: c.brandTertiary, borderColor: c.borderStrong },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tag: { borderWidth: 1, borderColor: c.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  note: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  li: { flexDirection: "row", gap: spacing.sm },
}));
