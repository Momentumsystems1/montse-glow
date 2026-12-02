import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Redirect, Tabs, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import * as Haptics from "expo-haptics";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { OnaMascot } from "@/src/components/ona";
import { OnaSheet } from "@/src/components/ona-helper";
import { Aurora, Glass, scrollY } from "@/src/components/fx";
import { Body } from "@/src/components/ui";
import { makeStyles, useTheme } from "@/src/theme";

const ITEMS: Record<string, { label: string; icon: any; testID: string }> = {
  index: { label: "Inicio", icon: "home", testID: "tab-inicio" },
  citas: { label: "Citas", icon: "calendar", testID: "tab-citas" },
  "mi-piel": { label: "Mi piel", icon: "droplet", testID: "tab-mi-piel" },
  tienda: { label: "Tienda", icon: "shopping-bag", testID: "tab-tienda" },
};
const SPRING = { damping: 16, stiffness: 220 };

function TabItem({ it, focused, onPress }: { it: { label: string; icon: any; testID: string }; focused: boolean; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const f = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    f.set(withSpring(focused ? 1 : 0, SPRING));
  }, [f, focused]);
  const icon = useAnimatedStyle(() => ({ transform: [{ translateY: -f.value * 2 }, { scale: 1 + f.value * 0.14 }] }));
  return (
    <Pressable testID={it.testID} accessibilityRole="tab" accessibilityState={{ selected: focused }} onPress={onPress} style={styles.item}>
      <Animated.View style={icon}><Feather name={it.icon} size={20} color={focused ? colors.brand : colors.muted} /></Animated.View>
      <Body size={10} weight={focused ? "700" : "500"} style={{ color: focused ? colors.brand : colors.muted, lineHeight: 13 }}>{it.label}</Body>
    </Pressable>
  );
}

// Barra inferior flotante de cristal: Inicio · Citas · Ona · Mi piel · Tienda
function BrandTabBar({ state }: any) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [w, setW] = useState(0);
  const slot = w / 5;
  const x = useSharedValue(0);
  const halo = useSharedValue(0);
  const pos = state.index < 2 ? state.index : state.index + 1; // el hueco central es de Ona

  useEffect(() => {
    x.set(withSpring(pos * slot, SPRING));
  }, [x, pos, slot]);
  useEffect(() => {
    halo.set(withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false));
  }, [halo]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const ring = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - halo.value), transform: [{ scale: 1 + halo.value * 0.55 }] }));

  const item = (route: any, index: number) => {
    const it = ITEMS[route.name];
    if (!it) return null;
    const focused = state.index === index;
    return (
      <TabItem
        key={route.key}
        it={it}
        focused={focused}
        onPress={() => {
          if (focused) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          scrollY.value = 0;
          router.navigate(route.name === "index" ? "/(tabs)" : (`/(tabs)/${route.name}` as any));
        }}
      />
    );
  };

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none" testID="tab-bar">
      <Glass style={styles.bar} intensity={70}>
        <View style={styles.row} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          {w ? <Animated.View style={[styles.pill, { width: slot - 8 }, pill]} /> : null}
          {state.routes.slice(0, 2).map((r: any, i: number) => item(r, i))}
          <View style={styles.item} />
          {state.routes.slice(2).map((r: any, i: number) => item(r, i + 2))}
        </View>
      </Glass>
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View style={[styles.halo, ring]} pointerEvents="none" />
        <View style={styles.plate}>
          <OnaMascot size={48} onPress={() => setOpen(true)} testID="tab-ona" />
        </View>
        <Body size={10} weight="600" style={{ color: colors.brand, lineHeight: 13 }}>Ona</Body>
      </View>
      <OnaSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const styles = useStyles();
  if (!loading && !user) return <Redirect href="/welcome" />;
  return (
    <View style={styles.root}>
      <Aurora />
      <Tabs screenOptions={{ headerShown: false, sceneStyle: styles.scene, animation: "fade" }} tabBar={(props) => <BrandTabBar {...props} />}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="citas" />
        <Tabs.Screen name="mi-piel" />
        <Tabs.Screen name="tienda" />
      </Tabs>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  scene: { backgroundColor: c.veil },
  wrap: { position: "absolute", left: 16, right: 16, height: 64, justifyContent: "flex-end" },
  bar: { height: 64, borderRadius: 16, backgroundColor: c.glassFillStrong },
  row: { flex: 1, flexDirection: "row", alignItems: "center" },
  item: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, height: 64 },
  pill: { position: "absolute", left: 4, top: 8, height: 48, borderRadius: 12, backgroundColor: c.brandSecondary, borderWidth: 1, borderTopColor: c.edgeLight, borderLeftColor: c.edgeLight, borderRightColor: c.edgeMid, borderBottomColor: c.edgeGold, boxShadow: `inset 0 1px 0 ${c.innerLight}` },
  center: { position: "absolute", left: 0, right: 0, bottom: 4, alignItems: "center", gap: 0 },
  halo: { position: "absolute", top: -24, width: 56, height: 56, borderRadius: 28, backgroundColor: c.brandPrimary },
  plate: { width: 56, height: 56, borderRadius: 28, marginTop: -24, backgroundColor: c.glassFillStrong, borderWidth: 1, borderTopColor: c.edgeLight, borderLeftColor: c.edgeLight, borderRightColor: c.edgeMid, borderBottomColor: c.edgeGold, alignItems: "center", justifyContent: "center", boxShadow: `inset 0 1px 0 ${c.innerLight}, 0 8px 16px ${c.glow}` },
}));
