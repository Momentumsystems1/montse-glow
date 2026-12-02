import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useAuth } from "@/src/auth";
import { useCart } from "@/src/cart";
import { useApi } from "@/src/use-api";
import { BRAND_EMBLEM } from "@/src/brand-assets";
import Feather from "@/src/components/icon";
import { Body, PressableScale } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

export function BrandHeader({ prefix = "brand", cartTestID }: { prefix?: string; cartTestID?: string }) {
  const s = useStyles(); const { colors: c } = useTheme(); const insets = useSafeAreaInsets(); const router = useRouter(); const { user } = useAuth(); const cart = useCart();
  const alerts = useApi<any[]>(user ? "/notifications" : null); const unread = (alerts.data || []).filter(n => !n.read).length;
  const actions = [{ id: "account", icon: "user", label: "Mi cuenta", path: user ? "/cuenta" : "/login", badge: 0 }, { id: "alerts", icon: "bell", label: "Mis avisos", path: user ? "/avisos" : "/login", badge: unread }, { id: "cart", icon: "shopping-bag", label: "Mi bolsa", path: "/carrito", badge: cart.count }];
  return <View testID={`${prefix}-brand-header`} style={[s.root, { paddingTop: insets.top + 8 }]}>
    <LinearGradient pointerEvents="none" colors={[c.inkTop, c.header]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
    <LinearGradient pointerEvents="none" colors={[c.veil, c.brandPrimary, c.veil]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.edge} />
    <StatusBar style="light" />
    <PressableScale testID={`${prefix}-brand-home`} label="Montse Jiménez, inicio" onPress={() => router.navigate(user ? "/(tabs)" : "/welcome")} style={s.brand}>
      <Image testID={`${prefix}-brand-emblem`} source={{ uri: BRAND_EMBLEM }} style={s.emblem} contentFit="cover" />
      <View style={s.wordmark}><Body testID={`${prefix}-brand-name`} style={s.name}>MONTSE{`\n`}JIMÉNEZ</Body><Body style={s.city}>BARCELONA</Body></View>
    </PressableScale>
    <View style={s.actions}>{actions.map(a => <PressableScale key={a.id} testID={a.id === "cart" && cartTestID ? cartTestID : `${prefix}-${a.id}-button`} label={a.label} onPress={() => router.push(a.path as any)} style={s.action}><Feather name={a.icon} size={19} color={c.onSurfaceInverse} />{a.badge > 0 && <View style={s.badge}><Body testID={`${prefix}-${a.id}-count`} style={s.badgeText}>{a.badge > 9 ? "9+" : a.badge}</Body></View>}</PressableScale>)}</View>
  </View>;
}
const useStyles = makeStyles(c => ({ root: { backgroundColor: c.header, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 12 }, edge: { position: "absolute", left: 0, right: 0, bottom: 0, height: 1 }, brand: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 }, emblem: { width: 34, height: 34, borderRadius: 17 }, wordmark: { gap: 4 }, name: { color: c.onSurfaceInverse, fontSize: 12, lineHeight: 14, letterSpacing: 2.2, fontWeight: "500" }, city: { color: c.brandSecondary, fontSize: 11, letterSpacing: 2.6, lineHeight: 10 }, actions: { flexDirection: "row", gap: 4 }, action: { width: 44, height: 44, alignItems: "center", justifyContent: "center", position: "relative" }, badge: { position: "absolute", top: 2, right: 0, backgroundColor: c.brandPrimary, borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }, badgeText: { color: c.onBrandPrimary, fontSize: 11, fontWeight: "700" } }));