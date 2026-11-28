import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { Chip, Display, Eyebrow, IconButton, Loading } from "@/src/components/ui";
import { AgendaPanel } from "@/src/components/admin/agenda";
import { AdvisorPanel } from "@/src/components/admin/advisor";
import { DiagnosticosPanel } from "@/src/components/admin/diagnosticos";
import { PrivacyPanel } from "@/src/components/admin/privacy";
import { OrdersPanel } from "@/src/components/admin/orders";
import { PromosPanel } from "@/src/components/admin/promos";
import { ClientesPanel } from "@/src/components/admin/clientes";
import { CentroPanel } from "@/src/components/admin/centro";
import { Aurora, Rise } from "@/src/components/fx";
import { makeStyles, spacing } from "@/src/theme";

const TABS = [
  ["agenda", "Agenda", "calendar"],
  ["ia", "Ona", "message-square"],
  ["piel", "Valoraciones", "droplet"],
  ["pedidos", "Pedidos", "shopping-bag"],
  ["promos", "Promos", "tag"],
  ["clientas", "Clientas", "users"],
  ["centro", "Centro", "settings"],
  ["privacidad", "Privacidad", "shield"],
] as const;

export default function Admin() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("agenda");
  const summary = useApi<any>(user?.role === "admin" ? "/admin/summary" : null);
  if (loading) return <Loading />;
  if (!user || user.role !== "admin") return <Redirect href="/login" />;
  const s = summary.data || {};
  const counts: Record<string, number> = { agenda: s.pending_appointments, ia: s.pending_advice, piel: s.pending_skin, pedidos: s.open_orders };

  return (
    <View style={styles.root}>
      <Aurora />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Eyebrow>Panel del centro</Eyebrow>
            <Display size={28}>Hola, {user.name.split(" ")[0]}</Display>
          </View>
          <IconButton name="log-out" testID="admin-logout-button" onPress={async () => { await logout(); router.replace("/welcome"); }} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chipContent}>
          {TABS.map(([k, label, icon]) => (
            <Chip key={k} testID={`admin-tab-${k}`} icon={icon} label={counts[k] ? `${label} · ${counts[k]}` : label} selected={tab === k} onPress={() => setTab(k)} />
          ))}
        </ScrollView>
      </View>
      <Rise key={tab} style={{ flex: 1 }}>
        {tab === "agenda" && <AgendaPanel onChange={() => summary.refetch()} />}
        {tab === "ia" && <AdvisorPanel onChange={() => summary.refetch()} />}
        {tab === "piel" && <DiagnosticosPanel onChange={() => summary.refetch()} />}
        {tab === "pedidos" && <OrdersPanel onChange={() => summary.refetch()} />}
        {tab === "promos" && <PromosPanel />}
        {tab === "clientas" && <ClientesPanel />}
        {tab === "centro" && <CentroPanel />}
        {tab === "privacidad" && <PrivacyPanel />}
      </Rise>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: spacing.xl, borderBottomWidth: 1, borderBottomColor: c.border, backgroundColor: c.glass },
  row: { flexDirection: "row", alignItems: "center" },
  chipRow: { height: 56, flexGrow: 0, flexShrink: 0, marginHorizontal: -spacing.xl },
  chipContent: { gap: spacing.sm, paddingHorizontal: spacing.xl, alignItems: "center" },
}));
