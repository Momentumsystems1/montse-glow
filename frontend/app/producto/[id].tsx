import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { Body, Button, Display, ErrorState, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { img } from "@/src/brand";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const cart = useCart();
  const toast = useToast();
  const q = useApi<Product>(`/products/${id}`);
  const ing = useApi<{ skin_type: string | null; suitable: boolean; ingredients: { name: string; purpose: string; verdict: "good" | "caution" | "neutral"; reason: string }[] }>(`/products/${id}/ingredients`);
  const [qty, setQty] = useState(1);
  const p = q.data;

  if (q.isLoading) return <View style={styles.root}><Loading /></View>;
  if (!p) return <View style={[styles.root, { paddingTop: insets.top + 80 }]}><ErrorState onRetry={() => q.refetch()} /></View>;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image source={{ uri: img(p.image) }} style={styles.fill} contentFit="cover" transition={300} />
          <LinearGradient colors={[colors.scrim, "transparent"]} style={[styles.fill, { height: 140 }]} />
        </View>
        <View style={styles.body}>
          <Eyebrow>Montse Jiménez · {p.category}</Eyebrow>
          <Display size={32} testID="product-name">{p.name}</Display>
          <Display size={18} italic style={{ color: colors.brand }}>{p.tagline}</Display>
          <View style={styles.meta}>
            <Body size={22} weight="600" testID="product-price">{eur(p.price)}</Body>
            <Body muted>{p.size}</Body>
          </View>
          <Body style={{ lineHeight: 22 }}>{p.description}</Body>
          {ing.data && ing.data.ingredients.length ? (
            <View style={styles.ingBox} testID="product-ingredients">
              <Eyebrow>Sus componentes y tu piel</Eyebrow>
              {!ing.data.suitable ? (
                <View style={styles.ingWarn} testID="product-not-advised">
                  <Feather name="alert-triangle" size={16} color={colors.warning} />
                  <Body size={13} style={{ flex: 1 }}>Este producto no es el más indicado para tu piel {ing.data.skin_type}. Antes de comprarlo, consúltalo con Montse.</Body>
                </View>
              ) : null}
              {ing.data.ingredients.map((i) => (
                <PressableScale key={i.name} testID={`product-ingredient-${i.name}`} onPress={() => router.push({ pathname: "/ingrediente", params: { name: i.name } })} style={styles.ingRow}>
                  <Feather name={i.verdict === "good" ? "check-circle" : i.verdict === "caution" ? "alert-circle" : "info"} size={18} color={i.verdict === "good" ? colors.success : i.verdict === "caution" ? colors.warning : colors.muted} />
                  <View style={{ flex: 1 }}>
                    <Body size={14} weight="700">{i.name}</Body>
                    <Body size={12} muted>{i.purpose}</Body>
                    <Body size={12} weight="600" style={{ color: i.verdict === "good" ? colors.success : i.verdict === "caution" ? colors.warning : colors.muted }}>{i.reason}</Body>
                  </View>
                  <Feather name="chevron-right" size={16} color={colors.muted} />
                </PressableScale>
              ))}
            </View>
          ) : null}
          <View style={styles.skin}>
            <Feather name="droplet" size={14} color={colors.brand} />
            <Body size={13} muted>Ideal para piel {p.skin_types.join(", ")}</Body>
          </View>
          <PressableScale testID="product-ask-advisor" onPress={() => router.push("/asesora")} style={styles.ask}>
            <Feather name="message-circle" size={18} color={colors.onBrandTertiary} />
            <Body style={{ flex: 1, color: colors.onBrandTertiary }} weight="500">¿Es para mí? Pregunta a tu asesora</Body>
            <Feather name="arrow-right" size={16} color={colors.onBrandTertiary} />
          </PressableScale>
          <View style={styles.pickup}>
            <Feather name="map-pin" size={14} color={colors.muted} />
            <Body size={13} muted>Recógelo en Joaquim Valls, 85 · Nou Barris, o paga con tarjeta en la app.</Body>
          </View>
        </View>
      </ScrollView>
      <View style={[styles.back, { top: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="product-back-button" onPress={() => router.back()} />
      </View>
      <View style={[styles.sticky, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.qty}>
          <PressableScale testID="product-qty-minus" onPress={() => setQty(Math.max(1, qty - 1))} style={styles.qtyBtn}><Feather name="minus" size={16} color={colors.onSurface} /></PressableScale>
          <Body weight="600" testID="product-qty">{qty}</Body>
          <PressableScale testID="product-qty-plus" onPress={() => setQty(Math.min(10, qty + 1))} style={styles.qtyBtn}><Feather name="plus" size={16} color={colors.onSurface} /></PressableScale>
        </View>
        <Button testID="product-add-to-cart" title="Añadir a la bolsa" style={{ flex: 1 }} onPress={() => { cart.add(p, qty); toast("Añadido a tu bolsa"); }} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  ingBox: { gap: spacing.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.glass, padding: spacing.md },
  ingWarn: { flexDirection: "row", gap: spacing.sm, alignItems: "center", backgroundColor: c.brandTertiary, borderRadius: radius.md, padding: spacing.sm },
  ingRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderTopWidth: 1, borderTopColor: c.divider, paddingTop: spacing.sm, minHeight: 56 },
  root: { flex: 1, backgroundColor: c.surface },
  hero: { height: 440, backgroundColor: c.surfaceTertiary },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  body: { padding: spacing.xl, gap: spacing.md },
  meta: { flexDirection: "row", alignItems: "baseline", gap: spacing.md },
  skin: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  ask: { flexDirection: "row", gap: spacing.md, alignItems: "center", backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.sm },
  pickup: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  back: { position: "absolute", left: spacing.lg },
  sticky: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", gap: spacing.md, alignItems: "center", paddingHorizontal: spacing.xl, paddingTop: spacing.md, backgroundColor: c.surfaceSecondary, borderTopWidth: 1, borderTopColor: c.border },
  qty: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderWidth: 1, borderColor: c.border, borderRadius: radius.pill, paddingHorizontal: spacing.xs, height: 50 },
  qtyBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
}));
