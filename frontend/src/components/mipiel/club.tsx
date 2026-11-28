import { useState } from "react";
import { View } from "react-native";
import Feather from "@react-native-vector-icons/feather";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { Body, Button, Display, Eyebrow, Loading } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function ClubPanel() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { refresh } = useAuth();
  const toast = useToast();
  const loyalty = useApi<any>("/loyalty");
  const [redeeming, setRedeeming] = useState(false);
  const L = loyalty.data;
  if (loyalty.isLoading) return <Loading />;
  const pts = L?.points ?? 0;
  const goal = L?.next_tier ? pts + L.points_to_next : pts || 1;

  const redeem = async () => {
    setRedeeming(true);
    try {
      const c = await api("/loyalty/redeem", { method: "POST" });
      toast(`Cupón ${c.code} creado`);
      loyalty.refetch();
      refresh();
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <View style={{ gap: spacing.xl }} testID="club-panel">
      <View style={styles.wallet} testID="loyalty-wallet">
        <View style={styles.rowBetween}>
          <Body size={12} weight="600" style={{ color: colors.brandSecondary, letterSpacing: 1.6 }}>CLUB · NIVEL {String(L?.tier ?? "Esencia").toUpperCase()}</Body>
          <Feather name="award" size={18} color={colors.brandSecondary} />
        </View>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing.sm }}>
          <Display size={60} style={{ color: colors.onSurfaceInverse }} testID="loyalty-points">{pts}</Display>
          <Body style={{ color: colors.border, marginBottom: 14 }}>puntos</Body>
        </View>
        <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.min(100, (pts / goal) * 100)}%` }]} /></View>
        <Body size={12} style={{ color: colors.border }}>{L?.next_tier ? `Te faltan ${L.points_to_next} puntos para el nivel ${L.next_tier}` : "Has alcanzado el nivel más alto"}</Body>
        <Button testID="redeem-points-button" title={`Canjear ${L?.redeem_points ?? 200} pts por ${L?.redeem_value ?? 10} €`} variant="gold" onPress={redeem} loading={redeeming} disabled={pts < (L?.redeem_points ?? 200)} style={{ marginTop: spacing.sm }} />
      </View>

      <View style={styles.how}>
        {[["calendar", "1 € = 1 punto", "en tratamientos"], ["shopping-bag", "1 € = 1 punto", "en productos"], ["zap", "+20 puntos", "huecos recomendados"]].map(([icon, a, b]) => (
          <View key={b} style={styles.howItem}>
            <Feather name={icon as any} size={18} color={colors.brand} />
            <Body size={13} weight="600" style={{ textAlign: "center" }}>{a}</Body>
            <Body size={11} muted style={{ textAlign: "center" }}>{b}</Body>
          </View>
        ))}
      </View>

      <View style={{ gap: spacing.md }}>
        <Eyebrow>Mis cupones y regalos</Eyebrow>
        {(L?.coupons || []).length === 0 ? <Body muted>Aún no tienes cupones. Acumula puntos o espera tu regalo de cumpleaños.</Body> : null}
        {(L?.coupons || []).map((c: any) => (
          <View key={c.id} style={styles.coupon} testID={`coupon-${c.code}`}>
            <View style={styles.couponIcon}><Feather name={c.kind === "birthday" ? "gift" : "tag"} size={20} color={colors.onBrandTertiary} /></View>
            <View style={{ flex: 1 }}>
              <Body weight="600">{c.title}</Body>
              <Body size={12} muted>{c.description}</Body>
              <Body size={12} weight="700" style={{ letterSpacing: 1.2, marginTop: 4 }}>{c.code}</Body>
            </View>
          </View>
        ))}
      </View>

      <View style={{ gap: spacing.xs }}>
        <Eyebrow>Movimientos</Eyebrow>
        {(L?.history || []).slice(0, 8).map((h: any) => (
          <View key={h.id} style={styles.histRow}>
            <Body style={{ flex: 1 }} muted>{h.reason}</Body>
            <Body weight="600" style={{ color: h.points > 0 ? colors.success : colors.error }}>{h.points > 0 ? "+" : ""}{h.points}</Body>
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  wallet: { backgroundColor: c.surfaceInverse, borderRadius: 28, padding: spacing.xl, gap: spacing.xs },
  bar: { height: 4, borderRadius: 2, backgroundColor: c.onSurfaceTertiary, overflow: "hidden", marginBottom: spacing.xs },
  barFill: { height: 4, backgroundColor: c.brandPrimary },
  how: { flexDirection: "row", gap: spacing.sm },
  howItem: { flex: 1, alignItems: "center", gap: 4, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md },
  coupon: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: c.borderStrong, borderStyle: "dashed", padding: spacing.lg },
  couponIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" },
  histRow: { flexDirection: "row", paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: c.divider },
}));
