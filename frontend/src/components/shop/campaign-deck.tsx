import { useRef, useState } from "react";
import { FlatList, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Product } from "@/src/api";
import { productArt } from "@/src/product-art";
import { ProductPhoto } from "@/src/components/shop/product-photo";
import { Body, IconButton, PressableScale, eur } from "@/src/components/ui";
import Feather from "@/src/components/icon";
import { makeStyles, spacing, useTheme } from "@/src/theme";

export function CampaignDeck({ products }: { products: Product[] }) {
  const { width } = useWindowDimensions(); const s = useStyles(); const { colors: c } = useTheme(); const router = useRouter();
  const size = Math.min(width - spacing.xl * 2 - 16, 360);
  const ref = useRef<FlatList<Product>>(null); const [active, setActive] = useState(0); const stride = size + 12;
  if (!products.length) return null;
  const go = (index: number) => { const next = Math.max(0, Math.min(products.length - 1, index)); setActive(next); ref.current?.scrollToOffset({ offset: next * stride, animated: true }); };
  return <View testID="shop-campaign-deck" style={s.deck}>
    <FlatList ref={ref} data={products} horizontal showsHorizontalScrollIndicator={false} snapToInterval={stride} decelerationRate="fast" disableIntervalMomentum keyExtractor={p => p.id} contentContainerStyle={s.list} getItemLayout={(_, index) => ({ length: stride, offset: stride * index, index })} onMomentumScrollEnd={e => setActive(Math.min(products.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / stride))))} renderItem={({ item: p, index }) => {
      const art = productArt(p);
      return <View style={{ width: size }}>
        <PressableScale testID={`campaign-product-card-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={[s.scene, { height: size * 1.16 }]}>
          <ProductPhoto product={p} campaign testID={`campaign-image-${p.id}`} style={StyleSheet.absoluteFill} />
          <LinearGradient pointerEvents="none" colors={[c.veil, c.photoScrim]} locations={[0.52, 1]} style={StyleSheet.absoluteFill} />
          <View style={s.sceneTop}><View style={s.number}><Body testID={`campaign-number-${p.id}`} size={10} weight="600">{String(index + 1).padStart(2, "0")}</Body></View></View>
          <View style={s.sceneCopy}><Body testID={`campaign-chapter-${p.id}`} size={9} weight="600" style={s.chapter}>{art.chapter}</Body><Body testID={`campaign-title-${p.id}`} style={s.title}>{art.title}</Body><View style={s.discover}><Body size={11} weight="600" style={s.light}>DESCUBRIR</Body><Feather name="arrow-right" size={16} color={c.onSurfaceInverse} /></View></View>
        </PressableScale>
        <View style={s.caption}><View style={s.flex}><Body testID={`campaign-product-name-${p.id}`} size={13} weight="600" numberOfLines={2}>{p.name}</Body><Body size={11} muted>{p.size}</Body></View><Body testID={`campaign-price-${p.id}`} size={14} weight="600">{eur(p.price)}</Body></View>
      </View>;
    }} />
    <View style={s.controls}><Body testID="campaign-position" size={11} weight="600">{String(active + 1).padStart(2, "0")} <Body size={11} muted>/ {String(products.length).padStart(2, "0")}</Body></Body><View style={s.track}><View style={[s.progress, { width: `${(active + 1) / products.length * 100}%` }]} /></View><View style={s.arrows}><IconButton name="chevron-left" testID="campaign-previous" onPress={() => go(active - 1)} /><IconButton name="chevron-right" testID="campaign-next" onPress={() => go(active + 1)} /></View></View>
  </View>;
}
const useStyles = makeStyles(c => ({ deck: { gap: 4 }, list: { paddingHorizontal: spacing.xl, gap: 12, paddingRight: spacing.xl + 16 }, scene: { position: "relative", overflow: "hidden", borderRadius: 4, backgroundColor: c.surfaceTertiary, justifyContent: "space-between" }, sceneTop: { padding: 16, alignItems: "flex-end" }, number: { width: 28, height: 28, backgroundColor: c.backgroundPearl, alignItems: "center", justifyContent: "center" }, light: { color: c.onSurfaceInverse, letterSpacing: 1.2 }, sceneCopy: { padding: 20, gap: 9 }, chapter: { color: c.inverseMuted, letterSpacing: 1.8 }, title: { color: c.onSurfaceInverse, fontSize: 24, lineHeight: 29, letterSpacing: -0.4, fontWeight: "300" }, discover: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 5 }, caption: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 76, paddingVertical: 12 }, flex: { flex: 1, gap: 3 }, controls: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: spacing.xl }, track: { flex: 1, height: 1, backgroundColor: c.border }, progress: { height: 1, backgroundColor: c.brand }, arrows: { flexDirection: "row", gap: 6 } }));