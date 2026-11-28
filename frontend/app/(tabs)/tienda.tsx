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
import { img, media } from "@/src/brand";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { usesNativeTabs } from "@/src/navigation";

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
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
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
          contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: bottomChrome + (cart.count ? 96 : spacing.xl) }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />}
          ListHeaderComponent={
            <View style={styles.banner}>
              <Image source={{ uri: media("onb-productos") }} style={styles.bannerImg} contentFit="cover" />
              <View style={{ flex: 1, gap: 4, padding: spacing.lg }}>
                <Display size={20} italic>Tu piel. También en casa.</Display>
                <Body size={13} muted>Formulada con 35 años de experiencia en cabina. Recoge en el centro o paga con tarjeta.</Body>
              </View>
            </View>
          }
          ListEmptyComponent={<Body muted>No hay productos en esta categoría.</Body>}
          renderItem={({ item: p }) => (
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
  header: { paddingHorizontal: spacing.xl, backgroundColor: c.surface },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chipRow: { height: 56, flexGrow: 0, flexShrink: 0, marginHorizontal: -spacing.xl },
  chipContent: { gap: spacing.sm, paddingHorizontal: spacing.xl, alignItems: "center" },
  banner: { flexDirection: "row", backgroundColor: c.surfaceTertiary, borderRadius: radius.lg, overflow: "hidden", marginBottom: spacing.sm },
  bannerImg: { width: 110 },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, overflow: "hidden" },
  img: { width: "100%", backgroundColor: c.surfaceTertiary },
  add: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.surfaceInverse, alignItems: "center", justifyContent: "center" },
  cartBar: { position: "absolute", left: spacing.xl, right: spacing.xl },
}));
