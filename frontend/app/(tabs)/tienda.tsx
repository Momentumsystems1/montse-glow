import { useState } from "react";
import { FlatList, ImageBackground, RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { Body, Button, Chip, Display, ErrorState, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { img } from "@/src/brand";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { usesNativeTabs } from "@/src/navigation";

const CATS = ["Todo", "Facial", "Corporal"];
const DEMO = process.env.EXPO_PUBLIC_UI_PREVIEW === "true";
const ART = [require("../../assets/montse-v1/product-gold.jpg"),require("../../assets/montse-v1/product-cream.jpg"),require("../../assets/montse-v1/product-rose.jpg"),require("../../assets/montse-v1/product-aqua.jpg"),require("../../assets/montse-v1/product-blue.jpg"),require("../../assets/montse-v1/product-green.jpg")];
const imageFor = (p:Product) => DEMO && p.id.startsWith("concept-") ? ART[(Number(p.id.split("-")[1]) - 1) % ART.length] : {uri:img(p.image)};

export default function Tienda() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const cart = useCart();
  const toast = useToast();
  const [cat, setCat] = useState("Todo");
  const q = useApi<Product[]>("/products");
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const colW = (Math.min(width, 600) - spacing.xl * 2 - spacing.md) / 2;
  const data = (q.data || []).filter((p) => cat === "Todo" || p.category === cat);

  return (
    <View style={styles.root}>
      <ImageBackground pointerEvents="none" source={require("../../assets/montse-v1/background-champagne.jpg")} style={{position:"absolute",top:0,bottom:0,left:0,right:0}} imageStyle={{opacity:.21}}/>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.rowBetween}>
          <View>
            <Eyebrow>MONTSE JIMÉNEZ · COSMÉTICA DE AUTOR</Eyebrow>
            <Display size={39}>El arte de cuidarte</Display>
          </View>
          <IconButton testID="open-cart-button" name="shopping-bag" badge={cart.count} onPress={() => router.push("/carrito")} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chipContent}>
          {CATS.map((c) => (
            <Chip key={c} testID={`shop-category-${c}`} label={c} selected={cat === c} onPress={() => setCat(c)} />
          ))}
        </ScrollView>
      </View>
      {q.isLoading ? (
        <Loading label="Cargando la colección..." />
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} label="No pudimos cargar el catálogo." />
      ) : (
        <FlatList
          data={data}
          numColumns={2}
          keyExtractor={(p) => p.id}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: bottomChrome + (cart.count ? 96 : spacing.xl) }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}
          ListHeaderComponent={
            <View style={styles.banner}>
              <Image source={require("../../assets/montse-v1/product-blue.jpg")} style={styles.bannerImage} contentFit="cover" />
              <LinearGradient colors={["rgba(6,23,37,0.12)","rgba(7,25,41,0.91)"]} style={styles.bannerFill}>
                <Eyebrow>UNIVERSO MONTSE · VISUALIZACIÓN EDITORIAL</Eyebrow>
                <Display size={29} italic style={{color:"#FFF8EB"}}>Belleza con intención.</Display>
                <Body size={13} style={{color:"#E5F1F4",lineHeight:20}}>Un ritual propio, inspirado por el cuidado profesional.</Body>
              </LinearGradient>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingTop:14}}>
                {[require("../../assets/montse-v1/product-gold.jpg"),require("../../assets/montse-v1/product-rose.jpg"),require("../../assets/montse-v1/product-aqua.jpg"),require("../../assets/montse-v1/product-cream.jpg")].map((src,i)=>(
                  <Image key={i} source={src} style={{width:95,height:124,borderRadius:11}} contentFit="cover" accessibilityLabel="Imagen editorial de cosmética Montse Jiménez"/>
                ))}
              </ScrollView>
            </View>
          }
          ListEmptyComponent={<Body muted>No hay productos en esta categoría.</Body>}
          renderItem={({ item: p }) => (
            <PressableScale testID={`product-card-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={[styles.card, { width: colW }]}>
              <Image source={imageFor(p)} style={[styles.img, { height: colW * 1.25 }]} contentFit="cover" transition={300} />
              <View style={{ padding: spacing.md, gap: 2 }}>
                <Body size={11} muted>{p.size}</Body>
                <Body size={14} weight="600" numberOfLines={2}>{p.name}</Body>
                <View style={styles.rowBetween}>
                  <Body size={14}>{p.id.startsWith("concept-") ? "Precio a confirmar" : eur(p.price)}</Body>
                  <PressableScale
                    testID={`add-to-cart-${p.id}`}
                    onPress={() => {
                      cart.add(p);
                      toast(`${p.name} añadido`);
                    }}
                    style={styles.add}
                  >
                    <Body size={18} style={{ color: colors.onSurfaceInverse }}>+</Body>
                  </PressableScale>
                </View>
              </View>
            </PressableScale>
          )}
        />
      )}
      {cart.count > 0 && (
        <View style={[styles.cartBar, { bottom: bottomChrome + spacing.lg }]}>
          <Button testID="cart-summary-button" title={`Ver bolsa · ${cart.count} · ${eur(cart.total)}`} variant="dark" icon="shopping-bag" onPress={() => router.push("/carrito")} />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { paddingHorizontal: spacing.xl, backgroundColor: "rgba(255,251,246,.88)", paddingTop:30 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chipRow: { height: 56, flexGrow: 0, flexShrink: 0, marginHorizontal: -spacing.xl },
  chipContent: { gap: spacing.sm, paddingHorizontal: spacing.xl, alignItems: "center" },
  banner: { borderRadius: radius.lg, overflow: "hidden", marginBottom: spacing.sm, minHeight: 195 },
  bannerFill: { minHeight: 195, justifyContent: "flex-end", padding: spacing.xl, gap: 7 },
  bannerImage: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, width: "100%", height: "100%" },
  bannerImg: { width: 110 },
  card: { backgroundColor: "#FFFFFF", borderRadius: radius.lg, overflow: "hidden", borderWidth: 1, borderColor: "#EEE5DB" },
  img: { width: "100%", backgroundColor: c.surfaceTertiary },
  add: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#A57948", alignItems: "center", justifyContent: "center" },
  cartBar: { position: "absolute", left: spacing.xl, right: spacing.xl },
}));
