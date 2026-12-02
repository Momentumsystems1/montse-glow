import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { Product } from "@/src/api";
import { makeStyles } from "@/src/theme";

// Imágenes locales de la colección de demostración: no dependen de la API de medios.
// Los seis productos del catálogo se repiten en tres colecciones de muestra.
// Estas imágenes son composiciones conceptuales y pueden sustituirse por fotografías finales.
const PRODUCT_IMAGES: Record<string, number> = {
  "prod-serum-c.jpg": require("../../../assets/montse-v1/product-gold.jpg"),
  "prod-crema-hialuronica.jpg": require("../../../assets/montse-v1/product-cream.jpg"),
  "prod-despigmentante.jpg": require("../../../assets/montse-v1/product-rose.jpg"),
  "prod-gel-limpiador.jpg": require("../../../assets/montse-v1/product-aqua.jpg"),
  "prod-contorno.jpg": require("../../../assets/montse-v1/product-blue.jpg"),
  "prod-aceite.jpg": require("../../../assets/montse-v1/product-green.jpg"),
};
const FALLBACK = require("../../../assets/montse-v1/product-cream.jpg");

export function ProductPhoto({ product, campaign = false, style, testID }: {
  product: Product;
  campaign?: boolean;
  style?: StyleProp<ViewStyle>;
  testID: string;
}) {
  const s = useStyles();
  const key = product.image?.split("?")[0]?.split("/").pop()?.toLowerCase() || "";
  const source = PRODUCT_IMAGES[key] || FALLBACK;

  return <View style={[s.root, style]}>
    <Image testID={testID} accessibilityLabel={product.name}
      source={source} style={StyleSheet.absoluteFill}
      contentFit="cover" contentPosition="center"
      transition={180} cachePolicy="memory-disk" />
  </View>;
}

const useStyles = makeStyles(c => ({
  root: { overflow: "hidden", backgroundColor: c.surfaceSecondary },
}));
