// Design tokens for this app (from /app/design_guidelines.json). Light theme only.
// A plain key is a background; its `on` partner is the text/icon color on top of it.

import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

// Montse palette: luminous ivory-white, champagne gold, copper and deep burgundy.
const light = {
  surface: "#FFFFFF",
  onSurface: "#302224",
  surfaceSecondary: "#FFFCFA",
  onSurfaceSecondary: "#3B292B",
  surfaceTertiary: "#F9F1EB",
  onSurfaceTertiary: "#503A3D",
  surfaceInverse: "#302224",
  onSurfaceInverse: "#FFFFFF",
  muted: "#816E6C",

  brand: "#B87736",
  onBrand: "#302224",
  brandPrimary: "#E3AC64",
  onBrandPrimary: "#302224",
  brandSecondary: "#F6CB87",
  onBrandSecondary: "#302224",
  brandTertiary: "#FFF3E6",
  onBrandTertiary: "#805022",

  success: "#4A7C59",
  onSuccess: "#FFFFFF",
  warning: "#E09F3E",
  onWarning: "#302224",
  error: "#9A4150",
  onError: "#FFFFFF",
  info: "#4A6C7C",
  onInfo: "#FFFFFF",

  border: "#EADCD1",
  borderStrong: "#E3AC64",
  divider: "#F2E8E1",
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

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 };
export const radius = { sm: 6, md: 12, lg: 16, pill: 999 };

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
