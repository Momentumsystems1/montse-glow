import React from "react";
import { Image } from "expo-image";
import { OnaMascot } from "@/src/components/ona";
import { ActivityIndicator, Pressable, StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from "react-native";
import Feather from "@react-native-vector-icons/feather";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function Display({ children, size = 28, style, italic, testID, numberOfLines }: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle>; italic?: boolean; testID?: string; numberOfLines?: number }) {
  const { colors } = useTheme();
  return (
    <Text testID={testID} numberOfLines={numberOfLines} style={[{ fontFamily: italic ? fonts.displayItalic : fonts.display, fontSize: size * 0.86, lineHeight: size * 1.04, color: colors.onSurface, letterSpacing: -0.2 }, style]}>
      {children}
    </Text>
  );
}

export function Body({ children, size = 14, style, muted, weight, numberOfLines, testID }: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle>; muted?: boolean; weight?: TextStyle["fontWeight"]; numberOfLines?: number; testID?: string }) {
  const { colors } = useTheme();
  return (
    <Text testID={testID} numberOfLines={numberOfLines} style={[{ fontFamily: fonts.text, fontSize: size, lineHeight: size * 1.45, color: muted ? colors.muted : colors.onSurface, fontWeight: weight }, style]}>
      {children}
    </Text>
  );
}

export function Eyebrow({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  return <Text style={[{ fontFamily: fonts.text, fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase", color: colors.brand, fontWeight: "600" }, style]}>{children}</Text>;
}

const APressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({ children, onPress, style, testID, disabled }: { children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; testID?: string; disabled?: boolean }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      testID={testID}
      disabled={disabled}
      onPressIn={() => (s.value = withSpring(0.97, { damping: 20 }))}
      onPressOut={() => (s.value = withSpring(1, { damping: 20 }))}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      style={[a, style]}
    >
      {children}
    </APressable>
  );
}

export function Button({ title, onPress, variant = "primary", loading, disabled, icon, testID, style }: { title: string; onPress?: () => void; variant?: "primary" | "secondary" | "ghost" | "dark" | "gold"; loading?: boolean; disabled?: boolean; icon?: any; testID?: string; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const bg = { primary: colors.surfaceInverse, secondary: colors.surface, ghost: "transparent", dark: colors.surfaceInverse, gold: colors.brandPrimary }[variant];
  const fg = { primary: colors.onSurfaceInverse, secondary: colors.onSurface, ghost: colors.onSurface, dark: colors.onSurfaceInverse, gold: colors.onBrandPrimary }[variant];
  return (
    <PressableScale testID={testID} onPress={onPress} disabled={disabled || loading} style={[styles.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : 1 }, variant === "secondary" && styles.btnBorder, style]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.btnRow}>
          {icon ? <Feather name={icon} size={18} color={fg} /> : null}
          <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </PressableScale>
  );
}

export function Chip({ label, selected, onPress, testID, icon }: { label: string; selected?: boolean; onPress?: () => void; testID?: string; icon?: any }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable testID={testID} onPress={onPress} style={[styles.chip, selected && styles.chipSel]}>
      {icon ? <Feather name={icon} size={13} color={selected ? colors.onSurfaceInverse : colors.onSurfaceTertiary} /> : null}
      <Text style={[styles.chipText, selected && { color: colors.onSurfaceInverse }]}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} style={[styles.input, style]} {...rest} />
    </View>
  );
}

export function IconButton({ name, onPress, testID, badge }: { name: any; onPress?: () => void; testID?: string; badge?: number }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <PressableScale testID={testID} onPress={onPress} style={styles.iconBtn}>
      <Feather name={name} size={20} color={colors.onSurface} />
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

export function Loading({ label = "Preparando tu espacio..." }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl }}>
      <ActivityIndicator color={colors.brand} />
      <Body muted>{label}</Body>
    </View>
  );
}

export function ErrorState({ onRetry, label = "No pudimos cargar la información. Intenta de nuevo." }: { onRetry: () => void; label?: string }) {
  return (
    <View style={{ alignItems: "center", gap: spacing.md, padding: spacing.xl }} testID="error-state">
      <Body muted style={{ textAlign: "center" }}>{label}</Body>
      <Button title="Reintentar" variant="secondary" onPress={onRetry} testID="retry-button" />
    </View>
  );
}

