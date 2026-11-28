import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, View, useWindowDimensions, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { HERO, STOCK } from "@/src/brand";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { availableToAdd } from "@/src/product-art";
import { Body, Button, Chip, ErrorState, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { CampaignDeck } from "@/src/components/shop/campaign-deck";
import { CatalogCard } from "@/src/components/shop/catalog-card";
import { TAB_SPACE, makeStyles, spacing, useTheme } from "@/src/theme";

export default function Tienda() {
  const insets = useSafeAreaInsets(); const router = useRouter(); const s = useStyles(); const { colors } = useTheme(); const { width } = useWindowDimensions();
  const cart = useCart(); const toast = useToast(); const [cat, setCat] = useState("Todo"); const q = useApi<Product[]>("/products");
  const bottomChrome = insets.bottom + TAB_SPACE; const contentWidth = Math.min(width, 680); const colW = (contentWidth - spacing.xl * 2 - 16) / 2;
  const products = q.data || []; const categories = ["Todo", ...Array.from(new Set(products.map(p => p.category)))];
  const data = products.filter(p => cat === "Todo" || p.category === cat);
  const remaining = (p: Product) => availableToAdd(p, cart.lines.find(l => l.product.id === p.id)?.quantity || 0);
  const add = (p: Product) => { if (!remaining(p)) return; cart.add(p); toast(`${p.name} · añadido a tu bolsa`); };
  return <View style={s.root} testID="shop-screen">
    <View style={[s.header, { paddingTop: insets.top + 8 }]}><View style={s.flex}><Eyebrow>MONTSE JIMÉNEZ</Eyebrow><Body testID="shop-title" style={s.headerTitle}>La colección</Body></View><IconButton testID="open-cart-button" name="shopping-bag" badge={cart.count} onPress={() => router.push("/carrito")} /></View>
    {q.isLoading ? <Loading label="Preparando la colección…" /> : q.isError ? <ErrorState onRetry={() => q.refetch()} label="No pudimos cargar el catálogo." /> : <FlatList
      testID="shop-product-list" data={data} numColumns={2} keyExtractor={p => p.id} showsVerticalScrollIndicator={false}
      style={s.list} columnWrapperStyle={{ gap: 16, paddingHorizontal: spacing.xl, marginBottom: 30 }} contentContainerStyle={{ paddingBottom: bottomChrome + (cart.count ? 64 : 10) }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={async () => { await q.refetch(); }} tintColor={colors.brand} />}
      ListHeaderComponent={<>
        <PressableScale testID="shop-editorial-hero" onPress={() => router.push("/asesora")} style={[s.hero, { height: width >= 820 ? 450 : 365 }]}>
          <Image source={{ uri: HERO }} accessibilityLabel="Montse Jiménez, universo dorado de cuidado" contentFit="cover" contentPosition="center" style={StyleSheet.absoluteFill} />
          <LinearGradient pointerEvents="none" colors={["rgba(38,20,20,0.04)", "rgba(36,17,26,0.24)", "rgba(28,14,22,0.88)"]} locations={[0,0.48,1]} style={StyleSheet.absoluteFill} />
          <View style={s.heroCopy}>
            <Body size={10} style={s.heroEyebrow}>MONTSE JIMÉNEZ · COSMÉTICA</Body>
            <Body style={s.heroTitle}>La belleza de cuidar tu piel.</Body>
            <Body size={13} style={s.heroSubtitle}>Descubre tu ritual con la orientación de nuestro centro.</Body>
            <View style={s.heroLink}><Body size={12} weight="600" style={s.heroLinkText}>ENCUENTRA TU RUTINA</Body><Body size={16} style={s.heroLinkText}>→</Body></View>
          </View>
        </PressableScale>
        <View style={s.editorialLead}>
          <Eyebrow>UN UNIVERSO DE CUIDADO</Eyebrow>
          <Body style={s.editorialTitle}>Cada piel tiene su historia.</Body>
          <Body size={13} muted style={{ maxWidth: 480 }}>Explora productos, ingredientes y tratamientos. Te ayudamos a encontrar lo que encaja contigo.</Body>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryRail}>
          {([
            { image: STOCK.skin, label: "Mi piel", action: () => router.push("/analisis") },
            { image: STOCK.shelf, label: "Productos", action: () => setCat("Todo") },
            { image: STOCK.routine, label: "Mi rutina", action: () => router.push("/(tabs)/mi-piel") },
            { image: STOCK.treatments, label: "Tratamientos", action: () => router.push("/tratamientos") },
          ] as const).map(item => (
            <PressableScale key={item.label} onPress={item.action} style={s.categoryTile}>
              <Image source={{ uri: item.image }} accessibilityLabel={item.label} contentFit="cover" style={s.categoryImage} />
              <Body size={12} weight="600" style={s.categoryLabel}>{item.label}  ↗</Body>
            </PressableScale>
          ))}
        </ScrollView>
        <View style={s.campaignHeading}>
          <Eyebrow>LA SELECCIÓN DE MONTSE</Eyebrow>
          <Body style={s.campaignTitle}>Objetos de deseo, rituales de cuidado.</Body>
        </View>
        <CampaignDeck products={products} />
        <View style={s.catalogHead}>
          <View style={s.row}><Body testID="shop-catalog-title" size={23} weight="500">La colección</Body><Body testID="shop-result-count" size={11} muted>{data.length} productos</Body></View>
          <Body size={12} muted>Cosmética seleccionada · Recogida en el centro</Body>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{categories.map(c => <Chip key={c} testID={`shop-category-${c}`} label={c} selected={cat === c} onPress={() => setCat(c)} />)}</ScrollView>
        </View>
      </>}
      ListEmptyComponent={<Body testID="shop-empty" muted style={s.empty}>No hay productos en esta categoría.</Body>}
      renderItem={({ item }) => <CatalogCard product={item} width={colW} canAdd={remaining(item) > 0} onOpen={() => router.push(`/producto/${item.id}`)} onAdd={() => add(item)} />}
      ListFooterComponent={<View style={s.footer}><Eyebrow>EL CRITERIO DE MONTSE</Eyebrow><Body testID="shop-help-note" size={14}>¿No sabes por dónde empezar?</Body><Body size={12} muted>Tu asesora te ayuda a elegir una rutina adecuada para ti.</Body><Button testID="shop-ask-advisor" title="Consultar con Ona" variant="secondary" icon="message-circle" onPress={() => router.push("/asesora")} /></View>}
    />}
    {cart.count > 0 && <View style={[s.cartBar, { bottom: bottomChrome - 8 }]}><Button testID="cart-summary-button" title={`Ver bolsa · ${cart.count} · ${eur(cart.total)}`} icon="shopping-bag" onPress={() => router.push("/carrito")} /></View>}
  </View>;
}
const useStyles = makeStyles(c => ({
  root: { flex: 1, backgroundColor: c.backgroundPearl },
  header: { paddingHorizontal: spacing.xl, paddingBottom: 13, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: c.border },
  flex: { flex: 1, gap: 3 }, headerTitle: { fontSize: 24, lineHeight: 29, fontWeight: "400", letterSpacing: 0.1 },
  list: { alignSelf: "center", width: "100%", maxWidth: 780 },
  hero: { position: "relative", overflow: "hidden", backgroundColor: c.orbBottom, justifyContent: "flex-end", marginBottom: 12 },
  heroCopy: { paddingHorizontal: 26, paddingVertical: 34, gap: 12 },
  heroEyebrow: { letterSpacing: 2.4, color: "#F4D6A9" },
  heroTitle: { fontSize: 37, lineHeight: 42, fontWeight: "300", letterSpacing: -1, color: "#FFFFFF", maxWidth: 390 },
  heroSubtitle: { color: "#F9EEDF", maxWidth: 340, lineHeight: 19 },
  heroLink: { marginTop: 10, paddingVertical: 13, paddingHorizontal: 17, alignSelf: "flex-start", flexDirection: "row", gap: 16, alignItems: "center", borderWidth: 1, borderColor: "#E9D1A8", backgroundColor: "rgba(34,17,20,0.30)" },
  heroLinkText: { color: "#FFF7EA", letterSpacing: 1.2 },
  editorialLead: { paddingHorizontal: spacing.xl, paddingTop: 32, paddingBottom: 21, gap: 11 },
  editorialTitle: { fontSize: 32, lineHeight: 37, fontWeight: "300", letterSpacing: -0.5 },
  categoryRail: { paddingHorizontal: spacing.xl, gap: 12, paddingBottom: 22 },
  categoryTile: { width: 154, gap: 9 },
  categoryImage: { width: 154, height: 177, borderRadius: 2, backgroundColor: c.surfaceTertiary },
  categoryLabel: { letterSpacing: 0.4, paddingLeft: 2 },
  campaignHeading: { paddingHorizontal: spacing.xl, paddingTop: 22, paddingBottom: 16, gap: 9, borderTopWidth: 1, borderTopColor: c.border },
  campaignTitle: { fontSize: 25, lineHeight: 31, fontWeight: "300" },
  catalogHead: { marginTop: 30, padding: spacing.xl, gap: 11, borderTopWidth: 1, borderTopColor: c.border },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  filters: { gap: 8, paddingTop: 9, paddingBottom: 8 }, empty: { padding: spacing.xl },
  footer: { margin: spacing.xl, paddingVertical: 24, gap: 12, borderTopWidth: 1, borderTopColor: c.border },
  cartBar: { position: "absolute", left: spacing.xl, right: spacing.xl, maxWidth: 640, alignSelf: "center" }
}));
