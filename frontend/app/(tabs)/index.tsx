import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { LinearGradient } from "expo-linear-gradient";
import { Appointment, Product, Promotion, Service, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { storage } from "@/src/utils/storage";
import { CATEGORY_PHOTOS, SKIN_TYPES, img, labelOf, photo, todayIso } from "@/src/brand";
import { setChosenStaff, useChosenStaff } from "@/src/chosen-staff";
import { Celebration, Counter, Progress, Rise, useScrollDepth } from "@/src/components/fx";
import { MemberCard } from "@/src/components/member-card";
import { ProductPhoto } from "@/src/components/shop/product-photo";
import { BrandHeader } from "@/src/components/brand-header";
import { HomeTools } from "@/src/components/home-tools";
import { notificationCopy } from "@/src/notification-copy";
import { Body, Button, Display, Eyebrow, PressableScale, StatusPill, eur, fmtDate, fmtLong } from "@/src/components/ui";
import { TAB_SPACE, glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type HomeData = {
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
  const home = useApi<HomeData>(`/home?date=${todayIso()}`);
  const appts = useApi<Appointment[]>("/appointments/mine");
  const promos = useApi<Promotion[]>("/promotions");
  const products = useApi<Product[]>("/products");
  const notifs = useApi<any[]>("/notifications");
  const services = useApi<Service[]>("/services");
  const chosenStaff = useChosenStaff();
  const team = useApi<{ id: string; name: string; role: string }[]>("/staff");
  const photoOf = (serviceId: string) => (services.data || []).find((s) => s.id === serviceId)?.image;
  const cats = Array.from(new Set((services.data || []).map((s) => s.category)));
  const onScroll = useScrollDepth();
  const [fire, setFire] = useState(0);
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
  const points = h?.points;

  // Celebra cuando la clienta ha ganado puntos desde la última vez que abrió la app
  useEffect(() => {
    if (points == null || !user) return;
    const key = `points-seen-${user.id}`;
    (async () => {
      const seen = await storage.getItem(key, null);
      if (seen !== null && points > Number(seen)) setFire((f) => f + 1);
      await storage.setItem(key, String(points));
    })().catch(() => {});
  }, [points, user]);

  const Head = ({ title, action, onPress, testID }: { title: string; action?: string; onPress?: () => void; testID?: string }) => (
    <View style={styles.sectionHead}>
      <Body testID={`home-heading-${title.replace(/\s/g, "-").toLowerCase()}`} size={16} weight="600">{title}</Body>
      {action ? <PressableScale testID={testID} onPress={onPress} style={styles.link}><Body size={12} weight="600" style={{ color: colors.brand }}>{action} ›</Body></PressableScale> : null}
    </View>
  );
  const Routine = ({ icon, label, r }: { icon: any; label: string; r: { total: number; done: number } }) => (
    <View style={styles.routine}>
      <View style={styles.row}><Feather name={icon} size={15} color={colors.brand} /><Body size={13} weight="600">{label}</Body><Body size={12} muted style={{ marginLeft: "auto" }}>{r.done}/{r.total}</Body></View>
      <Progress value={r.total ? r.done / r.total : 0} height={5} delay={500} />
    </View>
  );

  return (
    <View style={styles.root}>
      <BrandHeader prefix="home" />
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: 20, paddingBottom: insets.bottom + TAB_SPACE + 20, gap: 24 }} refreshControl={<RefreshControl refreshing={home.isRefetching} onRefresh={refetchAll} tintColor={colors.brand} />} showsVerticalScrollIndicator={false}>
        {alert ? (
          <Rise>
            <PressableScale testID="home-alert" onPress={() => { dismiss(); if (alert.action_url) router.push(alert.action_url); }} style={styles.alert}>
              <Feather name="bell" size={16} color={colors.brand} />
              <View style={{ flex: 1 }}>
                <Body size={13} weight="700">{notificationCopy(alert).title}</Body>
                <Body size={12} muted numberOfLines={2}>{notificationCopy(alert).message}</Body>
              </View>
              <PressableScale testID="home-alert-dismiss" onPress={dismiss} style={styles.alertX}><Feather name="x" size={16} color={colors.muted} /></PressableScale>
            </PressableScale>
          </Rise>
        ) : null}

        <Rise style={[styles.pad, { gap: 6 }]} testID="home-team">
          <Eyebrow>¿Con quién quieres tratarte?</Eyebrow>
          <View style={styles.team}>
            {(team.data || []).slice(0, 3).map((s) => {
              const active = chosenStaff ? chosenStaff === s.id : h?.professional.id === s.id;
              return (
                <PressableScale key={s.id} testID={`home-team-${s.id}`} selected={active} onPress={() => { setChosenStaff(s.id); router.push({ pathname: "/reservar", params: { staff: s.id } }); }} style={[styles.teamBtn, active && styles.teamOn]}>
                  <View style={styles.teamName}>
                    <Body size={14} weight="700" style={active ? styles.teamTextOn : undefined}>{s.name}</Body>
                    <Feather name={active ? "check" : "arrow-right"} size={12} color={active ? colors.brandSecondary : colors.brand} />
                  </View>
                  <Body size={10} numberOfLines={1} style={active ? styles.teamHintOn : styles.teamHint}>{chosenStaff === s.id ? "Elegida" : h?.professional.id === s.id ? "Tu profesional" : "Reservar"}</Body>
                </PressableScale>
              );
            })}
          </View>
        </Rise>

        <Rise style={[styles.pad, styles.memberSection]}>
          <Body testID="home-section-membership" style={styles.sectionLabel}>01 / TU ESPACIO</Body>
          <View testID="home-profile-card">
            <Body size={13} muted style={{ marginBottom: spacing.sm }}>{greet}, {(h?.name || user?.name || "").split(" ")[0]}{user?.skin_type && user.skin_validated ? ` · piel ${labelOf(SKIN_TYPES, user.skin_type).toLowerCase()}` : ""}</Body>
            <MemberCard testID="member-card" name={h?.name || user?.name || ""} points={points ?? user?.points ?? 0} tier={h?.tier || "Marfil"} since={h?.stats.member_since} treatments={h?.history || []} promos={promos.data?.length ?? 0} onPromos={() => router.push({ pathname: "/(tabs)/mi-piel", params: { tab: "espacio" } })} />
          </View>
        </Rise>

        <HomeTools />

        <Rise index={1} style={styles.pad}>
          <View style={styles.panel} testID="home-tier-progress">
            <View style={styles.rowBetween}>
              {(h?.tiers || ["Marfil", "Plata", "Oro", "Platino"]).map((t, i) => (
                <Body key={t} size={11} weight={i === (h?.tier_index ?? 0) ? "700" : "400"} style={{ color: i <= (h?.tier_index ?? 0) ? colors.brand : colors.muted }}>{t}</Body>
              ))}
            </View>
            <Progress value={((h?.tier_index ?? 0) + (h?.tier_progress ?? 0)) / 3} height={6} delay={450} />
            <Body size={12} muted>{h?.next_tier ? `Te faltan ${h.points_to_next} puntos para el nivel ${h.next_tier}` : "Has alcanzado el nivel más alto"}</Body>
            <PressableScale testID="home-card-collection" onPress={() => router.push("/club-tarjetas")} style={styles.link}><Body size={12} weight="600" style={{ color: colors.brand }}>Descubrir la colección de tarjetas →</Body></PressableScale>
          </View>
        </Rise>

        <Rise index={2} style={styles.pad}>
          <View style={styles.panel} testID="home-professional">
            <View style={styles.row}>
              {h?.professional.image && h.professional.id !== "montse" ? <Image source={{ uri: h.professional.image }} style={styles.proImg} contentFit="cover" /> : null}
              <View style={{ flex: 1 }}>
                <Eyebrow>Tu profesional</Eyebrow>
                <Display size={26} testID="home-professional-name">{h?.professional.name || "Montse"}</Display>
                <Body size={12} muted numberOfLines={1}>{h?.professional.role}</Body>
              </View>
            </View>
            <View style={styles.proBtns}>
              <Button testID="home-pro-book" title="Concertar tratamiento" onPress={() => { setChosenStaff(h?.professional.id || "montse"); router.push({ pathname: "/reservar", params: { staff: h?.professional.id || "montse" } }); }} style={styles.proBtn} />
              <Button testID="home-pro-consult" title="Consulta" variant="secondary" onPress={() => router.push("/asesora")} style={styles.proBtnSmall} />
            </View>
          </View>
        </Rise>

        <View style={styles.stats}>
          {[[h?.stats.treatments ?? 0, "tratamientos"], [h?.stats.last_visit ? fmtDate(h.stats.last_visit) : "—", "última visita"], [h?.stats.coupons ?? 0, "cupones"]].map(([v, l], i) => (
            <Rise key={String(l)} index={i + 3} style={[styles.stat, i > 0 && styles.statDivider]} testID={`home-stat-${l}`}>
              {typeof v === "number" ? <Counter size={24} value={v} /> : <Display size={22}>{v}</Display>}
              <Body size={11} muted>{l}</Body>
            </Rise>
          ))}
        </View>

        <Rise index={3} style={[styles.pad, styles.section]}>
          <Head title="Tu próxima cita" />
          {next ? (
            <PressableScale testID="home-next-appointment" onPress={() => router.push("/(tabs)/citas")} style={styles.ticket}>
              <Image source={{ uri: photoOf(next.service_id) }} style={styles.ticketPhoto} contentFit="cover" transition={300} />
              <View style={styles.ticketDate}>
                <Body size={10} weight="700" style={{ color: colors.brandSecondary, letterSpacing: 1 }}>{fmtLong(next.date).slice(0, 3).toUpperCase()}</Body>
                <Display size={26} style={{ color: colors.onSurfaceInverse }}>{Number(next.date.slice(8))}</Display>
                <Body size={11} style={{ color: colors.inverseMuted }}>{next.start}</Body>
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
              <Image source={{ uri: photo("photo-03-small") }} style={styles.ticketPhoto} contentFit="cover" transition={300} />
              <View style={{ flex: 1 }}>
                <Body size={14} weight="600">Reserva tu momento</Body>
                <Body size={12} muted>Te proponemos los mejores huecos y sumas +20 puntos.</Body>
              </View>
              <View style={styles.plus}><Feather name="plus" size={18} color={colors.onBrandPrimary} /></View>
            </PressableScale>
          )}
        </Rise>

        <Rise index={4} style={[styles.pad, styles.section, styles.warmSection]}>
          <Head title="Mis rutinas de hoy" action="Abrir" testID="home-routine-link" onPress={() => router.push("/(tabs)/mi-piel")} />
          <PressableScale testID="home-routine-card" onPress={() => router.push("/(tabs)/mi-piel")} style={styles.routines}>
            <Routine icon="sunrise" label="Mañana" r={h?.routine.am || { total: 0, done: 0 }} />
            <Routine icon="moon" label="Noche" r={h?.routine.pm || { total: 0, done: 0 }} />
          </PressableScale>
        </Rise>

        {cats.length ? (
          <Rise index={5} style={styles.section} testID="home-treatments">
            <View style={styles.pad}><Head title="Tratamientos" action="Ver todos" testID="home-treatments-link" onPress={() => router.push("/tratamientos")} /></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
              {cats.map((c) => {
                const n = (services.data || []).filter((s) => s.category === c).length;
                return (
                  <PressableScale key={c} testID={`home-category-${c}`} onPress={() => router.push({ pathname: "/tratamientos", params: { category: c } })} style={styles.cat}>
                    <Image source={{ uri: CATEGORY_PHOTOS[c] || (services.data || []).find((s) => s.category === c)?.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
                    <LinearGradient colors={[colors.veil, colors.photoScrim]} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
                    <Body size={15} weight="700" style={{ color: colors.onSurfaceInverse }}>{c}</Body>
                    <Body size={11} style={{ color: colors.onSurfaceInverse }}>{n} {n === 1 ? "tratamiento" : "tratamientos"}</Body>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </Rise>
        ) : null}

        <Rise index={7} style={styles.pad} testID="home-activity">
          <View style={styles.panel}>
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
        </Rise>

        <Rise index={8} style={styles.pad} testID="home-history">
          <View style={styles.panel}>
            <Head title="Mi historial" action="Ver todo" testID="home-history-link" onPress={() => router.push("/(tabs)/citas")} />
            {(h?.history || []).length === 0 ? <Body size={13} muted>Todavía no has realizado ningún tratamiento con nosotras.</Body> : null}
            {(h?.history || []).map((t) => (
              <PressableScale key={t.id} testID={`home-history-${t.id}`} onPress={() => router.push({ pathname: "/reservar", params: { service: t.service_id } })} style={styles.act}>
                <Image source={{ uri: photoOf(t.service_id) }} style={styles.histPhoto} contentFit="cover" transition={300} />
                <View style={{ flex: 1 }}>
                  <Body size={13} weight="600" numberOfLines={1}>{t.service_name}</Body>
                  <Body size={12} muted>{fmtDate(t.date)} · con {t.staff_name}</Body>
                </View>
                <Body size={12} weight="600" style={{ color: colors.brand }}>Repetir</Body>
              </PressableScale>
            ))}
          </View>
        </Rise>

        {(promos.data?.length ?? 0) > 0 ? (
          <Rise index={9} style={styles.section}>
            <View style={styles.pad}><Head title="Solo para ti" /></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
              {promos.data!.map((p) => (
                <View key={p.id} style={styles.promo} testID={`promo-card-${p.id}`}>
                  {p.image ? <Image source={{ uri: img(p.image) }} style={styles.promoPhoto} contentFit="cover" transition={300} /> : null}
                  {p.private ? <View style={styles.row}><Feather name="lock" size={12} color={colors.brand} /><Body size={11} weight="700" style={{ color: colors.brand }}>SOLO PARA TI</Body></View> : null}
                  <Display size={30} style={{ color: colors.onBrandTertiary }}>-{p.discount_percent}%</Display>
                  <Body size={13} weight="600" numberOfLines={1}>{p.title}</Body>
                  <Body size={12} muted numberOfLines={2}>{p.description}</Body>
                  {p.code ? <View style={styles.code}><Body size={11} weight="700" style={{ letterSpacing: 1.2 }}>{p.code}</Body></View> : null}
                </View>
              ))}
            </ScrollView>
          </Rise>
        ) : null}

        <Rise index={10} style={styles.section}>
          <View style={styles.pad}><Head title="Cosmética Montse Jiménez" action="Ver todo" testID="home-see-shop" onPress={() => router.push("/(tabs)/tienda")} /></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
            {(products.data || []).map((p) => (
              <PressableScale key={p.id} testID={`home-product-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={styles.prod}>
                <ProductPhoto product={p} campaign testID={`home-product-image-${p.id}`} style={styles.prodImg} />
                <Body testID={`home-product-name-${p.id}`} size={13} weight="600" numberOfLines={2}>{p.name}</Body>
                <Body testID={`home-product-price-${p.id}`} size={12} muted>{p.size} · {eur(p.price)}</Body>
              </PressableScale>
            ))}
          </ScrollView>
        </Rise>
        <Body size={12} muted style={{ textAlign: "center" }}>35 años escuchando tu piel. No hay dos pieles iguales.</Body>
      </Animated.ScrollView>
      <Celebration fire={fire} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.backgroundPearl },
  memberSection: { backgroundColor: c.surface, paddingVertical: 20 },
  warmSection: { backgroundColor: c.sectionWarm, paddingBottom: 24 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  pad: { paddingHorizontal: spacing.xl },
  section: { gap: 18, paddingTop: 24, borderTopWidth: 1, borderTopColor: c.divider },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 36, gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: "600", color: c.brand, letterSpacing: 1.8, marginBottom: 12, marginTop: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  link: { minHeight: 44, justifyContent: "center" },
  alert: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginHorizontal: spacing.xl, paddingLeft: spacing.md, borderRadius: radius.md, ...glassCard(c), borderColor: c.borderStrong },
  alertX: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  proImg: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.onSurfaceTertiary },
  proBtns: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  proBtn: { flex: 1.9, minHeight: 44, paddingHorizontal: spacing.sm },
  proBtnSmall: { flex: 1, minHeight: 44, paddingHorizontal: spacing.md },
  stats: { flexDirection: "row", marginHorizontal: spacing.xl, ...glassCard(c), borderRadius: radius.md, paddingVertical: spacing.md },
  stat: { flex: 1, alignItems: "center", justifyContent: "center" },
  statDivider: { borderLeftWidth: 1, borderLeftColor: c.border },
  ticket: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.md, padding: spacing.md },
  ticketDate: { width: 48, borderRadius: radius.sm, paddingVertical: 6, backgroundColor: c.surfaceInverse, alignItems: "center" },
  plus: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  routines: { flexDirection: "row", gap: spacing.sm },
  routine: { flex: 1, ...glassCard(c), borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  team: { flexDirection: "row", gap: spacing.sm },
  teamBtn: { flex: 1, minHeight: 52, borderRadius: radius.md, ...glassCard(c), justifyContent: "center", paddingHorizontal: 10, gap: 2 },
  teamOn: { borderColor: c.surfaceInverse, backgroundColor: c.surfaceInverse, boxShadow: `0 3px 8px ${c.shadow}` },
  teamName: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  teamTextOn: { color: c.onSurfaceInverse },
  teamHintOn: { color: c.inverseMuted, letterSpacing: 0.3 },
  teamHint: { color: c.muted, letterSpacing: 0.3 },
  cat: { width: 108, height: 112, borderRadius: radius.md, overflow: "hidden", justifyContent: "flex-end", padding: spacing.md, backgroundColor: c.surfaceTertiary },
  ticketPhoto: { width: 48, height: 52, borderRadius: 10, backgroundColor: c.surfaceTertiary },
  histPhoto: { width: 40, height: 40, borderRadius: 10, backgroundColor: c.surfaceTertiary },
  panel: { ...glassCard(c), borderRadius: radius.md, padding: 12, gap: spacing.sm },
  act: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 44, borderTopWidth: 1, borderTopColor: c.divider, paddingVertical: 6 },
  actIcon: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  hList: { paddingHorizontal: spacing.xl, gap: spacing.md },
  promoPhoto: { height: 72, marginHorizontal: -spacing.md, marginTop: -spacing.md, marginBottom: spacing.xs, backgroundColor: c.surfaceTertiary },
  promo: { width: 168, overflow: "hidden", ...glassCard(c), borderColor: c.borderStrong, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  code: { marginTop: 6, alignSelf: "flex-start", borderWidth: 1, borderStyle: "dashed", borderColor: c.onBrandTertiary, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2 },
  prod: { width: 190, gap: 5 },
  prodImg: { width: 190, height: 232, borderRadius: 4, backgroundColor: c.surfaceTertiary, marginBottom: 5 },
}));