export function StatusPill({ status }: { status: string }) {
  const { colors } = useTheme();
  const map: Record<string, [string, string, string]> = {
    pending: ["Pendiente", colors.brandTertiary, colors.onBrandTertiary],
    confirmed: ["Confirmada", colors.success, colors.onSuccess],
    completed: ["Realizada", colors.surfaceTertiary, colors.onSurfaceTertiary],
    cancelled: ["Cancelada", colors.surfaceTertiary, colors.muted],
    rejected: ["No disponible", colors.error, colors.onError],
    no_show: ["No asistió", colors.surfaceTertiary, colors.muted],
    reserved: ["Reservado", colors.brandTertiary, colors.onBrandTertiary],
    paid: ["Pagado", colors.success, colors.onSuccess],
    ready: ["Listo para recoger", colors.info, colors.onInfo],
    picked_up: ["Recogido", colors.surfaceTertiary, colors.onSurfaceTertiary],
    draft: ["Borrador", colors.surfaceTertiary, colors.onSurfaceTertiary],
    published: ["Publicada", colors.success, colors.onSuccess],
  };
  const [label, bg, fg] = map[status] || [status, colors.surfaceTertiary, colors.onSurfaceTertiary];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontFamily: fonts.text, fontSize: 11, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}

export function Logo({ width = 200 }: { width?: number }) {
  return <Image source={require("../../assets/images/logo.png")} style={{ width, height: width * (308 / 550) }} contentFit="contain" testID="brand-logo" />;
}

// Ona: la asistente virtual (mascota) del centro
export function Ona({ size = 44 }: { size?: number }) {
  return <OnaMascot size={size} testID="ona-avatar" />;
}

export function OnaNote({ text, testID }: { text?: string; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View testID={testID || "ona-note"} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.brandTertiary, borderRadius: 20, padding: 12, borderWidth: 1, borderColor: colors.borderStrong }}>
      <Ona size={40} />
      <Text style={{ flex: 1, fontFamily: fonts.text, fontSize: 13, lineHeight: 18, color: colors.onBrandTertiary }}>{text || "Soy Ona, tu asistente. Mi respuesta es orientativa y no es definitiva hasta que Montse la apruebe."}</Text>
    </View>
  );
}

export function Wordmark({ size = 13 }: { size?: number }) {
  const { colors } = useTheme();
  return <Text style={{ fontFamily: fonts.text, fontSize: size, letterSpacing: size * 0.28, color: colors.onSurface, fontWeight: "500" }}>MONTSE JIMÉNEZ</Text>;
}

export function Avatar({ name, size = 44, dark }: { name: string; size?: number; dark?: boolean }) {
  const { colors } = useTheme();
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: dark ? colors.surfaceInverse : colors.brandTertiary }}>
      <Text style={{ fontFamily: fonts.displaySemi, fontSize: size * 0.42, color: dark ? colors.onSurfaceInverse : colors.onBrandTertiary }}>{initials}</Text>
    </View>
  );
}

const LONG_DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const LONG_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export function fmtLong(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${LONG_DAYS[new Date(y, m - 1, d).getDay()]} ${d} de ${LONG_MONTHS[m - 1]}`;
}
export { LONG_MONTHS };

export function eur(n: number) {
  return `${n.toFixed(2).replace(".", ",")} €`;
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
export function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return `${DAYS[dt.getDay()]} ${d} ${MONTHS[m - 1]}`;
}
export function isoLocal(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export { DAYS, MONTHS };

const useStyles = makeStyles((c) => ({
  btn: { minHeight: 48, borderRadius: radius.pill, paddingHorizontal: spacing.xl, alignItems: "center", justifyContent: "center" },
  btnBorder: { borderWidth: 1, borderColor: c.onSurface },
  btnRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  btnText: { fontFamily: fonts.text, fontSize: 15, fontWeight: "600", letterSpacing: 0.2 },
  chip: { height: 36, flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border },
  chipSel: { backgroundColor: c.surfaceInverse, borderColor: c.surfaceInverse },
  chipText: { fontFamily: fonts.text, fontSize: 13, color: c.onSurfaceTertiary, fontWeight: "500" },
  label: { fontFamily: fonts.text, fontSize: 12, color: c.muted, letterSpacing: 0.4 },
  input: { minHeight: 50, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceSecondary, paddingHorizontal: spacing.lg, fontFamily: fonts.text, fontSize: 15, color: c.onSurface },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border },
  badge: { position: "absolute", top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeText: { color: c.onBrandPrimary, fontSize: 10, fontWeight: "700", fontFamily: fonts.text },
}));
