import { useState } from "react";
import { Modal, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product } from "@/src/api";
import { productArt } from "@/src/product-art";
import { Body, IconButton, PressableScale } from "@/src/components/ui";
import { ProductPhoto } from "@/src/components/shop/product-photo";
import { makeStyles, spacing, useTheme } from "@/src/theme";

export function ProductGallery({ product }: { product: Product }) {
  const s = useStyles(); const { colors: c } = useTheme(); const { width, height } = useWindowDimensions(); const insets = useSafeAreaInsets();
  const art = productArt(product); const [campaign, setCampaign] = useState(art.hasCampaign); const [expanded, setExpanded] = useState(false);
  return <View testID="product-gallery">
    <View style={s.stage}>
      <ProductPhoto product={product} campaign={campaign} testID="product-hero-image" style={{ width: "100%", height: Math.min(width * 1.12, 470) }} />
      <View style={s.expand}><IconButton testID="product-image-expand" name="maximize" onPress={() => setExpanded(true)} /></View>
      <View style={[s.accent, { backgroundColor: c[art.accent] }]} />
    </View>
    <View style={s.controls}><View style={s.tabs}>{art.hasCampaign && <PressableScale testID="product-gallery-campaign" selected={campaign} onPress={() => setCampaign(true)} style={[s.tab, campaign && s.selected]}><Body size={12} weight={campaign ? "700" : "400"}>Campaña</Body></PressableScale>}<PressableScale testID="product-gallery-original" selected={!campaign} onPress={() => setCampaign(false)} style={[s.tab, !campaign && s.selected]}><Body size={12} weight={!campaign ? "700" : "400"}>Producto</Body></PressableScale></View><Body testID="product-gallery-position" size={11} muted>{art.hasCampaign ? campaign ? "01 / 02" : "02 / 02" : "01 / 01"}</Body></View>
    <Body testID="product-image-caption" size={10} muted style={s.caption}>{campaign ? "Imagen de campaña · composición creativa" : "Imagen del catálogo · consulta el formato indicado"}</Body>
    <Modal visible={expanded} animationType="fade" onRequestClose={() => setExpanded(false)}><View style={[s.modal, { paddingTop: insets.top, paddingBottom: insets.bottom }]}><View style={s.modalHead}><Body size={14} weight="600" numberOfLines={2} style={s.flex}>{product.name}</Body><IconButton testID="product-image-close" name="x" onPress={() => setExpanded(false)} /></View><ProductPhoto product={product} campaign={campaign} testID="product-expanded-image" style={{ width: "100%", height: Math.min(height - insets.top - insets.bottom - 100, width * 1.49) }} /></View></Modal>
  </View>;
}
const useStyles = makeStyles(c => ({ stage: { position: "relative", overflow: "hidden", backgroundColor: c.surfaceTertiary }, expand: { position: "absolute", bottom: 16, right: 18 }, accent: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2 }, controls: { paddingHorizontal: spacing.xl, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, tabs: { flexDirection: "row", gap: 22 }, tab: { minHeight: 44, justifyContent: "center", borderBottomWidth: 1, borderBottomColor: c.veil }, selected: { borderBottomColor: c.brand }, caption: { paddingHorizontal: spacing.xl, paddingTop: 6 }, modal: { flex: 1, justifyContent: "center", backgroundColor: c.backgroundPearl }, modalHead: { padding: spacing.xl, flexDirection: "row", alignItems: "center", gap: 16 }, flex: { flex: 1 } }));