import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, View, Modal, Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/auth";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product, ShelfItem } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { availableToAdd } from "@/src/product-art";
import { Body, Button, Chip, ErrorState, Eyebrow, IconButton, Loading, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { CampaignDeck } from "@/src/components/shop/campaign-deck";
import { CatalogCard } from "@/src/components/shop/catalog-card";
import { SmartShopGuide } from "@/src/components/shop/smart-shop-guide";
import { TAB_SPACE, makeStyles, spacing, useTheme } from "@/src/theme";

export default function Tienda() {
  const insets = useSafeAreaInsets(); const router = useRouter(); const s = useStyles(); const { colors } = useTheme(); const { width } = useWindowDimensions();
  const cart = useCart(); const toast = useToast(); const [cat, setCat] = useState("Todo"); const q = useApi<Product[]>("/products");
  const {user}=useAuth();
  const shelf=useApi<ShelfItem[]>(user ? "/shelf" : null);
  const [unverifiedProduct,setUnverifiedProduct]=useState<Product|null>(null);
  const safety=useApi<{conflicts:{severity:string}[];count:number;provisional:boolean}>(user ? "/shelf/conflicts" : null);
  const bottomChrome = insets.bottom + TAB_SPACE; const contentWidth = Math.min(width, 680); const colW = (contentWidth - spacing.xl * 2 - 16) / 2;
  const products = q.data || []; const categories = ["Todo", ...Array.from(new Set(products.map(p => p.category)))];
  const data = products.filter(p => cat === "Todo" || p.category === cat);
  const remaining = (p: Product) => availableToAdd(p, cart.lines.find(l => l.product.id === p.id)?.quantity || 0);
  const add = (p: Product) => {
    if (!remaining(p)) return;
    const mixedWithCart=cart.lines.some(line=>line.product.id!==p.id);
    const mixedWithShelf=(shelf.data||[]).some(item=>item.status==="tengo" && item.product_id!==p.id);
    if (mixedWithCart || mixedWithShelf || (safety.data?.conflicts?.length||0)>0) {
      setUnverifiedProduct(p);
      return;
    }
    cart.add(p);toast(`${p.name} · añadido a tu bolsa`);
  };
  const addUnverified=()=>{
    if(!unverifiedProduct)return;
    const p=unverifiedProduct;
    cart.add(p);setUnverifiedProduct(null);
    toast(`${p.name} · añadido a tu bolsa sin validación de la combinación`);
  };
  return <View style={s.root} testID="shop-screen">
    <View style={[s.header, { paddingTop: insets.top + 8 }]}><View style={s.flex}><Eyebrow>MONTSE JIMÉNEZ</Eyebrow><Body testID="shop-title" style={s.headerTitle}>La colección</Body></View><IconButton testID="open-cart-button" name="shopping-bag" badge={cart.count} onPress={() => router.push("/carrito")} /></View>
    {q.isLoading ? <Loading label="Preparando la colección…" /> : q.isError ? <ErrorState onRetry={() => q.refetch()} label="No pudimos cargar el catálogo." /> : <FlatList
      testID="shop-product-list" data={data} numColumns={2} keyExtractor={p => p.id} showsVerticalScrollIndicator={false}
      style={s.list} columnWrapperStyle={{ gap: 16, paddingHorizontal: spacing.xl, marginBottom: 30 }} contentContainerStyle={{ paddingBottom: bottomChrome + (cart.count ? 64 : 10) }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={async () => { await q.refetch(); }} tintColor={colors.brand} />}
      ListHeaderComponent={<>
        <View style={s.intro}><SmartShopGuide validated={!!user?.skin_validated} hasPossibleConflicts={!!safety.data?.conflicts?.length} goSkin={()=>router.push("/analisis")} goBag={()=>router.push("/neceser")} goScan={()=>router.push("/escaner")} /><Body testID="shop-editorial-eyebrow" style={s.eyebrow}>EL UNIVERSO DE TU CUIDADO</Body><Body testID="shop-editorial-title" style={s.editorialTitle}>{"Cada fórmula,\nun pequeño ritual."}</Body><Body testID="shop-editorial-description" size={13} muted>Descubre la cosmética de Montse, desde una nueva mirada.</Body></View>
        <CampaignDeck products={products} />
        <View style={s.catalogHead}><View style={s.row}><Body testID="shop-catalog-title" size={21} weight="500">Encuentra tu cuidado</Body><Body testID="shop-result-count" size={11} muted>{data.length} productos</Body></View><Body size={12} muted>La colección completa. Recogida en el centro.</Body><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{categories.map(c => <Chip key={c} testID={`shop-category-${c}`} label={c} selected={cat === c} onPress={() => setCat(c)} />)}</ScrollView></View>
      </>}
      ListEmptyComponent={<Body testID="shop-empty" muted style={s.empty}>No hay productos en esta categoría.</Body>}
      renderItem={({ item }) => <CatalogCard product={item} width={colW} canAdd={remaining(item) > 0} onOpen={() => router.push(`/producto/${item.id}`)} onAdd={() => add(item)} />}
      ListFooterComponent={<View style={s.footer}><Eyebrow>EL CRITERIO DE MONTSE</Eyebrow><Body testID="shop-help-note" size={14}>¿No sabes por dónde empezar?</Body><Body size={12} muted>Tu asesora te ayuda a elegir una rutina adecuada para ti.</Body><Button testID="shop-ask-advisor" title="Consultar con Ona" variant="secondary" icon="message-circle" onPress={() => router.push("/asesora")} /></View>}
    />}
    <Modal visible={!!unverifiedProduct} transparent animationType="fade" onRequestClose={()=>setUnverifiedProduct(null)}>
      <View style={guard.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={()=>setUnverifiedProduct(null)} accessibilityLabel="Cerrar aviso" />
        <View style={[guard.sheet,{backgroundColor:colors.surface}]}>
          <Eyebrow>ANTES DE COMBINAR PRODUCTOS</Eyebrow>
          <Body size={21} weight="600">Combinación todavía no verificada</Body>
          <Body size={13}>Has elegido un producto mientras hay otros en tu bolsa o neceser. No podemos garantizar que la combinación sea adecuada sin conocer el INCI, la concentración, la frecuencia de aplicación y tu perfil.</Body>
          {!!safety.data?.conflicts?.length && <Body size={13} weight="700" style={{color:colors.error}}>Tu neceser contiene posibles incompatibilidades que debes revisar.</Body>}
          <Body size={12} muted>Una advertencia no demuestra un peligro concreto; no detectar conflictos tampoco garantiza seguridad. Montse debe revisar las recomendaciones personalizadas.</Body>
          <Button testID="shop-review-mix" title="Revisar mi neceser" icon="shield" onPress={()=>{setUnverifiedProduct(null);router.push("/neceser");}} />
          <Button testID="shop-accept-unverified" title="Añadir sin verificación" variant="secondary" onPress={addUnverified}/>
          <Button title="Cancelar" variant="ghost" onPress={()=>setUnverifiedProduct(null)}/>
        </View>
      </View>
    </Modal>
    {cart.count > 0 && <View style={[s.cartBar, { bottom: bottomChrome - 8 }]}><Button testID="cart-summary-button" title={`Ver bolsa · ${cart.count} · ${eur(cart.total)}`} icon="shopping-bag" onPress={() => router.push("/carrito")} /></View>}
  </View>;
}
const useStyles = makeStyles(c => ({ root: { flex: 1, backgroundColor: c.backgroundPearl }, header: { paddingHorizontal: spacing.xl, paddingBottom: 13, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: c.border }, flex: { flex: 1, gap: 3 }, headerTitle: { fontSize: 25, lineHeight: 30, fontWeight: "400", letterSpacing: -0.5 }, list: { alignSelf: "center", width: "100%", maxWidth: 680 }, intro: { padding: spacing.xl, gap: 9 }, eyebrow: { fontSize: 9, letterSpacing: 1.8, color: c.brand, fontWeight: "600" }, editorialTitle: { fontSize: 29, lineHeight: 34, letterSpacing: -0.6, fontWeight: "300" }, catalogHead: { marginTop: 20, padding: spacing.xl, gap: 9, borderTopWidth: 1, borderTopColor: c.border }, row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }, filters: { gap: 8, paddingTop: 9 }, empty: { padding: spacing.xl }, footer: { margin: spacing.xl, paddingVertical: 24, gap: 12, borderTopWidth: 1, borderTopColor: c.border }, cartBar: { position: "absolute", left: spacing.xl, right: spacing.xl, maxWidth: 640, alignSelf: "center" } }));
const guard=StyleSheet.create({
  backdrop:{flex:1,justifyContent:"flex-end",backgroundColor:"rgba(34,20,22,0.54)"},
  sheet:{padding:22,paddingBottom:36,gap:14,borderTopLeftRadius:24,borderTopRightRadius:24}
});
