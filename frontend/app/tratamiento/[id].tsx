import { ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { Service } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Display, ErrorState, Eyebrow, IconButton, Loading, OnaNote, eur } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Detail = Service & { detail: { intro: string; for_whom: string[]; benefits: string[]; steps: string[]; aftercare: string[]; not_recommended: string[]; frequency: string; reviewed?: boolean } };

export default function Tratamiento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const q = useApi<Detail>(id ? `/services/${id}/detail` : null);
  const s = q.data;

  const List = ({ title, items, icon, tone }: { title: string; items: string[]; icon: any; tone?: "error" }) =>
    items?.length ? (
      <View style={{ gap: spacing.sm }}>
        <Eyebrow style={tone ? { color: colors.error } : undefined}>{title}</Eyebrow>
        {items.map((t, i) => (
          <View key={t} style={styles.li}>
            {icon === "n" ? <View style={styles.num}><Body size={12} weight="700">{i + 1}</Body></View> : <Feather name={icon} size={16} color={tone ? colors.error : colors.brand} style={{ marginTop: 3 }} />}
            <Body style={{ flex: 1 }}>{t}</Body>
          </View>
        ))}
      </View>
    ) : null;

  return (
    <View style={styles.root} testID="treatment-screen">
      <TechnicalBackground />
      {q.isLoading ? <Loading label="Preparando la ficha del tratamiento..." /> : q.isError || !s ? <ErrorState onRetry={() => q.refetch()} /> : (
        <>
          <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
            <View style={styles.hero}>
              <Image source={{ uri: s.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
              <LinearGradient colors={[colors.veil, colors.surface]} locations={[0.5, 1]} style={StyleSheet.absoluteFill} />
            </View>
            <View style={styles.body}>
              <View>
                <Eyebrow>{s.category}</Eyebrow>
                <Display size={28} testID="treatment-name">{s.name}</Display>
              </View>
              <View style={styles.stats}>
                <View style={styles.stat}><Body size={11} muted style={styles.caps}>DURACIÓN</Body><Display size={22}>{s.duration} min</Display></View>
                <View style={styles.stat}><Body size={11} muted style={styles.caps}>PRECIO</Body><Display size={22}>{eur(s.price)}</Display></View>
              </View>
              <Body style={{ lineHeight: 23, fontSize: 15 }}>{s.detail.intro || s.description}</Body>
              <List title="Para quién es" items={s.detail.for_whom} icon="user" />
              <List title="Beneficios" items={s.detail.benefits} icon="check" />
              <List title="Cómo es la sesión" items={s.detail.steps} icon="n" />
              <List title="Cuidados posteriores" items={s.detail.aftercare} icon="heart" />
              <List title="Cuándo no es recomendable" items={s.detail.not_recommended} icon="alert-circle" tone="error" />
              {s.detail.frequency ? <View style={styles.freq}><Feather name="repeat" size={18} color={colors.brand} /><Body style={{ flex: 1 }} weight="500">{s.detail.frequency}</Body></View> : null}
              {!s.detail.reviewed ? <OnaNote testID="treatment-ona-note" text="Ficha orientativa preparada por Ona. No es definitiva hasta que Montse la apruebe; en tu cita te lo explicará en persona." /> : null}
            </View>
          </ScrollView>
          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
            <Button testID="treatment-book-button" title="Reservar este tratamiento" icon="calendar" onPress={() => router.push({ pathname: "/reservar", params: { service: s.id } })} />
          </View>
        </>
      )}
      <View style={[styles.back, { top: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="treatment-back" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  back: { position: "absolute", left: spacing.xl },
  hero: { height: 220, backgroundColor: c.surfaceSecondary },
  body: { paddingHorizontal: spacing.xl, gap: spacing.lg, marginTop: -spacing.xl },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  caps: { letterSpacing: 1 },
  li: { flexDirection: "row", gap: spacing.sm },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  freq: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: c.divider, backgroundColor: c.surface },
}));
