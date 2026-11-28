// Design tokens for this app (from /app/design_guidelines.json). Light theme only.
// A plain key is a background; its `on` partner is the text/icon color on top of it.

import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

const light = {
  surface: "#FFFFFF",
  onSurface: "#1A1A1A",
  surfaceSecondary: "#F8F6F2",
  onSurfaceSecondary: "#2C2C2C",
  surfaceTertiary: "#EFEBE3",
  onSurfaceTertiary: "#3D3D3D",
  surfaceInverse: "#1A1A1A",
  onSurfaceInverse: "#FFFFFF",
  muted: "#7A7873",

  brand: "#A98A32",
  onBrand: "#1A1A1A",
  brandPrimary: "#C9A84C",
  onBrandPrimary: "#1A1A1A",
  brandSecondary: "#E6C96C",
  onBrandSecondary: "#1A1A1A",
  brandTertiary: "#F7F0D4",
  onBrandTertiary: "#6B560C",

  success: "#4A7C59",
  onSuccess: "#FFFFFF",
  warning: "#E09F3E",
  onWarning: "#1A1A1A",
  error: "#9E3E3E",
  onError: "#FFFFFF",
  info: "#4A6C7C",
  onInfo: "#FFFFFF",

  border: "#E8E4DB",
  borderStrong: "#C9A84C",
  divider: "#F0EDE5",
  scrim: "rgba(26,26,26,0.5)",
  veil: "rgba(255,255,255,0)",
};

export type ThemeColors = typeof light;

export const fonts = {
  display: "Cormorant",
  displayItalic: "CormorantItalic",
  displaySemi: "CormorantSemi",
  text: "DMSans",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };

export const defaultScheme = "light" satisfies ColorScheme;

export const themes: { light: ThemeColors; dark?: ThemeColors } = { light };

export const colors = light;

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}

setColorScheme?.(themes.dark ? null : defaultScheme);

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  const system = useColorScheme();
  const scheme: ColorScheme = (system === "light" || system === "dark") && themes[system] ? system : defaultScheme;
  return { scheme, colors: themes[scheme] ?? themes.light };
}

export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}
