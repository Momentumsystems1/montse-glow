import { useEffect, useState } from "react";
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { Product } from "@/src/api";
import { img } from "@/src/brand";
import { productArt } from "@/src/product-art";
import { Body } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

// Las imágenes de campaña se sirven desde el propio despliegue: sin URLs temporales.
const CAMPAIGN_IMAGES: Record<string, number> = {
 "prod-serum-c.jpg": require("../../../assets/montse-v1/product-gold.jpg"),
 "prod-crema-hialuronica.jpg": require("../../../assets/montse-v1/product-cream.jpg"),
 "prod-despigmentante.jpg": require("../../../assets/montse-v1/product-rose.jpg"),
 "prod-gel-limpiador.jpg": require("../../../assets/montse-v1/product-aqua.jpg"),
 "prod-contorno.jpg": require("../../../assets/montse-v1/product-blue.jpg"),
 "prod-aceite.jpg": require("../../../assets/montse-v1/product-green.jpg"),
};
const FALLBACK = require("../../../assets/montse-v1/crystal-emblem.jpg");

export function ProductPhoto({ product, campaign = false, style, testID }: { product: Product; campaign?: boolean; style?: StyleProp<ViewStyle>; testID: string }) {
  const s = useStyles(); const { colors } = useTheme();
  const key = product.image?.split("?")[0].split("/").pop() || "";
  const curated = CAMPAIGN_IMAGES[key];
  const initial = campaign && curated ? curated : { uri: campaign ? productArt(product).campaign : img(product.image) };
  const [fallback, setFallback] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setFallback(false); setLoaded(false); }, [key, campaign, product.image]);
  const source = fallback ? curated || FALLBACK : initial;
  return <View style={[s.root,style]}>
    <Image testID={testID} accessibilityLabel={product.name} source={source} style={StyleSheet.absoluteFill}
      contentFit={campaign ? "cover" : "contain"} transition={200} cachePolicy="memory-disk"
      onLoad={() => setLoaded(true)} onError={() => { if (!fallback) {setFallback(true);setLoaded(false);} else setLoaded(true); }} />
    {!loaded && <View pointerEvents="none" style={s.center}><ActivityIndicator size="small" color={colors.brand} /></View>}
  </View>;
}
const useStyles = makeStyles(c => ({ root: { overflow:"hidden", backgroundColor:c.surfaceSecondary }, center: { ...StyleSheet.absoluteFill, alignItems:"center",justifyContent:"center" } }));
