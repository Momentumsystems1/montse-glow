import { View } from "react-native";
import { Product } from "@/src/api";
import { Body, Button, PressableScale, eur } from "@/src/components/ui";
import { ProductPhoto } from "@/src/components/shop/product-photo";
import { makeStyles } from "@/src/theme";

export function CatalogCard({ product: p, width, canAdd, onOpen, onAdd }: { product: Product; width: number; canAdd: boolean; onOpen: () => void; onAdd: () => void }) {
  const s = useStyles();
  return <View style={[s.card, { width }]} testID={`catalog-item-${p.id}`}>
    <PressableScale testID={`product-card-${p.id}`} label={`Ver ${p.name}`} onPress={onOpen}>
      <ProductPhoto product={p} testID={`catalog-image-${p.id}`} style={{ width, height: width * 1.23 }} />
      <View style={s.info}><Body testID={`catalog-size-${p.id}`} size={10} muted>{p.category.toUpperCase()} · {p.size}</Body><Body testID={`catalog-name-${p.id}`} size={14} weight="600" numberOfLines={3} style={s.name}>{p.name}</Body><Body testID={`catalog-tagline-${p.id}`} size={12} muted numberOfLines={2} style={s.tagline}>{p.tagline}</Body><Body testID={`catalog-price-${p.id}`} weight="600" size={17}>{eur(p.price)}</Body></View>
    </PressableScale>
    <Button testID={`add-to-cart-${p.id}`} title={p.stock <= 0 ? "Agotado" : !canAdd ? "Máximo en bolsa" : "Añadir a la bolsa"} variant="secondary" onPress={onAdd} disabled={!canAdd} style={s.buy} />
  </View>;
}
const useStyles = makeStyles(c => ({ card: { backgroundColor: c.backgroundPearl, gap: 10 }, info: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 13, gap: 7 }, name: { minHeight: 60, lineHeight: 19 }, tagline: { minHeight: 34, lineHeight: 16 }, buy: { borderColor: c.onSurface, borderRadius: 2, paddingHorizontal: 5, boxShadow: "none", backgroundColor: c.backgroundPearl } }));