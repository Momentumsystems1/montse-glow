// Design tokens for this app (from /app/design_guidelines.json, «Cristal luminoso»). Light theme only.
// A plain key is a background; its `on` partner is the text/icon color on top of it.

import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

// Paleta tomada del anuncio de la marca (oro luminoso, granate, rosa seda y crema) sobre fondo claro.
const light = {
  surface: "#FFF9F2",
  onSurface: "#3B1620",
  surfaceSecondary: "rgba(255,255,255,0.72)",
  onSurfaceSecondary: "#3B1620",
  surfaceTertiary: "#F8E9DF",
  onSurfaceTertiary: "#6E4650",
  surfaceInverse: "#8E1B3A",
  onSurfaceInverse: "#FFFFFF",
  inverseMuted: "rgba(255,255,255,0.84)",
  muted: "#957A80",
  disabled: "rgba(59,22,32,0.28)",

  brand: "#B47A1E",
  onBrand: "#FFFFFF",
  brandPrimary: "#EDB24E",
  onBrandPrimary: "#3B1620",
  brandSecondary: "#FCE5B4",
  onBrandSecondary: "#5C3D08",
  brandTertiary: "rgba(237,178,78,0.16)",
  onBrandTertiary: "#7A5410",

  success: "#3E9B6B",
  onSuccess: "#FFFFFF",
  warning: "#E8943A",
  onWarning: "#3B1620",
  error: "#D2453C",
  onError: "#FFFFFF",
  info: "#5B7C8D",
  onInfo: "#FFFFFF",

  border: "rgba(142,27,58,0.1)",
  borderStrong: "rgba(237,178,78,0.6)",
  divider: "rgba(142,27,58,0.08)",
  scrim: "rgba(59,22,32,0.38)",
  veil: "rgba(255,249,242,0)",
  photoScrim: "rgba(92,16,40,0.82)",

  glass: "rgba(255,255,255,0.62)",
  glassBorder: "rgba(255,255,255,0.95)",
  auroraMid: "#FFE3D2",
  glow: "rgba(245,178,78,0.45)",
  glowSoft: "rgba(232,120,140,0.34)",
  glowRose: "rgba(196,160,214,0.36)",
  sheen: "rgba(255,255,255,0.24)",
  inkTop: "#C2415F",
  shadow: "rgba(142,60,50,0.16)",

  // Ona: orbe del diamante
  orbTop: "#6A1230",
  orbBottom: "#2E0716",
  orbPulse: "#FF8FB0",
  orbViolet: "#B58AE0",
};

export type ThemeColors = typeof light;

// Materiales de la tarjeta de socia. Son colores de un material físico: iguales en cualquier tema.
export const materials = {
  Marfil: { base: ["#FFFBF1", "#EFE2C6", "#FBF4E2", "#E2D0AC", "#F4EAD2"], ink: "#5B4A2C", inkSoft: "rgba(91,74,44,0.72)", emboss: "rgba(255,255,255,0.9)", edgeLight: "#FFFFFF", edgeDark: "#CBB88F", sheen: "rgba(255,255,255,0.7)", sheenSoft: "rgba(255,255,255,0.35)", clear: "rgba(255,255,255,0)", grain: 0.1, shadow: "rgba(120,95,45,0.28)" },
  Plata: { base: ["#F4F5F7", "#B9BEC6", "#EEF0F3", "#9DA3AC", "#D9DCE1"], ink: "#2E333A", inkSoft: "rgba(46,51,58,0.72)", emboss: "rgba(255,255,255,0.85)", edgeLight: "#FFFFFF", edgeDark: "#7E848D", sheen: "rgba(255,255,255,0.85)", sheenSoft: "rgba(255,255,255,0.3)", clear: "rgba(255,255,255,0)", grain: 0.22, shadow: "rgba(60,66,76,0.34)" },
  Oro: { base: ["#FBEBB0", "#CFA332", "#FCF0C4", "#AE8220", "#E8C760"], ink: "#4A3608", inkSoft: "rgba(74,54,8,0.74)", emboss: "rgba(255,246,205,0.9)", edgeLight: "#FFF6CF", edgeDark: "#8E6A14", sheen: "rgba(255,252,230,0.85)", sheenSoft: "rgba(255,250,220,0.3)", clear: "rgba(255,255,255,0)", grain: 0.2, shadow: "rgba(130,95,15,0.38)" },
  Platino: { base: ["#6B7078", "#2A2D32", "#8C929B", "#1D1F23", "#555A62"], ink: "#F3F4F6", inkSoft: "rgba(243,244,246,0.72)", emboss: "rgba(0,0,0,0.65)", edgeLight: "#B9BEC6", edgeDark: "#0E0F11", sheen: "rgba(255,255,255,0.42)", sheenSoft: "rgba(255,255,255,0.12)", clear: "rgba(255,255,255,0)", grain: 0.26, shadow: "rgba(15,16,18,0.5)" },
};

// Colores de Ona según cómo se expresa (iguales en cualquier tema)
export const onaMoods = {
  calm: ["#EDB24E", "#FCE5B4", "#E8973A", "#F6D08A"], // dorado: en reposo
  listen: ["#38D6E8", "#4FA3FF", "#7FE3D0", "#9CC8FF"], // turquesas y azules: escuchando
  think: ["#7B6CFF", "#4FA3FF", "#B58AE0", "#5B4BD6"], // violetas y azules: pensando
  alive: ["#FF2E93", "#FF4D6D", "#C2415F", "#FF8A3D"], // magentas y rojos: respondiendo con energía
};

export const fonts = {
  display: "Outfit",
  displayItalic: "CormorantItalic",
  displaySemi: "OutfitSemi",
  text: "DMSans",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 };
export const radius = { sm: 8, md: 14, lg: 18, pill: 999 };
// Espacio que ocupa la barra inferior flotante (sin contar el margen seguro)
export const TAB_SPACE = 96;
// Tarjeta de cristal: translúcida, con borde de luz y sombra suave
export const glassCard = (c: ThemeColors) => ({ backgroundColor: c.glass, borderWidth: 1, borderColor: c.glassBorder, boxShadow: `0 8px 22px ${c.shadow}` });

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
