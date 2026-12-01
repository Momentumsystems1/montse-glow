import { Linking, RefreshControl, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { ImageBackground } from "react-native";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { Appointment, Product, Promotion, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { CENTER_PHOTOS, SKIN_TYPES, img, labelOf, todayIso } from "@/src/brand";
import { CenterPhoto } from "@/src/components/center-photo";
import { Avatar, Body, Display, Eyebrow, IconButton, PressableScale, StatusPill, Wordmark, eur, fmtDate, fmtLong } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Home = {
  name: string; points: number; tier: string; tier_index: number; tiers: string[]; next_tier: string | null; points_to_next: number; tier_progress: number;
  professional: { id: string; name: string; role: string; image?: string }; whatsapp: string;
  stats: { treatments: number; last_visit: string | null; member_since: string; coupons: number };
  routine: { am: { total: number; done: number }; pm: { total: number; done: number } };
  activity: { icon: any; title: string; detail: string; at: string }[];
  history: { id: string; service_id: string; service_name: string; date: string; staff_name: string }[];
};

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const cart = useCart();
  const home = useApi<Home>(`/home?date=${todayIso()}`);
  const appts = useApi<Appointment[]>("/appointments/mine");
  const promos = useApi<Promotion[]>("/promotions");
  const products = useApi<Product[]>("/products");
  const notifs = useApi<any[]>("/notifications");
  const alert = (notifs.data || []).find((n) => !n.read);
  const dismiss = async () => {
    await api("/notifications/read", { method: "POST" }).catch(() => {});
    notifs.refetch();
  };
  const h = home.data;
  const today = todayIso();
  const next = (appts.data || []).filter((a) => ["pending", "confirmed"].includes(a.status) && a.date >= today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  const refetchAll = () => [home, appts, promos, products, notifs].forEach((q) => q.refetch());
  const hour = new Date().getHours();
  const greet = hour < 14 ? "Buenos días" : hour < 21 ? "Buenas tardes" : "Buenas noches";

  const quick = [
    { id: "scan", icon: "maximize", label: "Escanear", go: () => router.push("/escaner") },
    { id: "skin", icon: "camera", label: "Analizar piel", go: () => router.push("/analisis") },
    { id: "treatments", icon: "book-open", label: "Tratamientos", go: () => router.push("/tratamientos") },
    { id: "shelf", icon: "archive", label: "Mi neceser", go: () => router.push("/neceser") },
  ];
  const Head = ({ title, action, onPress, testID }: { title: string; action?: string; onPress?: () => void; testID?: string }) => (
    <View style={styles.rowBetween}>
      <Eyebrow>{title}</Eyebrow>
      {action ? <PressableScale testID={testID} onPress={onPress} style={styles.link}><Body size={12} weight="600" style={{ textDecorationLine: "underline" }}>{action}</Body></PressableScale> : null}
    </View>
  );
  const Routine = ({ icon, label, r }: { icon: any; label: string; r: { total: number; done: number } }) => (
    <View style={styles.routine}>
      <View style={styles.row}><Feather name={icon} size={15} color={colors.brand} /><Body size={13} weight="600">{label}</Body><Body size={12} muted style={{ marginLeft: "auto" }}>{r.done}/{r.total}</Body></View>
      <View style={styles.bar}><View style={[styles.barFill, { width: `${r.total ? (r.done / r.total) * 100 : 0}%` }]} /></View>
    </View>
  );

  return (
    <View style={styles.root}>
      <ImageBackground pointerEvents="none" source={require("../../assets/montse-v1/background-purple.jpg")} style={{position:"absolute",top:0,bottom:0,left:0,right:0}} imageStyle={{opacity:.16}}/>
      <View style={[styles.header, { paddingTop: insets.top + spacing.xs }]}>
        <PressableScale testID="home-account-button" onPress={() => router.push("/cuenta")}><Avatar name={user?.name || "M"} size={36} /></PressableScale>
        <Wordmark size={11} />
        <IconButton testID="home-cart-button" name="shopping-bag" badge={cart.count} onPress={() => router.push("/carrito")} />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl, gap: spacing.lg }} refreshControl={<RefreshControl refreshing={home.isRefetching} onRefresh={refetchAll} tintColor={colors.brand} />} showsVerticalScrollIndicator={false}>
        {alert ? (
          <PressableScale testID="home-alert" onPress={() => { dismiss(); if (alert.action_url) router.push(alert.action_url); }} style={styles.alert}>
            <Feather name="bell" size={16} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Body size={13} weight="700">{alert.title}</Body>
              <Body size={12} muted numberOfLines={2}>{alert.message}</Body>
            </View>
            <PressableScale testID="home-alert-dismiss" onPress={dismiss} style={styles.alertX}><Feather name="x" size={16} color={colors.muted} /></PressableScale>
          </PressableScale>
        ) : null}

        <Animated.View entering={FadeInDown.duration(400)} style={styles.card} testID="home-profile-card">
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Body size={12} style={{ color: colors.border }}>{greet},</Body>
              <Display size={30} style={{ color: colors.onSurfaceInverse }} testID="home-greeting" numberOfLines={1}>{h?.name || user?.name}</Display>
              {user?.skin_type ? <Body size={12} style={{ color: colors.border }} testID="home-skin-profile">{user.skin_validated ? "Piel" : "Posible piel"} {labelOf(SKIN_TYPES, user.skin_type).toLowerCase()}</Body> : null}
            </View>
            <View style={styles.tier} testID="home-tier">
              <Feather name="award" size={13} color={colors.onBrandPrimary} />
              <Body size={11} weight="700" style={{ color: colors.onBrandPrimary, letterSpacing: 0.8 }}>{(h?.tier || "Marfil").toUpperCase()}</Body>
            </View>
          </View>
          <View style={styles.row}>
            <Display size={40} style={{ color: colors.onSurfaceInverse }} testID="home-points">{h?.points ?? user?.points ?? 0}</Display>
            <Body size={12} style={{ color: colors.border, marginTop: 10 }}>puntos acumulados</Body>
          </View>
          <View style={styles.tierBar}><View style={[styles.tierFill, { width: `${Math.round((h?.tier_progress ?? 0) * 100)}%` }]} /></View>
          <View style={styles.rowBetween}>
            {(h?.tiers || ["Marfil", "Plata", "Oro", "Platino"]).map((t, i) => (
              <Body key={t} size={10} weight={i === (h?.tier_index ?? 0) ? "700" : "400"} style={{ color: i <= (h?.tier_index ?? 0) ? colors.brandSecondary : colors.muted }}>{t}</Body>
            ))}
          </View>
          <Body size={11} style={{ color: colors.border }}>{h?.next_tier ? `Te faltan ${h.points_to_next} puntos para el nivel ${h.next_tier}` : "Has alcanzado el nivel más alto"}</Body>
          <View style={styles.line} />
          <View style={styles.row} testID="home-professional">
            {h?.professional.image ? <Image source={{ uri: h.professional.image }} style={styles.proImg} contentFit="cover" /> : <Avatar name={h?.professional.name || "M"} size={40} />}
            <View style={{ flex: 1 }}>
              <Body size={10} style={{ color: colors.border, letterSpacing: 1 }}>TU PROFESIONAL</Body>
              <Body size={14} weight="700" style={{ color: colors.onSurfaceInverse }}>{h?.professional.name || "Montse"}</Body>
              <Body size={11} style={{ color: colors.border }} numberOfLines={1}>{h?.professional.role}</Body>
            </View>
            <PressableScale testID="home-whatsapp" onPress={() => Linking.openURL(`https://wa.me/${h?.whatsapp}?text=${encodeURIComponent(`Hola ${h?.professional.name}, soy ${h?.name}.`)}`)} style={styles.wa}>
              <Feather name="message-circle" size={14} color={colors.onSurfaceInverse} />
              <Body size={12} weight="600" style={{ color: colors.onSurfaceInverse }}>WhatsApp</Body>
            </PressableScale>
          </View>
        </Animated.View>

        <View style={[styles.pad, styles.stats]}>
          {[[h?.stats.treatments ?? 0, "tratamientos"], [h?.stats.last_visit ? fmtDate(h.stats.last_visit) : "—", "última visita"], [h?.stats.coupons ?? 0, "cupones"]].map(([v, l]) => (
            <View key={String(l)} style={styles.stat} testID={`home-stat-${l}`}><Display size={22}>{v}</Display><Body size={11} muted>{l}</Body></View>
          ))}
        </View>

        <View style={[styles.pad, styles.section]}>
          <Head title="Tu próxima cita" />
          {next ? (
            <PressableScale testID="home-next-appointment" onPress={() => router.push("/(tabs)/citas")} style={styles.ticket}>
              <View style={styles.ticketDate}>
                <Body size={10} weight="700" style={{ color: colors.brand, letterSpacing: 1 }}>{fmtLong(next.date).slice(0, 3).toUpperCase()}</Body>
                <Display size={26}>{Number(next.date.slice(8))}</Display>
                <Body size={11} muted>{next.start}</Body>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Body size={14} weight="600" numberOfLines={1}>{next.service_name}</Body>
                <Body size={12} muted>con {next.staff_name} · {next.duration} min</Body>
                <StatusPill status={next.status} />
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </PressableScale>
          ) : (
            <PressableScale testID="home-book-cta" onPress={() => router.push("/reservar")} style={styles.ticket}>
              <View style={{ flex: 1 }}>
                <Body size={14} weight="600">Reserva tu momento</Body>
                <Body size={12} muted>Te proponemos los mejores huecos y sumas +20 puntos.</Body>
              </View>
              <View style={styles.plus}><Feather name="plus" size={18} color={colors.onSurfaceInverse} /></View>
            </PressableScale>
          )}
        </View>

        <View style={[styles.pad, styles.section]}>
          <Head title="Mis rutinas de hoy" action="Abrir" testID="home-routine-link" onPress={() => router.push("/(tabs)/mi-piel")} />
          <PressableScale testID="home-routine-card" onPress={() => router.push("/(tabs)/mi-piel")} style={styles.routines}>
            <Routine icon="sunrise" label="Mañana" r={h?.routine.am || { total: 0, done: 0 }} />
            <Routine icon="moon" label="Noche" r={h?.routine.pm || { total: 0, done: 0 }} />
          </PressableScale>
        </View>

        <View style={[styles.pad, styles.quick]}>
          {quick.map((q) => (
            <PressableScale key={q.id} testID={`home-quick-${q.id}`} onPress={q.go} style={styles.quickItem}>
              <View style={styles.quickIcon}><Feather name={q.icon as any} size={18} color={colors.onSurface} /></View>
              <Body size={11} weight="500" style={{ textAlign: "center" }} numberOfLines={1}>{q.label}</Body>
            </PressableScale>
          ))}
        </View>

        <View style={[styles.pad, styles.section]} testID="home-salon-gallery">
          <Head title="Conoce nuestro centro" />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <CenterPhoto uri={CENTER_PHOTOS.reception} style={{ flex: 1, height: 180, borderRadius: 16 }} contentFit="cover" accessibilityLabel="Recepción de Montse Jiménez Estética" />
            <CenterPhoto uri={CENTER_PHOTOS.presentation} style={{ flex: 1, height: 180, borderRadius: 16 }} contentFit="cover" accessibilityLabel="Imagen de presentación de Montse Jiménez Estética" />
          </View>
          <Body size={12} muted>Un espacio para cuidarte, en Joaquim Valls 85, Barcelona.</Body>
        </View>

        <View style={[styles.pad, styles.section]} testID="home-activity">
          <Head title="Mi actividad" />
          {(h?.activity || []).length === 0 ? <Body size={13} muted>Aquí verás tus citas, puntos y consejos según uses la app.</Body> : null}
          {(h?.activity || []).map((a, i) => (
            <View key={i} style={styles.act}>
              <View style={styles.actIcon}><Feather name={a.icon} size={14} color={colors.brand} /></View>
              <View style={{ flex: 1 }}>
                <Body size={13} weight="600" numberOfLines={1}>{a.title}</Body>
                {a.detail ? <Body size={12} muted numberOfLines={1}>{a.detail}</Body> : null}
              </View>
              <Body size={11} muted>{a.at.slice(8, 10)}/{a.at.slice(5, 7)}</Body>
            </View>
          ))}
        </View>

        <View style={[styles.pad, styles.section]} testID="home-history">
          <Head title="Mi historial" action="Ver todo" testID="home-history-link" onPress={() => router.push("/(tabs)/citas")} />
          {(h?.history || []).length === 0 ? <Body size={13} muted>Todavía no has realizado ningún tratamiento con nosotras.</Body> : null}
          {(h?.history || []).map((t) => (
            <PressableScale key={t.id} testID={`home-history-${t.id}`} onPress={() => router.push({ pathname: "/reservar", params: { service: t.service_id } })} style={styles.act}>
              <View style={styles.actIcon}><Feather name="check" size={14} color={colors.success} /></View>
              <View style={{ flex: 1 }}>
                <Body size={13} weight="600" numberOfLines={1}>{t.service_name}</Body>
                <Body size={12} muted>{fmtDate(t.date)} · con {t.staff_name}</Body>
              </View>
              <Body size={12} weight="600" style={{ color: colors.brand }}>Repetir</Body>
            </PressableScale>
          ))}
        </View>

        {(promos.data?.length ?? 0) > 0 ? (
          <View style={styles.section}>
            <View style={styles.pad}><Head title="Solo para ti" /></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
              {promos.data!.map((p) => (
                <View key={p.id} style={styles.promo} testID={`promo-card-${p.id}`}>
                  <Display size={30} style={{ color: colors.onBrandTertiary }}>-{p.discount_percent}%</Display>
                  <Body size={13} weight="600" numberOfLines={1}>{p.title}</Body>
                  <Body size={12} muted numberOfLines={2}>{p.description}</Body>
                  {p.code ? <View style={styles.code}><Body size={11} weight="700" style={{ letterSpacing: 1.2 }}>{p.code}</Body></View> : null}
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.pad}><Head title="Cosmética Montse Jiménez" action="Ver todo" testID="home-see-shop" onPress={() => router.push("/(tabs)/tienda")} /></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
            {(products.data || []).map((p) => (
              <PressableScale key={p.id} testID={`home-product-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={styles.prod}>
                <Image source={{ uri: img(p.image) }} style={styles.prodImg} contentFit="cover" transition={300} />
                <Body size={12} weight="600" numberOfLines={2}>{p.name}</Body>
                <Body size={12} muted>{eur(p.price)}</Body>
              </PressableScale>
            ))}
          </ScrollView>
        </View>
        <Body size={12} muted style={{ textAlign: "center" }}>35 años escuchando tu piel. No hay dos pieles iguales.</Body>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  pad: { paddingHorizontal: spacing.xl },
  section: { gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  link: { minHeight: 28, justifyContent: "center" },
  alert: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginHorizontal: spacing.xl, paddingLeft: spacing.md, borderRadius: radius.md, backgroundColor: c.brandTertiary, borderWidth: 1, borderColor: c.borderStrong },
  alertX: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  card: { marginHorizontal: spacing.xl, backgroundColor: c.surfaceInverse, borderRadius: radius.lg, padding: spacing.lg, gap: 6 },
  tier: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.brandPrimary, borderRadius: radius.pill, paddingHorizontal: 10, height: 26 },
  tierBar: { height: 4, borderRadius: 2, backgroundColor: c.onSurfaceTertiary, overflow: "hidden" },
  tierFill: { height: 4, backgroundColor: c.brandPrimary },
  line: { height: 1, backgroundColor: c.onSurfaceTertiary, marginVertical: 6 },
  proImg: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.onSurfaceTertiary },
  wa: { flexDirection: "row", alignItems: "center", gap: 6, height: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: c.onSurfaceTertiary },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, backgroundColor: c.surfaceSecondary, borderRadius: radius.md, paddingVertical: spacing.sm, alignItems: "center" },
  ticket: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: spacing.md },
  ticketDate: { width: 52, alignItems: "center", borderRightWidth: 1, borderRightColor: c.border, paddingRight: spacing.md },
  plus: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surfaceInverse, alignItems: "center", justifyContent: "center" },
  routines: { flexDirection: "row", gap: spacing.sm },
  routine: { flex: 1, backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  bar: { height: 4, borderRadius: 2, backgroundColor: c.surfaceTertiary, overflow: "hidden" },
  barFill: { height: 4, backgroundColor: c.brandPrimary },
  quick: { flexDirection: "row", justifyContent: "space-between" },
  quickItem: { alignItems: "center", gap: 6, width: 76 },
  quickIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  act: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 44, borderBottomWidth: 1, borderBottomColor: c.divider, paddingVertical: 6 },
  actIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  hList: { paddingHorizontal: spacing.xl, gap: spacing.md },
  promo: { width: 200, backgroundColor: c.brandTertiary, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  code: { marginTop: 6, alignSelf: "flex-start", borderWidth: 1, borderStyle: "dashed", borderColor: c.onBrandTertiary, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2 },
  prod: { width: 116, gap: 2 },
  prodImg: { width: 116, height: 140, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, marginBottom: 4 },
}));
