import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product } from "@/src/api";
import { useApi } from "@/src/use-api";
import { useCart } from "@/src/cart";
import { Body, Button, Chip, Display, ErrorState, Eyebrow, IconButton, Loading, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { img } from "@/src/brand";
import { OFFICIAL_COSMETIC_PHOTOS } from "@/src/official-cosmetic-photos";
import { Rise } from "@/src/components/fx";
import { TAB_SPACE, glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const CATS = ["Todo", "Facial", "Corporal"];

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
  const bottomChrome = insets.bottom + TAB_SPACE;
  const colW = (Math.min(width, 600) - spacing.xl * 2 - spacing.md) / 2;
  const data = (q.data || []).filter((p) => cat === "Todo" || p.category === cat);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.rowBetween}>
          <View>
            <Eyebrow>Cosmética de autor</Eyebrow>
            <Display size={36}>Tienda</Display>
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
          contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: bottomChrome + (cart.count ? 64 : 0) }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}
          ListHeaderComponent={
            <View style={styles.banner}>
              <Image source={{ uri: OFFICIAL_COSMETIC_PHOTOS.manchas }} style={styles.bannerImg} contentFit="cover" />
              <Image source={{ uri: OFFICIAL_COSMETIC_PHOTOS.hidratacion }} style={styles.bannerImgSmall} contentFit="cover" />
              <View style={{ flex: 1, gap: 4, padding: spacing.lg }}>
                <Display size={20} italic>Tu piel. También en casa.</Display>
                <Body size={13} muted>Fotografías reales de cosmética del centro. Descubre el cuidado también en casa.</Body>
              </View>
            </View>
          }
          ListEmptyComponent={<Body muted>No hay productos en esta categoría.</Body>}
          renderItem={({ item: p, index }) => (
            <Rise index={index}>
            <PressableScale testID={`product-card-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={[styles.card, { width: colW }]}>
              <Image source={{ uri: img(p.image) }} style={[styles.img, { height: colW * 1.25 }]} contentFit="cover" transition={300} />
              <View style={{ padding: spacing.md, gap: 2 }}>
                <Body size={11} muted>{p.size}</Body>
                <Body size={14} weight="600" numberOfLines={2}>{p.name}</Body>
                <View style={styles.rowBetween}>
                  <Body size={14}>{eur(p.price)}</Body>
                  <PressableScale
                    testID={`add-to-cart-${p.id}`}
                    onPress={() => {
                      cart.add(p);
                      toast(`${p.name} añadido`);
                    }}
                    style={styles.add}
                  >
                    <Body size={18} style={{ color: colors.onBrandPrimary }}>+</Body>
                  </PressableScale>
                </View>
              </View>
            </PressableScale>
            </Rise>
          )}
        />
      )}
      {cart.count > 0 && (
        <View style={[styles.cartBar, { bottom: bottomChrome - spacing.md }]}>
          <Button testID="cart-summary-button" title={`Ver bolsa · ${cart.count} · ${eur(cart.total)}`} variant="dark" icon="shopping-bag" onPress={() => router.push("/carrito")} />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1 },
  header: { paddingHorizontal: spacing.xl },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chipRow: { height: 56, flexGrow: 0, flexShrink: 0, marginHorizontal: -spacing.xl },
  chipContent: { gap: spacing.sm, paddingHorizontal: spacing.xl, alignItems: "center" },
  banner: { flexDirection: "row", ...glassCard(c), borderRadius: radius.lg, overflow: "hidden", marginBottom: spacing.sm },
  bannerImg: { width: 94 },
  bannerImgSmall: { width: 72 },
  card: { ...glassCard(c), borderRadius: radius.lg, overflow: "hidden" },
  img: { width: "100%", backgroundColor: c.surfaceTertiary },
  add: { width: 34, height: 34, borderRadius: 17, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  cartBar: { position: "absolute", left: spacing.xl, right: spacing.xl },
}));
