import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { Product } from "@/src/api";
import { img } from "@/src/brand";
import { productArt } from "@/src/product-art";
import { Body } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

/** Try first the real campaign/product media. Editorial fallback is explicitly labeled. */
export function ProductPhoto({ product, campaign = false, style, testID }: { product: Product; campaign?: boolean; style?: StyleProp<ViewStyle>; testID: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  const art = productArt(product);
  const primary = campaign ? art.campaign : img(product.image);
  const candidates = useMemo(() => Array.from(new Set([primary, img(product.image), art.illustrative].filter((x): x is string => !!x))), [primary, product.image, art.illustrative]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setIndex(0); setLoaded(false); }, [primary, product.id]);
  const uri = candidates[index];
  const illustration = !!uri && uri === art.illustrative;
  return <View style={[s.root, style]}>
    {!uri ? <View style={s.center}><Body testID={testID+"-unavailable"} size={12} muted>Fotografía del producto pendiente</Body></View> : (
      <Image key={uri} testID={testID} accessibilityLabel={illustration ? "Imagen ilustrativa, no es la fotografía del producto" : product.name}
        source={{ uri }} style={StyleSheet.absoluteFill} contentFit={campaign || illustration ? "cover" : "contain"}
        transition={220} cachePolicy="memory-disk" onLoad={() => setLoaded(true)}
        onError={() => {setLoaded(false);setIndex(x=>Math.min(x+1,candidates.length));}} />
    )}
    {!!uri && !loaded && <View pointerEvents="none" style={s.center}><ActivityIndicator size="small" color={colors.brand} /></View>}
    {illustration && loaded && <View pointerEvents="none" style={s.disclosure}><Body size={9} style={s.disclosureText}>IMAGEN ILUSTRATIVA</Body></View>}
  </View>;
}
const useStyles = makeStyles(c => ({
  root: { overflow: "hidden", backgroundColor: c.surfaceSecondary },
  center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  disclosure: { position: "absolute", bottom: 8, right: 8, backgroundColor: "rgba(36,26,28,0.64)", paddingHorizontal: 7, paddingVertical: 5, borderRadius: 2 },
  disclosureText: { color: "#FFFFFF", letterSpacing: 0.6 }
}));