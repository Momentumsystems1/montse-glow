import { useEffect, useState } from "react";
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { Product } from "@/src/api";
import { img } from "@/src/brand";
import { productArt } from "@/src/product-art";
import { Body } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

export function ProductPhoto({ product, campaign = false, style, testID }: { product: Product; campaign?: boolean; style?: StyleProp<ViewStyle>; testID: string }) {
  const s = useStyles(); const { colors } = useTheme();
  const uri = campaign ? productArt(product).campaign : img(product.image);
  const [fallback, setFallback] = useState(false); const [failed, setFailed] = useState(false); const [loaded, setLoaded] = useState(false);
  useEffect(() => { setFallback(false); setFailed(false); setLoaded(false); }, [uri]);
  return <View style={[s.root, style]}>
    {failed || !uri ? <View style={s.center}><Body testID={`${testID}-unavailable`} size={12} muted>Imagen no disponible</Body></View> : <Image testID={testID} accessibilityLabel={product.name} source={{ uri: fallback ? img(product.image) : uri }} style={StyleSheet.absoluteFill} contentFit={campaign && !fallback ? "cover" : "contain"} transition={220} cachePolicy="memory-disk" onLoad={() => setLoaded(true)} onError={() => { if (campaign && !fallback) setFallback(true); else setFailed(true); }} />}
    {!loaded && !failed && !!uri && <View pointerEvents="none" style={s.center}><ActivityIndicator size="small" color={colors.brand} /></View>}
  </View>;
}
const useStyles = makeStyles(c => ({ root: { overflow: "hidden", backgroundColor: c.surfaceSecondary }, center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" } }));