import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useQueryClient } from "@tanstack/react-query";
import { BACKEND_URL, api } from "@/src/api";
import { useCart } from "@/src/cart";
import { Body, Button, Display, Eyebrow, Field, IconButton, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { img } from "@/src/brand";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Carrito() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const cart = useCart();
  const toast = useToast();
  const qc = useQueryClient();
  const [method, setMethod] = useState<"pickup" | "card">("pickup");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState("");
  const [quote, setQuote] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | { method: string; points: number }>(null);
  const items = cart.lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity }));
  const itemsKey = JSON.stringify(items);

  useEffect(() => {
    if (!items.length) return setQuote(null);
    api("/orders/quote", { body: { items, method, code: applied || undefined } })
      .then(setQuote)
      .catch((e) => {
        toast(e.message, "error");
        setApplied("");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, applied]);

  const pollPayment = async (sessionId: string) => {
    for (let i = 0; i < 30; i++) {
      try {
        const s = await api(`/payments/status/${sessionId}`);
        if (s.payment_status === "paid") return true;
        if (s.status === "expired") return false;
      } catch {}
      await new Promise((r) => setTimeout(r, 3000));
    }
    return false;
  };

  const checkout = async () => {
    setBusy(true);
    try {
      const r = await api("/orders", { body: { items, method, code: applied || undefined, origin_url: BACKEND_URL } });
      if (method === "card" && r.checkout_url) {
        if (Platform.OS === "web") window.open(r.checkout_url, "_blank");
        else await WebBrowser.openBrowserAsync(r.checkout_url);
        toast("Comprobando el pago...", "info");
        const ok = await pollPayment(r.session_id);
        if (!ok) {
          toast("No hemos recibido el pago. Puedes intentarlo de nuevo.", "error");
          return;
        }
      }
      setDone({ method, points: r.order.points_to_earn });
      cart.clear();
      qc.invalidateQueries({ queryKey: ["/orders/mine"] });
      qc.invalidateQueries({ queryKey: ["/loyalty"] });
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <View style={[styles.root, styles.center, { paddingBottom: insets.bottom }]}>
        <View style={{ alignItems: "center", gap: spacing.md, padding: spacing.xl }} testID="order-success">
          <View style={styles.doneIcon}><Feather name="check" size={32} color={colors.onBrandPrimary} /></View>
          <Display size={30} style={{ textAlign: "center" }}>{done.method === "card" ? "¡Pago completado!" : "¡Reservado!"}</Display>
          <Body muted style={{ textAlign: "center" }}>
            {done.method === "card" ? `Ya puedes pasar a recogerlo. Has sumado ${done.points} puntos.` : `Te lo guardamos en el centro. Pagas al recoger y sumas ${done.points} puntos.`}
          </Body>
          <Button testID="order-done-button" title="Seguir" onPress={() => router.back()} style={{ alignSelf: "stretch", marginTop: spacing.lg }} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="x" testID="cart-close-button" onPress={() => router.back()} />
        <Display size={24}>Tu bolsa</Display>
      </View>
      {cart.lines.length === 0 ? (
        <View style={[styles.center, { flex: 1, gap: spacing.md, padding: spacing.xl }]} testID="cart-empty">
          <Feather name="shopping-bag" size={32} color={colors.brandSecondary} />
          <Body muted>Tu bolsa está vacía.</Body>
        </View>
      ) : (
        <>
          <KeyboardAwareScrollView bottomOffset={120} contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: insets.bottom + 140 }} keyboardShouldPersistTaps="handled">
            {cart.lines.map((l) => (
              <View key={l.product.id} style={styles.line} testID={`cart-line-${l.product.id}`}>
                <Image source={{ uri: img(l.product.image) }} style={styles.img} contentFit="cover" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Body weight="600" numberOfLines={2}>{l.product.name}</Body>
                  <Body size={13} muted>{eur(l.product.price)}</Body>
                  <View style={styles.qty}>
                    <PressableScale testID={`cart-minus-${l.product.id}`} onPress={() => cart.setQty(l.product.id, l.quantity - 1)} style={styles.qBtn}><Feather name="minus" size={14} color={colors.onSurface} /></PressableScale>
                    <Body weight="600">{l.quantity}</Body>
                    <PressableScale testID={`cart-plus-${l.product.id}`} onPress={() => cart.setQty(l.product.id, l.quantity + 1)} style={styles.qBtn}><Feather name="plus" size={14} color={colors.onSurface} /></PressableScale>
                  </View>
                </View>
              </View>
            ))}

            <Eyebrow>¿Cómo lo quieres?</Eyebrow>
            {([["pickup", "map-pin", "Reservar y recoger en el centro", "Pagas al recogerlo en Joaquim Valls, 85"], ["card", "credit-card", "Pagar ahora con tarjeta", "Pago seguro y recoges sin esperas"]] as const).map(([m, icon, title, sub]) => (
              <PressableScale key={m} testID={`checkout-method-${m}`} onPress={() => setMethod(m)} style={[styles.method, method === m && styles.methodSel]}>
                <Feather name={icon} size={20} color={colors.onSurface} />
                <View style={{ flex: 1 }}>
                  <Body weight="600">{title}</Body>
                  <Body size={12} muted>{sub}</Body>
                </View>
                <View style={[styles.radio, method === m && styles.radioSel]} />
              </PressableScale>
            ))}

            <View style={styles.codeRow}>
              <View style={{ flex: 1 }}>
                <Field testID="cart-code-input" label="Código de promoción o cupón" value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="LUZ15" />
              </View>
              <Button testID="cart-apply-code" title="Aplicar" variant="secondary" onPress={() => setApplied(code.trim())} style={{ alignSelf: "flex-end" }} />
            </View>

            {quote && (
              <View style={styles.summary} testID="cart-summary">
                <Row label="Subtotal" value={eur(quote.subtotal)} />
                {quote.discount > 0 ? <Row label={`Descuento (${quote.applied?.code})`} value={`-${eur(quote.discount)}`} /> : null}
                <Row label="Total" value={eur(quote.total)} bold />
                <Body size={12} style={{ color: colors.brand }}>Sumarás {quote.points_to_earn} puntos con esta compra</Body>
              </View>
            )}
          </KeyboardAwareScrollView>
          <KeyboardStickyView offset={{ opened: insets.bottom }}>
            <View style={[styles.sticky, { paddingBottom: insets.bottom + spacing.md }]}>
              <Button testID="checkout-button" title={method === "card" ? `Pagar ${quote ? eur(quote.total) : ""}` : "Confirmar reserva"} icon={method === "card" ? "lock" : "check"} onPress={checkout} loading={busy} />
            </View>
          </KeyboardStickyView>
        </>
      )}
    </View>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Body muted={!bold} weight={bold ? "700" : undefined} size={bold ? 16 : 14}>{label}</Body>
      <Body weight={bold ? "700" : undefined} size={bold ? 16 : 14} testID={bold ? "cart-total" : undefined}>{value}</Body>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  center: { alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: c.border },
  line: { flexDirection: "row", gap: spacing.md },
  img: { width: 80, height: 100, borderRadius: radius.md, backgroundColor: c.surfaceTertiary },
  qty: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.xs },
  qBtn: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  method: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: spacing.lg, backgroundColor: c.surfaceSecondary },
  methodSel: { borderColor: c.surfaceInverse },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: c.borderStrong },
  radioSel: { borderWidth: 6, borderColor: c.surfaceInverse },
  codeRow: { flexDirection: "row", gap: spacing.sm },
  summary: { gap: spacing.sm, backgroundColor: c.surfaceTertiary, borderRadius: radius.lg, padding: spacing.lg },
  sticky: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, backgroundColor: c.surfaceSecondary, borderTopWidth: 1, borderTopColor: c.border },
  doneIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
}));
