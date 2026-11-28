import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { HERO, STOCK } from "@/src/brand";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { availableToAdd } from "@/src/product-art";
import { Body, Button, Chip, ErrorState, Eyebrow, IconButton, Loading, eur } from "@/src/components/ui";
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
    <View style={{ marginHorizontal: spacing.xl, marginTop: 16, marginBottom: 8, height: 245, borderRadius: 18, overflow: "hidden" }}>
      <Image source={{ uri: HERO }} accessibilityLabel="Campaña dorada Montse Jiménez Estética" contentFit="cover" style={{ width: "100%", height: "100%" }} />
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: 12, paddingVertical: 10 }}>
      {([
        { image: STOCK.skin, label: "Cuidado facial" },
        { image: STOCK.routine, label: "Rituales de belleza" },
        { image: STOCK.shelf, label: "Tu cosmética" },
        { image: STOCK.space, label: "Experiencia en cabina" },
      ] as const).map(item => (
        <View key={item.label} style={{ width: 145, gap: 6 }}>
          <Image source={{ uri: item.image }} accessibilityLabel={item.label} contentFit="cover" style={{ width: 145, height: 116, borderRadius: 12 }} />
          <Body size={12}>{item.label}</Body>
        </View>
      ))}
    </ScrollView>
    {q.isLoading ? <Loading label="Preparando la colección…" /> : q.isError ? <ErrorState onRetry={() => q.refetch()} label="No pudimos cargar el catálogo." /> : <FlatList
      testID="shop-product-list" data={data} numColumns={2} keyExtractor={p => p.id} showsVerticalScrollIndicator={false}
      style={s.list} columnWrapperStyle={{ gap: 16, paddingHorizontal: spacing.xl, marginBottom: 30 }} contentContainerStyle={{ paddingBottom: bottomChrome + (cart.count ? 64 : 10) }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={async () => { await q.refetch(); }} tintColor={colors.brand} />}
      ListHeaderComponent={<>
        <View style={s.intro}><Body testID="shop-editorial-eyebrow" style={s.eyebrow}>EL UNIVERSO DE TU CUIDADO</Body><Body testID="shop-editorial-title" style={s.editorialTitle}>{"Cada fórmula,\nun pequeño ritual."}</Body><Body testID="shop-editorial-description" size={13} muted>Descubre la cosmética de Montse, desde una nueva mirada.</Body></View>
        <CampaignDeck products={products} />
        <View style={s.catalogHead}><View style={s.row}><Body testID="shop-catalog-title" size={21} weight="500">Encuentra tu cuidado</Body><Body testID="shop-result-count" size={11} muted>{data.length} productos</Body></View><Body size={12} muted>La colección completa. Recogida en el centro.</Body><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{categories.map(c => <Chip key={c} testID={`shop-category-${c}`} label={c} selected={cat === c} onPress={() => setCat(c)} />)}</ScrollView></View>
      </>}
      ListEmptyComponent={<Body testID="shop-empty" muted style={s.empty}>No hay productos en esta categoría.</Body>}
      renderItem={({ item }) => <CatalogCard product={item} width={colW} canAdd={remaining(item) > 0} onOpen={() => router.push(`/producto/${item.id}`)} onAdd={() => add(item)} />}
      ListFooterComponent={<View style={s.footer}><Eyebrow>EL CRITERIO DE MONTSE</Eyebrow><Body testID="shop-help-note" size={14}>¿No sabes por dónde empezar?</Body><Body size={12} muted>Tu asesora te ayuda a elegir una rutina adecuada para ti.</Body><Button testID="shop-ask-advisor" title="Consultar con Ona" variant="secondary" icon="message-circle" onPress={() => router.push("/asesora")} /></View>}
    />}
    {cart.count > 0 && <View style={[s.cartBar, { bottom: bottomChrome - 8 }]}><Button testID="cart-summary-button" title={`Ver bolsa · ${cart.count} · ${eur(cart.total)}`} icon="shopping-bag" onPress={() => router.push("/carrito")} /></View>}
  </View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1, backgroundColor: c.backgroundPearl }, header: { paddingHorizontal: spacing.xl, paddingBottom: 13, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: c.border }, flex: { flex: 1, gap: 3 }, headerTitle: { fontSize: 25, lineHeight: 30, fontWeight: "400", letterSpacing: -0.5 }, list: { alignSelf: "center", width: "100%", maxWidth: 680 }, intro: { padding: spacing.xl, gap: 9 }, eyebrow: { fontSize: 9, letterSpacing: 1.8, color: c.brand, fontWeight: "600" }, editorialTitle: { fontSize: 29, lineHeight: 34, letterSpacing: -0.6, fontWeight: "300" }, catalogHead: { marginTop: 20, padding: spacing.xl, gap: 9, borderTopWidth: 1, borderTopColor: c.border }, row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }, filters: { gap: 8, paddingTop: 9 }, empty: { padding: spacing.xl }, footer: { margin: spacing.xl, paddingVertical: 24, gap: 12, borderTopWidth: 1, borderTopColor: c.border }, cartBar: { position: "absolute", left: spacing.xl, right: spacing.xl, maxWidth: 640, alignSelf: "center" } }));