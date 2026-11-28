import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { Appointment, MiPiel, Product, Promotion, Tip, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { OnaHelper } from "@/src/components/ona-helper";
import { CONCERNS, SKIN_TYPES, img, labelOf, miPielPath, todayIso } from "@/src/brand";
import { Avatar, Body, Display, Eyebrow, IconButton, PressableScale, StatusPill, Wordmark, eur, fmtLong } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { usesNativeTabs } from "@/src/navigation";

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const cart = useCart();
  const appts = useApi<Appointment[]>("/appointments/mine");
  const promos = useApi<Promotion[]>("/promotions");
  const tips = useApi<Tip[]>("/tips");
  const products = useApi<Product[]>("/products");
  const loyalty = useApi<any>("/loyalty");
  const piel = useApi<MiPiel>(miPielPath());
  const notifs = useApi<any[]>("/notifications");
  const alert = (notifs.data || []).find((n) => !n.read);
  const dismiss = async () => {
    await api("/notifications/read", { method: "POST" }).catch(() => {});
    notifs.refetch();
  };
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;

  const today = todayIso();
  const next = (appts.data || []).filter((a) => ["pending", "confirmed"].includes(a.status) && a.date >= today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  const refetchAll = () => [appts, promos, tips, products, loyalty, piel, notifs].forEach((q) => q.refetch());
  const first = user?.name?.split(" ")[0] ?? "";
  const hour = new Date().getHours();
  const greet = hour < 14 ? "Buenos días" : hour < 21 ? "Buenas tardes" : "Buenas noches";
  const r = piel.data?.routine;
  const total = r ? r.am.length + r.pm.length : 0;
  const doneCount = r?.done.length ?? 0;
  const unread = piel.data?.unread_advice ?? 0;

  const quick = [
    { id: "book", icon: "calendar", label: "Reservar", go: () => router.push("/reservar") },
    { id: "scan", icon: "maximize", label: "Escanear", go: () => router.push("/escaner") },
    { id: "skin", icon: "camera", label: "Analizar piel", go: () => router.push("/analisis") },
    { id: "treatments", icon: "book-open", label: "Tratamientos", go: () => router.push("/tratamientos") },
    { id: "shelf", icon: "archive", label: "Mi neceser", go: () => router.push("/neceser") },
    { id: "club", icon: "award", label: "Club", go: () => router.push({ pathname: "/(tabs)/mi-piel", params: { tab: "club" } }) },
    { id: "ona", icon: "message-square", label: "Ona", go: () => router.push("/asesora") },
    { id: "advice", icon: "message-circle", label: "Consejos", go: () => router.push({ pathname: "/(tabs)/mi-piel", params: { tab: "consejos" } }), badge: unread },
  ];

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <PressableScale testID="home-account-button" onPress={() => router.push("/cuenta")}>
          <Avatar name={user?.name || "M"} size={40} />
        </PressableScale>
        <Wordmark size={12} />
        <IconButton testID="home-cart-button" name="shopping-bag" badge={cart.count} onPress={() => router.push("/carrito")} />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomChrome + spacing.xxl }}
        refreshControl={<RefreshControl refreshing={appts.isRefetching} onRefresh={refetchAll} tintColor={colors.brand} />}
        showsVerticalScrollIndicator={false}
      >
        {alert ? (
          <PressableScale testID="home-alert" onPress={() => { dismiss(); if (alert.action_url) router.push(alert.action_url); }} style={styles.alert}>
            <Feather name="bell" size={18} color={colors.onSurfaceInverse} />
            <View style={{ flex: 1 }}>
              <Body size={14} weight="700" style={{ color: colors.onSurfaceInverse }}>{alert.title}</Body>
              <Body size={12} style={{ color: colors.border }}>{alert.message}</Body>
            </View>
            <PressableScale testID="home-alert-dismiss" onPress={dismiss} style={styles.alertX}><Feather name="x" size={16} color={colors.onSurfaceInverse} /></PressableScale>
          </PressableScale>
        ) : null}
        <Animated.View entering={FadeInDown.duration(500)} style={styles.greet}>
          <Eyebrow>{greet}</Eyebrow>
          <Display size={36} testID="home-greeting">{first},</Display>
          <Display size={36} italic style={{ color: colors.brand, marginTop: -8 }}>tu piel te espera</Display>
          {user?.skin_type ? (
            <PressableScale testID="home-skin-profile" onPress={() => router.push("/(tabs)/mi-piel")} style={styles.profile}>
              <Feather name="droplet" size={13} color={colors.onBrandTertiary} />
              <Body size={12} weight="600" style={{ color: colors.onBrandTertiary }} numberOfLines={1}>
                Piel {labelOf(SKIN_TYPES, user.skin_type).toLowerCase()}{(user.concerns || []).slice(0, 2).map((c) => ` · ${labelOf(CONCERNS, c)}`).join("")}
              </Body>
            </PressableScale>
          ) : null}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(500)}>
          <OnaHelper name={first} />
        </Animated.View>

        {!user?.skin_type ? (
          <PressableScale testID="home-quiz-cta" onPress={() => router.push("/diagnostico")} style={styles.quiz}>
            <View style={{ flex: 1 }}>
              <Body weight="600" size={15}>Haz tu diagnóstico de piel</Body>
              <Body size={13} muted>2 minutos para una rutina y consejos hechos para ti.</Body>
            </View>
            <Feather name="arrow-right" size={20} color={colors.onSurface} />
          </PressableScale>
        ) : null}

        <Animated.View entering={FadeInDown.delay(140).duration(500)} style={styles.quick}>
          {quick.map((q) => (
            <PressableScale key={q.id} testID={`home-quick-${q.id}`} onPress={q.go} style={styles.quickItem}>
              <View style={styles.quickIcon}>
                <Feather name={q.icon as any} size={20} color={colors.onSurface} />
                {q.badge ? <View style={styles.dot} testID="home-advice-badge"><Body size={10} weight="700" style={{ color: colors.onBrandPrimary }}>{q.badge}</Body></View> : null}
              </View>
              <Body size={12} weight="500" style={{ textAlign: "center" }}>{q.label}</Body>
            </PressableScale>
          ))}
        </Animated.View>

        <View style={styles.section}>
          <Eyebrow>Tu próxima cita</Eyebrow>
          {next ? (
            <PressableScale testID="home-next-appointment" onPress={() => router.push("/(tabs)/citas")} style={styles.ticket}>
              <View style={styles.ticketDate}>
                <Body size={11} weight="600" style={{ color: colors.brandSecondary, letterSpacing: 1 }}>{fmtLong(next.date).split(" ")[0].slice(0, 3).toUpperCase()}</Body>
                <Display size={30} style={{ color: colors.onSurfaceInverse }}>{Number(next.date.slice(8))}</Display>
                <Body size={12} style={{ color: colors.onSurfaceInverse }}>{next.start}</Body>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Body size={16} weight="600" style={{ color: colors.onSurfaceInverse }}>{next.service_name}</Body>
                <Body size={13} style={{ color: colors.border }}>con {next.staff_name} · {next.duration} min</Body>
                <StatusPill status={next.status} />
              </View>
              <Feather name="chevron-right" size={20} color={colors.onSurfaceInverse} />
            </PressableScale>
          ) : (
            <PressableScale testID="home-book-cta" onPress={() => router.push("/reservar")} style={styles.bookCard}>
              <View style={{ flex: 1, gap: 4 }}>
                <Display size={22}>Reserva tu momento</Display>
                <Body muted size={13}>Te proponemos los mejores huecos de la agenda. Elígelos y suma +20 puntos.</Body>
              </View>
              <View style={styles.arrow}><Feather name="plus" size={22} color={colors.onSurfaceInverse} /></View>
            </PressableScale>
          )}
        </View>

        {r && total > 0 ? (
          <View style={styles.section}>
            <PressableScale testID="home-routine-card" onPress={() => router.push("/(tabs)/mi-piel")} style={styles.routine}>
              <View style={styles.rowBetween}>
                <Eyebrow>Mi rutina de hoy</Eyebrow>
                {r.streak > 0 ? <Body size={12} weight="600" style={{ color: colors.brand }}>{r.streak} {r.streak === 1 ? "día seguido" : "días seguidos"}</Body> : null}
              </View>
              <Display size={24}>{doneCount === total ? "Rutina completada" : `${doneCount} de ${total} pasos`}</Display>
              <View style={styles.bar}><View style={[styles.barFill, { width: `${(doneCount / total) * 100}%` }]} /></View>
            </PressableScale>
          </View>
        ) : null}

        {(promos.data?.length ?? 0) > 0 && (
          <View style={styles.sectionNoPad}>
            <Eyebrow style={styles.padH}>Solo para ti</Eyebrow>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
              {promos.data!.map((p) => (
                <View key={p.id} style={styles.promo} testID={`promo-card-${p.id}`}>
                  <Display size={46} style={{ color: colors.onBrandTertiary }}>-{p.discount_percent}%</Display>
                  <Body size={16} weight="600">{p.title}</Body>
                  <Body size={13} muted numberOfLines={3}>{p.description}</Body>
                  {p.code ? <View style={styles.code}><Body size={12} weight="700" style={{ letterSpacing: 1.5 }}>{p.code}</Body></View> : null}
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.sectionNoPad}>
          <View style={[styles.rowBetween, styles.padH]}>
            <Eyebrow>La línea Montse Jiménez</Eyebrow>
            <PressableScale testID="home-see-shop" onPress={() => router.push("/(tabs)/tienda")}>
              <Body size={13} weight="600" style={{ textDecorationLine: "underline" }}>Ver todo</Body>
            </PressableScale>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
            {(products.data || []).map((p) => (
              <PressableScale key={p.id} testID={`home-product-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={styles.prod}>
                <Image source={{ uri: img(p.image) }} style={styles.prodImg} contentFit="cover" transition={300} />
                <Body size={11} muted style={{ letterSpacing: 0.8 }}>{p.size.toUpperCase()}</Body>
                <Display size={17} numberOfLines={2}>{p.name}</Display>
                <Body size={14} weight="600">{eur(p.price)}</Body>
              </PressableScale>
            ))}
          </ScrollView>
        </View>

        <View style={styles.sectionNoPad}>
          <Eyebrow style={styles.padH}>Consejos de Montse</Eyebrow>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
            {(tips.data || []).slice(0, 5).map((t, i) => (
              <View key={t.id} style={styles.tip} testID={`tip-${t.id}`}>
                <View style={styles.rowBetween}>
                  <Display size={30} italic style={{ color: colors.brand }}>{String(i + 1).padStart(2, "0")}</Display>
                  <Body size={11} weight="600" muted style={{ letterSpacing: 1 }}>{t.category.toUpperCase()}</Body>
                </View>
                <Display size={20}>{t.title}</Display>
                <Body muted size={13}>{t.body}</Body>
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm, backgroundColor: c.surface },
  alert: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginHorizontal: spacing.xl, marginTop: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: c.surfaceInverse },
  alertX: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  greet: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: 2 },
  profile: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: c.brandTertiary, borderRadius: radius.pill, paddingHorizontal: spacing.md, height: 30, marginTop: spacing.sm },
  hero: { marginHorizontal: spacing.xl, marginTop: spacing.xl, height: 400, borderRadius: 28, overflow: "hidden", justifyContent: "space-between", backgroundColor: c.surfaceSecondary },
  heroTag: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: c.surface, borderRadius: radius.pill, paddingLeft: 4, paddingRight: spacing.md, height: 32, margin: spacing.lg },
  heroContent: { padding: spacing.xl },
  heroCta: { flexDirection: "row", alignItems: "center", gap: spacing.sm, alignSelf: "flex-start", backgroundColor: c.surfaceInverse, borderRadius: radius.pill, paddingHorizontal: spacing.xl, height: 46, marginTop: spacing.md },
  quiz: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginHorizontal: spacing.xl, marginTop: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.brandTertiary },
  quick: { flexDirection: "row", flexWrap: "wrap", rowGap: spacing.lg, justifyContent: "space-between", paddingHorizontal: spacing.xl, marginTop: spacing.xl },
  quickItem: { alignItems: "center", gap: spacing.sm, width: 76 },
  quickIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 0, right: 0, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  section: { paddingHorizontal: spacing.xl, marginTop: spacing.xxl, gap: spacing.md },
  sectionNoPad: { marginTop: spacing.xxl, gap: spacing.md },
  padH: { paddingHorizontal: spacing.xl },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ticket: { flexDirection: "row", gap: spacing.lg, alignItems: "center", backgroundColor: c.surfaceInverse, borderRadius: radius.lg, padding: spacing.lg },
  ticketDate: { width: 68, alignItems: "center", borderRightWidth: 1, borderRightColor: c.onSurfaceTertiary, paddingRight: spacing.lg },
  bookCard: { flexDirection: "row", gap: spacing.lg, alignItems: "center", backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl },
  arrow: { width: 52, height: 52, borderRadius: 26, backgroundColor: c.surfaceInverse, alignItems: "center", justifyContent: "center" },
  routine: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.sm },
  bar: { height: 6, borderRadius: 3, backgroundColor: c.surfaceTertiary, overflow: "hidden", marginTop: spacing.xs },
  barFill: { height: 6, borderRadius: 3, backgroundColor: c.brandPrimary },
  hList: { paddingHorizontal: spacing.xl, gap: spacing.md },
  promo: { width: 260, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.xs },
  code: { marginTop: spacing.sm, alignSelf: "flex-start", borderWidth: 1, borderStyle: "dashed", borderColor: c.onBrandTertiary, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  prod: { width: 164, gap: 2 },
  prodImg: { width: 164, height: 205, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, marginBottom: spacing.sm },
  tip: { width: 270, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.sm },
}));
