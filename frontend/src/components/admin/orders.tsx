import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Loading, StatusPill, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function OrdersPanel({ onChange }: { onChange: () => void }) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const q = useApi<any[]>("/admin/orders");
  const set = async (id: string, status: string) => {
    try {
      await api(`/admin/orders/${id}/status`, { body: { status } });
      toast(status === "picked_up" ? "Pedido entregado · puntos sumados" : "Pedido actualizado");
      q.refetch();
      onChange();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  if (q.isLoading) return <Loading />;
  return (
    <FlatList
      data={q.data || []}
      keyExtractor={(o) => o.id}
      contentContainerStyle={{ padding: spacing.xl, gap: spacing.md, paddingBottom: insets.bottom + spacing.xl }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}
      ListEmptyComponent={<Body muted testID="orders-empty">Aún no hay pedidos.</Body>}
      renderItem={({ item: o }) => (
        <View style={styles.card} testID={`admin-order-${o.id}`}>
          <View style={styles.rowBetween}>
            <Body weight="700">{o.client_name}</Body>
            <StatusPill status={o.status} />
          </View>
          {o.items.map((i: any) => <Body key={i.product_id} size={13}>{i.quantity}× {i.name}</Body>)}
          <Body size={13} muted>{o.method === "pickup" ? "Paga al recoger" : "Pagado con tarjeta"} · Total {eur(o.total)}{o.discount ? ` (desc. ${eur(o.discount)})` : ""}</Body>
          {["reserved", "paid", "ready"].includes(o.status) ? (
            <View style={styles.actions}>
              {o.status !== "ready" ? <Button testID={`order-ready-${o.id}`} title="Listo" variant="secondary" onPress={() => set(o.id, "ready")} style={{ flex: 1, minHeight: 44 }} /> : null}
              <Button testID={`order-picked-${o.id}`} title="Entregado" onPress={() => set(o.id, "picked_up")} style={{ flex: 1, minHeight: 44 }} />
            </View>
          ) : null}
        </View>
      )}
    />
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
}));
