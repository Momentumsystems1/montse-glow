import { View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { Promotion, Service } from "@/src/api";
import { useApi } from "@/src/use-api";
import { STOCK, img } from "@/src/brand";
import { Rise } from "@/src/components/fx";
import { Body, Button, Display, Eyebrow, ErrorState, Loading, PressableScale, eur, fmtDate } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Protocol = { id: string; title: string; body: string; by: string; created_at: string; services: Service[] };
type Space = { protocols: Protocol[]; promotions: Promotion[] };

// Espacio privado: lo que la profesional ha preparado solo para esta clienta.
export function EspacioPanel() {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const q = useApi<Space>("/my-space");
  if (q.isLoading) return <Loading />;
  if (q.isError || !q.data) return <ErrorState onRetry={() => q.refetch()} />;
  const { protocols, promotions } = q.data;
  const empty = protocols.length === 0 && promotions.length === 0;

  return (
    <View style={{ gap: spacing.lg }} testID="my-space">
      <Image source={{ uri: STOCK.space }} style={[styles.photo, { borderRadius: radius.lg }]} contentFit="cover" transition={300} />
      <View style={styles.head}>
        <View style={styles.lock}><Feather name="lock" size={18} color={colors.brand} /></View>
        <View style={{ flex: 1 }}>
          <Display size={22}>Mi espacio privado</Display>
          <Body size={12} muted>Solo lo veis tú y tu profesional.</Body>
        </View>
      </View>

      {empty ? <Body muted testID="my-space-empty">Aquí aparecerán los protocolos, los tratamientos recomendados y las promociones que tu profesional prepare solo para ti.</Body> : null}

      {promotions.length ? <Eyebrow>Promociones solo para ti</Eyebrow> : null}
      {promotions.map((p, i) => (
        <Rise key={p.id} index={i} style={styles.card} testID={`my-promo-${p.id}`}>
          {p.image ? <Image source={{ uri: img(p.image) }} style={styles.photo} contentFit="cover" transition={300} /> : null}
          <View style={styles.pad}>
            <Display size={26} style={{ color: colors.brand }}>-{p.discount_percent}%</Display>
            <Body weight="700">{p.title}</Body>
            <Body size={13} muted>{p.description}</Body>
            {p.code ? <View style={styles.code}><Body size={12} weight="700" style={{ letterSpacing: 1.2 }}>{p.code}</Body></View> : <Body size={12} muted>Dilo en tu próxima visita para aplicarla.</Body>}
          </View>
        </Rise>
      ))}

      {protocols.length ? <Eyebrow>Mis tratamientos y protocolos</Eyebrow> : null}
      {protocols.map((p, i) => (
        <Rise key={p.id} index={i + promotions.length} style={[styles.card, styles.pad]} testID={`my-protocol-${p.id}`}>
          <Body size={11} muted style={{ letterSpacing: 1 }}>{p.by.split(" ")[0].toUpperCase()} · {fmtDate(p.created_at.slice(0, 10)).toUpperCase()}</Body>
          <Display size={20}>{p.title}</Display>
          {p.body ? <Body size={14}>{p.body}</Body> : null}
          {p.services.map((s) => (
            <PressableScale key={s.id} testID={`my-protocol-service-${s.id}`} onPress={() => router.push(`/tratamiento/${s.id}`)} style={styles.svc}>
              <Image source={{ uri: s.image }} style={styles.svcImg} contentFit="cover" transition={300} />
              <View style={{ flex: 1 }}>
                <Body size={13} weight="600" numberOfLines={1}>{s.name}</Body>
                <Body size={12} muted>{s.duration} min · {eur(s.price)}</Body>
              </View>
              <Feather name="chevron-right" size={16} color={colors.muted} />
            </PressableScale>
          ))}
          {p.services.length ? <Button testID={`my-protocol-book-${p.id}`} title="Reservar este tratamiento" icon="calendar" onPress={() => router.push({ pathname: "/reservar", params: { service: p.services[0].id } })} /> : null}
        </Rise>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  lock: { width: 44, height: 44, borderRadius: 12, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  card: { ...glassCard(c), borderRadius: radius.lg, overflow: "hidden" },
  pad: { padding: spacing.lg, gap: spacing.sm },
  photo: { height: 160, backgroundColor: c.surfaceTertiary },
  code: { alignSelf: "flex-start", borderWidth: 1, borderStyle: "dashed", borderColor: c.onBrandTertiary, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 3 },
  svc: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderTopWidth: 1, borderTopColor: c.divider, paddingTop: spacing.sm, minHeight: 56 },
  svcImg: { width: 48, height: 48, borderRadius: 10, backgroundColor: c.surfaceTertiary },
}));
