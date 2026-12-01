import { ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { useApi } from "@/src/use-api";
import { useAuth } from "@/src/auth";
import { SKIN_TYPES, labelOf } from "@/src/brand";
import { Body, Button, Display, ErrorState, Eyebrow, IconButton, Loading } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Ingredient = {
  name: string; common: string; also_known: string[]; category: string; what_is: string; what_for: string; how_it_works: string; benefits: string[]; good_for: string[];
  cautions: string; contraindications: string; combine_with: string[]; avoid_with: string[]; origin: string; irritancy: string; comedogenic: number;
  for_you: { level: "ok" | "precaucion"; reasons: string[]; has_profile: boolean };
};

export default function Ingrediente() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const { user } = useAuth();
  const q = useApi<Ingredient>(name ? `/ingredients/${encodeURIComponent(name)}` : null);
  const d = q.data;
  const warn = d?.for_you.level === "precaucion";

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={{ gap: spacing.sm }}>
      <Eyebrow>{title}</Eyebrow>
      {children}
    </View>
  );
  const Tags = ({ items, tone }: { items: string[]; tone?: "error" }) => (
    <View style={styles.tags}>
      {items.map((t) => <View key={t} style={[styles.tag, tone && { borderColor: colors.error }]}><Body size={13}>{t}</Body></View>)}
    </View>
  );

  return (
    <View style={styles.root} testID="ingredient-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="ingredient-back" onPress={() => router.back()} />
        <Body weight="600" size={15}>Ficha del ingrediente</Body>
        <View style={{ width: 44 }} />
      </View>
      {q.isLoading ? <Loading label="Preparando la ficha del ingrediente..." /> : q.isError || !d ? (
        <ErrorState onRetry={() => q.refetch()} label={(q.error as any)?.message || "No pudimos cargar la ficha."} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: insets.bottom + spacing.xxl }}>
          <View style={{ gap: 2 }}>
            <Eyebrow>{d.category}</Eyebrow>
            <Display size={34} testID="ingredient-name">{d.common ? d.common[0].toUpperCase() + d.common.slice(1) : d.name}</Display>
            <Body size={12} muted style={{ letterSpacing: 1 }}>{d.name.toUpperCase()}</Body>
            {d.also_known?.length ? <Body size={13} muted>También: {d.also_known.join(", ")}</Body> : null}
          </View>

          <View style={[styles.you, { borderColor: warn ? colors.warning : colors.success }]} testID="ingredient-for-you">
            <Feather name={warn ? "alert-circle" : "check-circle"} size={22} color={warn ? colors.warning : colors.success} />
            <View style={{ flex: 1, gap: 2 }}>
              <Body weight="700" size={15}>{!d.for_you.has_profile ? "Sin perfil de piel todavía" : warn ? "Precaución para tu piel" : `Sin contraindicaciones conocidas para piel ${labelOf(SKIN_TYPES, user?.skin_type).toLowerCase()}`}</Body>
              <Body size={13} muted>{!d.for_you.has_profile ? "Haz tu pre-diagnóstico y te diremos si te conviene." : warn ? d.for_you.reasons.join("; ") + "." : "Según tu perfil actual. Introduce siempre los productos nuevos poco a poco."}</Body>
            </View>
          </View>

          <Section title="Qué es"><Body style={styles.p}>{d.what_is}</Body></Section>
          <Section title="Para qué sirve"><Body style={styles.p}>{d.what_for}</Body></Section>
          <Section title="Cómo actúa en la piel"><Body style={styles.p}>{d.how_it_works}</Body></Section>
          {d.benefits?.length ? (
            <Section title="Beneficios">
              {d.benefits.map((b) => (
                <View key={b} style={styles.li}><Feather name="check" size={16} color={colors.brand} /><Body style={{ flex: 1 }}>{b}</Body></View>
              ))}
            </Section>
          ) : null}
          {d.good_for?.length ? <Section title="Indicado para"><Tags items={d.good_for} /></Section> : null}

          <View style={styles.stats}>
            <View style={styles.stat}><Body size={11} muted style={styles.caps}>IRRITACIÓN</Body><Display size={22}>{d.irritancy}</Display></View>
            <View style={styles.stat}><Body size={11} muted style={styles.caps}>OBSTRUYE POROS</Body><Display size={22}>{d.comedogenic} / 5</Display></View>
            <View style={styles.stat}><Body size={11} muted style={styles.caps}>ORIGEN</Body><Body weight="600" numberOfLines={2}>{d.origin}</Body></View>
          </View>

          {d.cautions ? <Section title="Precauciones"><Body style={styles.p}>{d.cautions}</Body></Section> : null}
          {d.contraindications ? (
            <View style={styles.contra} testID="ingredient-contraindications">
              <Eyebrow style={{ color: colors.error }}>Cuándo no es recomendable</Eyebrow>
              <Body style={styles.p}>{d.contraindications}</Body>
            </View>
          ) : null}
          {d.combine_with?.length ? <Section title="Combina bien con"><Tags items={d.combine_with} /></Section> : null}
          {d.avoid_with?.length ? <Section title="Mejor no mezclar con"><Tags items={d.avoid_with} tone="error" /></Section> : null}

          <Button testID="ingredient-ask-button" title="Preguntar a Ona" icon="message-circle" variant="secondary" onPress={() => router.push("/asesora")} />
          <Body size={12} muted>Ficha orientativa preparada por Ona. No es definitiva ni sustituye el consejo de Montse o de tu dermatólogo.</Body>
        </ScrollView>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  you: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderWidth: 1.5, borderRadius: radius.lg, padding: spacing.lg },
  p: { lineHeight: 23, fontSize: 15 },
  li: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tag: { borderWidth: 1, borderColor: c.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 8 },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  caps: { letterSpacing: 1 },
  contra: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderLeftWidth: 3, borderLeftColor: c.error },
}));
