import { useEffect, useState } from "react";
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { Product } from "@/src/api";
import { STOCK } from "@/src/brand";
import { productArt } from "@/src/product-art";
import { Body } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

/** The source labels prevent the demonstration catalog being mistaken for verified physical SKUs. */
export function ProductPhoto({ product, campaign = false, style, testID }: { product: Product; campaign?: boolean; style?: StyleProp<ViewStyle>; testID: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  const art = productArt(product);
  const [failedPrimary, setFailedPrimary] = useState(false);
  const [failedFallback, setFailedFallback] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const primary = art.photo;
  const uri = failedPrimary ? STOCK.skin : primary;

  useEffect(() => { setFailedPrimary(false); setFailedFallback(false); setLoaded(false); }, [primary]);
  return <View style={[s.root, style]}>
    {!failedFallback && !!uri ? (
      <Image
        testID={testID}
        accessibilityLabel={`${product.name}. ${art.photoLabel}`}
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit={campaign ? "cover" : "contain"}
        transition={220}
        cachePolicy="memory-disk"
        onLoad={() => setLoaded(true)}
        onError={() => { setLoaded(false); if (failedPrimary) setFailedFallback(true); else setFailedPrimary(true); }}
      />
    ) : <View style={s.center}><Body size={12} muted>Fotografía pendiente</Body></View>}
    {!loaded && !failedFallback && !!uri && <View pointerEvents="none" style={s.center}><ActivityIndicator size="small" color={colors.brand} /></View>}
    <View pointerEvents="none" style={s.source}>
      <Body size={10} style={s.sourceText}>{failedPrimary ? "Imagen editorial ilustrativa" : art.photoLabel}</Body>
    </View>
  </View>;
}
const useStyles = makeStyles(c => ({
  root: { overflow: "hidden", backgroundColor: c.surfaceSecondary },
  center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  source: { position: "absolute", bottom: 0, right: 0, left: 0, paddingVertical: 5, paddingHorizontal: 8, backgroundColor: "rgba(255,255,255,0.92)" },
  sourceText: { color: c.muted, textAlign: "center" },
}));
