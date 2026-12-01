import { useState } from "react";
import { ImageBackground, ScrollView, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { Body, Button, Display, ErrorState, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { img } from "@/src/brand";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

const ART = [require("../../assets/montse-v1/product-gold.jpg"),require("../../assets/montse-v1/product-cream.jpg"),require("../../assets/montse-v1/product-rose.jpg"),require("../../assets/montse-v1/product-aqua.jpg"),require("../../assets/montse-v1/product-blue.jpg"),require("../../assets/montse-v1/product-green.jpg")];
export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const cart = useCart();
  const toast = useToast();
  const q = useApi<Product>(`/products/${id}`);
  const [qty, setQty] = useState(1);
  const p = q.data;

  if (q.isLoading) return <View style={styles.root}><Loading /></View>;
  if (!p) return <View style={[styles.root, { paddingTop: insets.top + 80 }]}><ErrorState onRetry={() => q.refetch()} /></View>;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image source={p.id.startsWith("concept-") ? ART[(Number(p.id.split("-")[1]) - 1) % ART.length] : { uri: img(p.image) }} style={styles.fill} contentFit="cover" transition={300} />
          <LinearGradient colors={["rgba(31,20,27,.56)", "transparent"]} style={[styles.fill, { height: 140 }]} />
          <View style={styles.heroLabel}><Body size={10} weight="700" style={{color:"#FFF1D8",letterSpacing:2}}>MONTSE JIMÉNEZ · COLLECTION</Body></View>
        </View>
        <View style={styles.body}>
          <Eyebrow>Montse Jiménez · {p.category}</Eyebrow>
          <Display size={32} testID="product-name">{p.name}</Display>
          <Display size={18} italic style={{ color: colors.brand }}>{p.tagline}</Display>
          <View style={styles.meta}>
            <Body size={22} weight="600" testID="product-price">{p.id.startsWith("concept-") ? "Precio a confirmar" : eur(p.price)}</Body>
            <Body muted>{p.size}</Body>
          </View>
          <Body style={{ lineHeight: 22 }}>{p.description}</Body>
          <View style={styles.editorialPanel}>
            <Image source={require("../../assets/montse-v1/background-aqua.jpg")} style={styles.editorialImage} contentFit="cover" />
            <View style={styles.editorialText}><Eyebrow>EL RITUAL MONTSE</Eyebrow><Display size={23} italic>Tu cuidado, a tu manera.</Display><Body size={12} muted>Consulta a Ona para integrar el producto en tu rutina personal.</Body></View>
          </View>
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
        <Button testID="product-add-to-cart" title={p.id.startsWith("concept-") ? "Guardar en bolsa · demo" : "Añadir a la bolsa"} style={{ flex: 1 }} onPress={() => { cart.add(p, qty); toast("Añadido a tu bolsa"); }} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  hero: { height: 470, backgroundColor: c.surfaceTertiary },
  heroLabel: { position: "absolute", bottom: 20, left: spacing.xl, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: "rgba(255,230,197,.8)", backgroundColor: "rgba(25,21,30,.32)", borderRadius: 4 },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  body: { padding: spacing.xl, gap: spacing.md },
  meta: { flexDirection: "row", alignItems: "baseline", gap: spacing.md },
  editorialPanel: { position:"relative",overflow:"hidden",minHeight:145,borderRadius:radius.lg,justifyContent:"center" },
  editorialImage: { position:"absolute",top:0,bottom:0,left:0,right:0,width:"100%",height:"100%" },
  editorialText: { padding:spacing.lg,gap:8 },
  skin: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  ask: { flexDirection: "row", gap: spacing.md, alignItems: "center", backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.sm },
  pickup: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  back: { position: "absolute", left: spacing.lg },
  sticky: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", gap: spacing.md, alignItems: "center", paddingHorizontal: spacing.xl, paddingTop: spacing.md, backgroundColor: c.surfaceSecondary, borderTopWidth: 1, borderTopColor: c.border },
  qty: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderWidth: 1, borderColor: c.border, borderRadius: radius.pill, paddingHorizontal: spacing.xs, height: 50 },
  qtyBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
}));
