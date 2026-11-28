import { useEffect, useState } from "react";
import { Linking, RefreshControl, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MiPiel } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { CONCERNS, SKIN_TYPES, labelOf, miPielPath } from "@/src/brand";
import { SKIN_ASSESSMENT_REQUEST_URL } from "@/src/assessment";
import { Body, Button, Chip, Display, ErrorState, Eyebrow, IconButton, Loading, PressableScale } from "@/src/components/ui";
import { RutinaPanel } from "@/src/components/mipiel/rutina";
import { DiarioPanel } from "@/src/components/mipiel/diario";
import { ConsejosPanel } from "@/src/components/mipiel/consejos";
import { ClubPanel } from "@/src/components/mipiel/club";
import { Rise } from "@/src/components/fx";
import { EspacioPanel } from "@/src/components/mipiel/espacio";
import { TAB_SPACE, glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const TABS = [["espacio", "Mi espacio"], ["rutina", "Rutina"], ["diario", "Diario"], ["consejos", "Consejos"], ["club", "Club"]] as const;
type TabKey = (typeof TABS)[number][0];

export default function MiPielScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [tab, setTab] = useState<TabKey>("rutina");
  const q = useApi<MiPiel>(miPielPath());
  const bottomChrome = insets.bottom + TAB_SPACE;
  const d = q.data;

  useEffect(() => {
    if (params.tab && TABS.some(([k]) => k === params.tab)) setTab(params.tab as TabKey);
  }, [params.tab]);

  return (
    <View style={styles.root} testID="mi-piel-screen">
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={{ flex: 1 }}>
          <Eyebrow>El espacio de {user?.name?.split(" ")[0]}</Eyebrow>
          <Display size={36}>Mi piel</Display>
        </View>
        <IconButton testID="mi-piel-account-button" name="user" onPress={() => router.push("/cuenta")} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chipContent}>
        {TABS.map(([k, label]) => (
          <Chip key={k} testID={`mi-piel-tab-${k}`} label={k === "consejos" && d?.unread_advice ? `${label} · ${d.unread_advice}` : label} selected={tab === k} onPress={() => setTab(k)} />
        ))}
      </ScrollView>
      {q.isLoading ? (
        <Loading />
      ) : q.isError || !d ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.xl, paddingTop: spacing.sm, gap: spacing.xl, paddingBottom: bottomChrome }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}
          showsVerticalScrollIndicator={false}
        >
          {!user?.skin_validated && d.profile.skin_type ? (
            <View style={styles.assessment} testID="mi-piel-assessment-priority">
              <Eyebrow>Tu próximo paso</Eyebrow>
              <Display size={23}>Valoración profesional con Montse</Display>
              <Body size={13}>Tu resultado es orientativo. Montse debe valorar presencialmente tu piel antes de confirmar el perfil y personalizar los cuidados.</Body>
              <Button testID="mi-piel-assessment-book" title="Solicitar cita con Montse" icon="calendar" onPress={() => Linking.openURL(SKIN_ASSESSMENT_REQUEST_URL).catch(() => {})} />
              <Body size={11} muted>Solicitud por WhatsApp; el centro confirmará la cita.</Body>
            </View>
          ) : null}
          {tab === "rutina" ? (
            <Rise style={styles.profile} testID="mi-piel-profile-card">
              <View style={styles.profileTop}>
                <View style={styles.profileIcon}><Feather name="droplet" size={20} color={colors.brand} /></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Body size={11} weight="600" style={{ letterSpacing: 1.2, color: user?.skin_validated ? colors.success : colors.brand }} testID="mi-piel-profile-status">
                    {!d.profile.skin_type ? "MI PERFIL" : user?.skin_validated ? "DIAGNÓSTICO VALIDADO POR MONTSE" : "PRE-EVALUACIÓN · PENDIENTE DE MONTSE"}
                  </Body>
                  <Display size={22}>{d.profile.skin_type ? `${user?.skin_validated ? "Piel" : "Posible piel"} ${labelOf(SKIN_TYPES, d.profile.skin_type).toLowerCase()}` : "Diagnóstico pendiente"}</Display>
                  <Body size={12} muted numberOfLines={2}>{d.profile.concerns.length ? d.profile.concerns.map((c) => labelOf(CONCERNS, c)).join(" · ") : "Foto guiada y cuestionario en 2 minutos"}</Body>
                </View>
              </View>
              <View style={styles.profileBtns}>
                <Button testID="mi-piel-analysis-button" title="Analizar piel" icon="camera" onPress={() => router.push("/analisis")} style={styles.smallBtn} />
                <Button testID="mi-piel-prediagnosis-button" title="Ver resultado" variant="secondary" onPress={() => router.push("/prediagnostico")} style={styles.smallBtn} />
              </View>
              <PressableScale testID="mi-piel-scanner-link" onPress={() => router.push("/escaner")} style={styles.scanLink}>
                <Feather name="maximize" size={16} color={colors.onSurface} />
                <Body size={13} weight="600" style={{ flex: 1 }}>Escanear un producto y ver sus ingredientes</Body>
                <Feather name="chevron-right" size={16} color={colors.muted} />
              </PressableScale>
              <PressableScale testID="mi-piel-shelf-link" onPress={() => router.push("/neceser")} style={styles.scanLink}>
                <Feather name="archive" size={16} color={colors.onSurface} />
                <Body size={13} weight="600" style={{ flex: 1 }}>Mi neceser: productos, conflictos y comparador</Body>
                <Feather name="chevron-right" size={16} color={colors.muted} />
              </PressableScale>
            </Rise>
          ) : null}
          <Rise key={tab} index={1}>
            {tab === "rutina" && <RutinaPanel data={d} />}
            {tab === "diario" && <DiarioPanel data={d} />}
            {tab === "consejos" && <ConsejosPanel data={d} />}
            {tab === "club" && <ClubPanel />}
            {tab === "espacio" && <EspacioPanel />}
          </Rise>
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: spacing.xl },
  chipRow: { height: 60, flexGrow: 0, flexShrink: 0 },
  chipContent: { gap: spacing.sm, paddingHorizontal: spacing.xl, alignItems: "center", height: 60 },
  assessment: { gap: spacing.md, borderRadius: radius.lg, padding: spacing.lg, backgroundColor: c.brandTertiary, borderWidth: 1.5, borderColor: c.borderStrong },
  profile: { gap: spacing.md, borderRadius: radius.lg, ...glassCard(c), padding: spacing.lg },
  profileTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  profileBtns: { flexDirection: "row", gap: spacing.sm },
  smallBtn: { flex: 1, minHeight: 46, paddingHorizontal: spacing.md },
  scanLink: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44, borderTopWidth: 1, borderTopColor: c.divider, paddingTop: spacing.sm },
  profileIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
}));
