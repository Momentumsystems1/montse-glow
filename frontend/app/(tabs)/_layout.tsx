import { useState } from "react";
import { Pressable, View } from "react-native";
import { Redirect, Tabs, useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { OnaMascot } from "@/src/components/ona";
import { OnaSheet } from "@/src/components/ona-helper";
import { Body } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

const ITEMS: Record<string, { label: string; icon: any; testID: string }> = {
  index: { label: "Inicio", icon: "home", testID: "tab-inicio" },
  citas: { label: "Citas", icon: "calendar", testID: "tab-citas" },
  "mi-piel": { label: "Mi piel", icon: "droplet", testID: "tab-mi-piel" },
  tienda: { label: "Tienda", icon: "shopping-bag", testID: "tab-tienda" },
};

// Barra inferior: Inicio · Citas · Ona · Mi piel · Tienda
function BrandTabBar({ state }: any) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const item = (route: any, index: number) => {
    const it = ITEMS[route.name];
    if (!it) return null;
    const focused = state.index === index;
    return (
      <Pressable
        key={route.key}
        testID={it.testID}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        onPress={() => !focused && router.navigate(route.name === "index" ? "/(tabs)" : (`/(tabs)/${route.name}` as any))}
        style={styles.item}
      >
        <Feather name={it.icon} size={21} color={focused ? colors.onSurface : colors.muted} />
        <Body size={10} weight={focused ? "600" : "500"} style={{ color: focused ? colors.onSurface : colors.muted, lineHeight: 13 }}>{it.label}</Body>
        <View style={[styles.dot, focused && { backgroundColor: colors.brandPrimary }]} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]} testID="tab-bar">
      {state.routes.slice(0, 2).map((r: any, i: number) => item(r, i))}
      <View style={styles.center}>
        <View style={styles.plate}>
          <OnaMascot size={50} onPress={() => setOpen(true)} testID="tab-ona" />
        </View>
        <Body size={10} weight="600" style={{ color: colors.brand, lineHeight: 13 }}>Ona</Body>
      </View>
      {state.routes.slice(2).map((r: any, i: number) => item(r, i + 2))}
      <OnaSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

export default function TabsLayout() {
  const { user, loading } = useAuth();
  if (!loading && !user && process.env.EXPO_PUBLIC_UI_PREVIEW !== "true") return <Redirect href="/welcome" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <BrandTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="citas" />
      <Tabs.Screen name="mi-piel" />
      <Tabs.Screen name="tienda" />
    </Tabs>
  );
}

const useStyles = makeStyles((c) => ({
  bar: { flexDirection: "row", alignItems: "flex-end", backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.divider, paddingTop: 8, paddingHorizontal: 6 },
  item: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 3, minHeight: 46 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: c.surface },
  center: { width: 72, alignItems: "center", gap: 1, paddingBottom: 7 },
  plate: { width: 62, height: 62, borderRadius: 31, marginTop: -30, backgroundColor: c.surface, borderWidth: 1, borderColor: c.divider, alignItems: "center", justifyContent: "center" },
}));
