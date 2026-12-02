// Design tokens for this app (from /app/design_guidelines.json, «Cristal luminoso»). Light theme only.
// A plain key is a background; its `on` partner is the text/icon color on top of it.

import { useMemo } from "react";
import { Appearance, ImageStyle, StyleSheet, TextStyle, ViewStyle, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

// Marfil, champagne y burdeos del universo visual de Montse.
const light = {
  surface: "#FAF8F5",
  onSurface: "#30231F",
  surfaceSecondary: "rgba(255,253,250,0.72)",
  onSurfaceSecondary: "#30231F",
  surfaceTertiary: "#F0E9DF",
  onSurfaceTertiary: "#655249",
  surfaceInverse: "#632B38",
  header: "#45212C",
  sectionWarm: "#EDE2D3",
  onSurfaceInverse: "#FFFFFF",
  inverseMuted: "rgba(255,247,237,0.84)",
  muted: "#7C6B60",
  disabled: "rgba(48,35,31,0.32)",

  brand: "#86653D",
  onBrand: "#FFFFFF",
  brandPrimary: "#D2B175",
  onBrandPrimary: "#38291D",
  brandSecondary: "#F5E8CF",
  onBrandSecondary: "#66502E",
  brandTertiary: "#F3ECE0",
  onBrandTertiary: "#76552F",

  success: "#267354",
  onSuccess: "#FFFFFF",
  warning: "#E6BB70",
  onWarning: "#38291D",
  error: "#B84343",
  onError: "#FFFFFF",
  info: "#76685D",
  onInfo: "#FFFFFF",

  border: "#E2D9CC",
  borderStrong: "#BCA075",
  divider: "rgba(113,86,59,0.15)",
  scrim: "rgba(48,35,31,0.48)",
  veil: "rgba(250,248,245,0)",
  photoScrim: "rgba(58,31,34,0.86)",

  glass: "rgba(255,253,250,0.66)",
  glassBorder: "#FFFFFF",
  // Cristal tipo iPhone: relleno translúcido y canto fino en degradado (luz arriba, oro abajo).
  glassFill: "rgba(255,253,250,0.62)",
  glassFillStrong: "rgba(255,253,250,0.78)",
  edgeLight: "rgba(255,255,255,0.98)",
  edgeMid: "rgba(222,201,166,0.75)",
  edgeGold: "rgba(176,138,84,0.55)",
  innerLight: "rgba(255,255,255,0.85)",
  shadowBerry: "rgba(99,43,56,0.10)",
  bgBlush: "#F4E3DD",
  bgPearlWarm: "#FBF6EF",
  blobRose: "rgba(214,160,160,0.30)",
  blobGold: "rgba(222,186,120,0.34)",
  blobBerry: "rgba(136,80,90,0.14)",
  btnEdgeTop: "rgba(255,255,255,0.55)",
  btnEdgeBottom: "rgba(40,16,22,0.35)",
  btnSheenTop: "rgba(255,255,255,0.32)",
  auroraMid: "#F1E8D8",
  glow: "rgba(212,181,117,0.25)",
  glowSoft: "rgba(231,212,179,0.32)",
  glowRose: "rgba(218,189,180,0.24)",
  sheen: "rgba(255,255,255,0.28)",
  inkTop: "#88505A",
  shadow: "rgba(71,45,22,0.09)",
  shadowSoft: "rgba(71,45,22,0.035)",
  backgroundBlue: "#E9DCC7",
  backgroundPearl: "#FFFEFC",
  backgroundChampagne: "#EFE3CE",
  technicalLine: "rgba(153,120,70,0.09)",
  technicalGold: "rgba(153,120,70,0.18)",
  inputFocus: "#977348",
  campaignAmber: "#AA733B",
  campaignIce: "#7A9BAA",
  campaignSapphire: "#284971",
  campaignSage: "#66836B",
  campaignRose: "#A37891",
  campaignTerracotta: "#AD7049",

  // Ona: orbe del diamante
  orbTop: "#85535C",
  orbBottom: "#582333",
  orbPulse: "#FF8FB0",
  orbViolet: "#B58AE0",

  // Welcome: destellos del emblema
  sparkle: "#FFF6E2",
  sparkleWarm: "#F6CF8A",
  emblemTone: "#C99B6E",
};

export type ThemeColors = typeof light;

// Materiales de la tarjeta de socia. Son colores de un material físico: iguales en cualquier tema.
export const materials = {
  Marfil: { base: ["#FFFBF1", "#EFE2C6", "#FBF4E2", "#E2D0AC", "#F4EAD2"], ink: "#5B4A2C", inkSoft: "rgba(91,74,44,0.72)", emboss: "rgba(255,255,255,0.9)", edgeLight: "#FFFFFF", edgeDark: "#CBB88F", sheen: "rgba(255,255,255,0.7)", sheenSoft: "rgba(255,255,255,0.35)", clear: "rgba(255,255,255,0)", grain: 0.1, shadow: "rgba(120,95,45,0.28)" },
  Plata: { base: ["#F4F5F7", "#B9BEC6", "#EEF0F3", "#9DA3AC", "#D9DCE1"], ink: "#2E333A", inkSoft: "rgba(46,51,58,0.72)", emboss: "rgba(255,255,255,0.85)", edgeLight: "#FFFFFF", edgeDark: "#7E848D", sheen: "rgba(255,255,255,0.85)", sheenSoft: "rgba(255,255,255,0.3)", clear: "rgba(255,255,255,0)", grain: 0.22, shadow: "rgba(60,66,76,0.34)" },
  Oro: { base: ["#EEDDB0", "#BA914A", "#F2E1B9", "#B98E42", "#DFC38C"], ink: "#4A3608", inkSoft: "rgba(74,54,8,0.74)", emboss: "rgba(255,246,205,0.9)", edgeLight: "#FFF6CF", edgeDark: "#8E6A14", sheen: "rgba(255,252,230,0.85)", sheenSoft: "rgba(255,250,220,0.3)", clear: "rgba(255,255,255,0)", grain: 0.2, shadow: "rgba(130,95,15,0.38)" },
  Platino: { base: ["#6B7078", "#2A2D32", "#8C929B", "#1D1F23", "#555A62"], ink: "#F3F4F6", inkSoft: "rgba(243,244,246,0.72)", emboss: "rgba(0,0,0,0.65)", edgeLight: "#B9BEC6", edgeDark: "#0E0F11", sheen: "rgba(255,255,255,0.42)", sheenSoft: "rgba(255,255,255,0.12)", clear: "rgba(255,255,255,0)", grain: 0.26, shadow: "rgba(15,16,18,0.5)" },
};

// Colores de Ona según cómo se expresa (iguales en cualquier tema)
export const onaMoods = {
  calm: ["#EDB24E", "#FCE5B4", "#E8973A", "#F6D08A"], // dorado: en reposo
  listen: ["#38D6E8", "#4FA3FF", "#7FE3D0", "#9CC8FF"], // turquesas y azules: escuchando
  think: ["#7B6CFF", "#4FA3FF", "#B58AE0", "#5B4BD6"], // violetas y azules: pensando
  alive: ["#FF2E93", "#FF4D6D", "#C2415F", "#FF8A3D"], // magentas y rojos: respondiendo con energía
};

// Colores de los puntos del mapa facial por tipo de hallazgo (iguales en cualquier tema)
export const scanColors: Record<string, string> = { imperfecciones: "#E0526B", rojeces: "#FF7A59", ojeras: "#8C7BD6", manchas_tono: "#C9963F", lineas: "#5AA9C7", textura: "#7FB59A", brillos: "#E8C45A", hud: "#8FF5FF", uv: "#8B5CFF", void: "#050307" };

export const fonts = {
  display: "Outfit",
  displayItalic: "CormorantItalic",
  displaySemi: "OutfitSemi",
  text: "DMSans",
};

// Rejilla de 4/8 pt: todos los márgenes, rellenos y huecos salen de aquí.
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 16, xxl: 24, xxxl: 32 };
export const radius = { sm: 4, md: 8, lg: 12, pill: 999 };
// Escala tipográfica (proporción ~1,125): 11 · 12 · 13 · 15 · 17 · 20 · 22 · 24 · 28
export const typeScale = [11, 12, 13, 15, 17, 20, 22, 24, 28];
// Espacio que ocupa la barra inferior flotante (sin contar el margen seguro)
export const TAB_SPACE = 84;
// Márgenes de pantalla y división en columnas: ancho útil = pantalla − 2·24, columnas separadas 12.
export const layout = { screen: 24, gutter: 12, section: 24 };
// Cristal: relleno translúcido, canto de 1 px en degradado (cada lado con su tono) y brillo interior superior.
export const glassEdge = (c: ThemeColors) => ({ borderWidth: 1, borderTopColor: c.edgeLight, borderLeftColor: c.edgeLight, borderRightColor: c.edgeMid, borderBottomColor: c.edgeGold } satisfies ViewStyle);
export const glassCard = (c: ThemeColors) => ({ backgroundColor: c.glassFill, ...glassEdge(c), boxShadow: `inset 0 1px 0 ${c.innerLight}, 0 1px 2px ${c.shadowSoft}, 0 12px 28px ${c.shadowBerry}` } satisfies ViewStyle);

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

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export function makeStyles<T extends NamedStyles<T>>(
  factory: (colors: ThemeColors) => T & NamedStyles<T>,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}
