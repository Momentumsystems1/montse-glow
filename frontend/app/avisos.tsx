import { ScrollView, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { notificationCopy } from "@/src/notification-copy";
import { Body, Button, ErrorState, Eyebrow, IconButton, Loading, PressableScale } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius } from "@/src/theme";

export default function Avisos() {
  const { user, loading } = useAuth(); const router = useRouter(); const inset = useSafeAreaInsets(); const s = useStyles(); const toast = useToast(); const q = useApi<any[]>(user ? "/notifications" : null);
  if (loading) return <Loading />;
  if (!user) return <Redirect href="/login" />;
  const read = async () => { try { await api("/notifications/read", { method: "POST" }); await q.refetch(); } catch { toast("No se han podido actualizar los avisos", "error"); } };
  const notifications = q.data?.map(n => ({ ...n, ...notificationCopy(n) }));
  return <View style={s.root} testID="alerts-screen"><View style={[s.header, { paddingTop: inset.top + 10 }]}><IconButton name="arrow-left" testID="alerts-back" onPress={() => router.back()} /><Eyebrow>TUS AVISOS</Eyebrow><View style={{ width: 44 }} /></View><ScrollView contentContainerStyle={[s.content, { paddingBottom: inset.bottom + 28 }]}><Body testID="alerts-title" style={s.title}>Al día contigo.</Body>{q.isLoading ? <Loading /> : q.isError ? <ErrorState onRetry={() => q.refetch()} /> : !notifications?.length ? <Body testID="alerts-empty" muted>No tienes avisos por ahora. Aquí encontrarás las novedades de tus citas y tu espacio.</Body> : <><Button testID="alerts-read-all" title="Marcar todos como leídos" variant="secondary" onPress={read} />{notifications.map(n => <PressableScale key={n.id} testID={`alert-${n.id}`} style={[s.card, !n.read && s.unread]} onPress={() => { if (n.action_url?.startsWith("/") && !n.action_url.startsWith("//")) router.push(n.action_url); }}><Body size={10} muted>{n.read ? "LEÍDO" : "NUEVO"}</Body><Body weight="600">{n.title}</Body><Body size={13} muted>{n.message}</Body></PressableScale>)}</>}</ScrollView></View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1, backgroundColor: c.surface }, header: { paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12 }, content: { padding: 20, gap: 16 }, title: { fontSize: 28, lineHeight: 35, fontWeight: "300" }, card: { ...glassCard(c), padding: 16, gap: 8, borderRadius: radius.md }, unread: { borderLeftWidth: 3, borderLeftColor: c.brand } }));