import { Platform } from "react-native";
import { Redirect, Tabs } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import Feather from "@react-native-vector-icons/feather";
import { usesNativeTabs } from "@/src/navigation";
import { useAuth } from "@/src/auth";
import { fonts, useTheme } from "@/src/theme";

type IconProps = { color: string; size: number };
const HomeIcon = ({ color, size }: IconProps) => <Feather name="home" size={size - 2} color={color} />;
const CalIcon = ({ color, size }: IconProps) => <Feather name="calendar" size={size - 2} color={color} />;
const SkinIcon = ({ color, size }: IconProps) => <Feather name="droplet" size={size - 2} color={color} />;
const ShopIcon = ({ color, size }: IconProps) => <Feather name="shopping-bag" size={size - 2} color={color} />;

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();
  if (!loading && !user) return <Redirect href="/welcome" />;

  if (usesNativeTabs) {
    return (
      <NativeTabs tintColor={colors.onSurface}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Icon sf="house" />
          <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="citas">
          <NativeTabs.Trigger.Icon sf="calendar" />
          <NativeTabs.Trigger.Label>Citas</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="mi-piel">
          <NativeTabs.Trigger.Icon sf="drop" />
          <NativeTabs.Trigger.Label>Mi piel</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="tienda">
          <NativeTabs.Trigger.Icon sf="bag" />
          <NativeTabs.Trigger.Label>Tienda</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.onSurface,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.divider, ...(Platform.OS === "web" ? { height: 64 } : {}) },
        tabBarItemStyle: { alignSelf: "center" },
        tabBarLabelStyle: { fontFamily: fonts.text, fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio", tabBarIcon: HomeIcon, tabBarButtonTestID: "tab-inicio" } as any} />
      <Tabs.Screen name="citas" options={{ title: "Citas", tabBarIcon: CalIcon, tabBarButtonTestID: "tab-citas" } as any} />
      <Tabs.Screen name="mi-piel" options={{ title: "Mi piel", tabBarIcon: SkinIcon, tabBarButtonTestID: "tab-mi-piel" } as any} />
      <Tabs.Screen name="tienda" options={{ title: "Tienda", tabBarIcon: ShopIcon, tabBarButtonTestID: "tab-tienda" } as any} />
    </Tabs>
  );
}
