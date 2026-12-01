import { ScrollView, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { SKIN_TYPES, labelOf } from "@/src/brand";
import { Avatar, Body, Button, Display, Eyebrow, IconButton, PressableScale, StatusPill, eur } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Cuenta() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const orders = useApi<any[]>(user ? "/orders/mine" : null);
  if (!user) return <Redirect href="/welcome" />;

  const Row = ({ icon, label, value, onPress, testID }: { icon: any; label: string; value?: string; onPress?: () => void; testID: string }) => (
    <PressableScale testID={testID} onPress={onPress} disabled={!onPress} style={styles.row}>
      <Feather name={icon} size={18} color={colors.onSurface} />
      <Body style={{ flex: 1 }} weight="500">{label}</Body>
      {value ? <Body muted size={13}>{value}</Body> : null}
      {onPress ? <Feather name="chevron-right" size={18} color={colors.muted} /> : null}
    </PressableScale>
  );

  return (
    <View style={styles.root} testID="account-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="account-back-button" onPress={() => router.back()} />
        <Body weight="600" size={15}>Mi cuenta</Body>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: insets.bottom + spacing.xl }}>
        <View style={styles.id}>
          <Avatar name={user.name} size={64} />
          <View style={{ flex: 1 }}>
            <Display size={26}>{user.name}</Display>
            <Body muted size={13}>{user.email}</Body>
          </View>
        </View>

        <View>
          <Row testID="account-skin-row" icon="droplet" label="Valoración de mi piel" value={user.skin_type ? `Piel ${labelOf(SKIN_TYPES, user.skin_type).toLowerCase()}` : "Pendiente"} onPress={() => router.push("/prediagnostico")} />
          <Row testID="account-privacy-row" icon="shield" label="Privacidad y mis datos" onPress={() => router.push("/privacidad")} />
          <Row testID="account-terms-row" icon="file-text" label="Condiciones de la demo" onPress={() => router.push("/condiciones")} />
          <Row testID="account-advisor-row" icon="message-circle" label="Mi asesora de piel" onPress={() => router.push("/asesora")} />
          <Row testID="account-phone-row" icon="phone" label="Teléfono" value={user.phone || "—"} />
          <Row testID="account-birthday-row" icon="gift" label="Cumpleaños" value={user.birthday ? user.birthday.split("-").reverse().join("/") : "—"} />
        </View>

        <View style={{ gap: spacing.md }}>
          <Eyebrow>Mis pedidos</Eyebrow>
          {(orders.data || []).length === 0 ? <Body muted>Todavía no has hecho pedidos.</Body> : null}
          {(orders.data || []).map((o) => (
            <View key={o.id} style={styles.order} testID={`order-${o.id}`}>
              <View style={{ flex: 1, gap: 2 }}>
                <Body weight="600">{o.items.map((i: any) => `${i.quantity}× ${i.name}`).join(", ")}</Body>
                <Body size={12} muted>{o.method === "pickup" ? "Recoger en el centro" : "Pagado con tarjeta"} · {eur(o.total)}</Body>
              </View>
              <StatusPill status={o.status} />
            </View>
          ))}
        </View>

        <Button testID="logout-button" title="Cerrar sesión" variant="secondary" icon="log-out" onPress={async () => { await logout(); router.replace("/welcome"); }} />
        <Body size={11} muted style={{ textAlign: "center" }} testID="account-credits">Versión demo · desarrollada por Momentum Systems</Body>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  id: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, borderBottomWidth: 1, borderBottomColor: c.divider },
  order: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, ...glassCard(c), borderRadius: radius.lg },
}));
