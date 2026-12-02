import React from "react";
import { OnaMascot } from "@/src/components/ona";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Feather from "@/src/components/icon";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { fonts, glassCard, makeStyles, radius, spacing, typeScale, useTheme } from "@/src/theme";

// Ajusta cualquier tamaño al paso más cercano de la escala, con máximo 28 para pantallas de móvil.
const snap = (n: number) => typeScale.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));

export function Display({ children, size = 28, style, italic, testID, numberOfLines }: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle>; italic?: boolean; testID?: string; numberOfLines?: number }) {
  const { colors } = useTheme();
  const fs = snap(size * 0.7);
  return (
    <Text testID={testID} numberOfLines={numberOfLines} style={[{ fontFamily: italic ? fonts.displayItalic : fonts.displaySemi, fontSize: fs, lineHeight: Math.round(fs * 1.2), color: colors.onSurface, letterSpacing: italic ? 0 : -0.3 }, style]}>
      {children}
    </Text>
  );
}

export function Body({ children, size = 14, style, muted, weight, numberOfLines, testID }: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle>; muted?: boolean; weight?: TextStyle["fontWeight"]; numberOfLines?: number; testID?: string }) {
  const { colors } = useTheme();
  return (
    <Text testID={testID} numberOfLines={numberOfLines} style={[{ fontFamily: fonts.text, fontSize: size, lineHeight: Math.round(size * 1.4), color: muted ? colors.muted : colors.onSurface, fontWeight: weight }, style]}>
      {children}
    </Text>
  );
}

export function Eyebrow({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  return <Text style={[{ fontFamily: fonts.text, fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase", color: colors.brand, fontWeight: "600" }, style]}>{children}</Text>;
}

const APressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({ children, onPress, style, testID, disabled, selected, label }: { children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; testID?: string; disabled?: boolean; selected?: boolean; label?: string }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      testID={testID}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled}
      onPressIn={() => s.set(withSpring(0.98, { damping: 20, stiffness: 300 }))}
      onPressOut={() => s.set(withSpring(1, { damping: 12, stiffness: 300 }))}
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
  const bg = { primary: colors.surfaceInverse, secondary: colors.surfaceSecondary, ghost: colors.veil, dark: colors.surfaceInverse, gold: colors.brandPrimary }[variant];
  const fg = { primary: colors.onSurfaceInverse, secondary: colors.onSurface, ghost: colors.brand, dark: colors.onSurfaceInverse, gold: colors.onBrandPrimary }[variant];
  const grad = variant === "gold" ? [colors.brandSecondary, colors.brandPrimary] : variant === "primary" || variant === "dark" ? [colors.inkTop, colors.surfaceInverse] : null;
  return (
    <PressableScale testID={testID} label={title} onPress={onPress} disabled={disabled || loading} style={[styles.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : 1 }, variant === "secondary" && styles.btnBorder, variant === "ghost" && styles.btnGhost, grad && !disabled && styles.btnShadow, style]}>
      {grad ? <LinearGradient colors={grad as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
      {grad ? <LinearGradient pointerEvents="none" colors={[colors.btnSheenTop, colors.veil]} locations={[0, 0.55]} style={StyleSheet.absoluteFill} /> : null}
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.btnRow}>
          {icon ? <Feather name={icon} size={17} color={fg} /> : null}
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={[styles.btnText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </PressableScale>
  );
}

export function Chip({ label, selected, onPress, testID, icon }: { label: string; selected?: boolean; onPress?: () => void; testID?: string; icon?: any }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <PressableScale testID={testID} selected={!!selected} label={label} onPress={onPress} style={[styles.chip, selected && styles.chipSel]}>
      {icon ? <Feather name={icon} size={13} color={selected ? colors.onSurfaceInverse : colors.onSurfaceTertiary} /> : null}
      <Text style={[styles.chipText, selected && { color: colors.onSurfaceInverse }]}>{label}</Text>
    </PressableScale>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [focused, setFocused] = React.useState(false);
  const { label, style, onFocus, onBlur, ...rest } = props;
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} selectionColor={colors.brand} style={[styles.input, focused && styles.inputFocused, style]} {...rest} onFocus={(event) => { setFocused(true); onFocus?.(event); }} onBlur={(event) => { setFocused(false); onBlur?.(event); }} />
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

export const Input = Field;

export function Notice({ children, testID }: { children: React.ReactNode; testID: string }) {
  const styles = useStyles();
  return <View testID={testID} style={styles.notice}><Body size={13} muted>{children}</Body></View>;
}

function Dot({ i }: { i: number }) {
  const { colors } = useTheme();
  const t = useSharedValue(0);
  React.useEffect(() => {
    t.set(withDelay(i * 140, withRepeat(withSequence(withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 420, easing: Easing.in(Easing.quad) })), -1)));
  }, [t, i]);
  const st = useAnimatedStyle(() => ({ opacity: 0.35 + t.value * 0.65, transform: [{ translateY: -t.value * 8 }, { scale: 0.8 + t.value * 0.4 }] }));
  return <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brandPrimary }, st]} />;
}

export function Loading({ label = "Preparando tu espacio..." }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl }} testID="loading">
      <View style={{ flexDirection: "row", gap: 8, height: 24, alignItems: "flex-end" }}>{[0, 1, 2].map((i) => <Dot key={i} i={i} />)}</View>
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
    pending: ["Pendiente", colors.brandSecondary, colors.onBrandSecondary],
    confirmed: ["Confirmada", colors.success, colors.onSuccess],
    completed: ["Realizada", colors.surfaceTertiary, colors.onSurfaceTertiary],
    cancelled: ["Cancelada", colors.surfaceTertiary, colors.muted],
    rejected: ["No disponible", colors.error, colors.onError],
    no_show: ["No asistió", colors.surfaceTertiary, colors.muted],
    reserved: ["Reservado", colors.brandSecondary, colors.onBrandSecondary],
    paid: ["Pagado", colors.success, colors.onSuccess],
    ready: ["Listo para recoger", colors.info, colors.onInfo],
    picked_up: ["Recogido", colors.surfaceTertiary, colors.onSurfaceTertiary],
    draft: ["Borrador", colors.surfaceTertiary, colors.onSurfaceTertiary],
    published: ["Publicada", colors.success, colors.onSuccess],
  };
  const [label, bg, fg] = map[status] || [status, colors.surfaceTertiary, colors.onSurfaceTertiary];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontFamily: fonts.text, fontSize: 11, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}

export function Logo({ width = 200 }: { width?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: "center", gap: 8 }} testID="brand-logo">
      <OnaMascot size={width * 0.42} testID="brand-logo-diamond" />
      <Text style={{ fontFamily: fonts.text, fontSize: width * 0.085, letterSpacing: width * 0.022, color: colors.onSurface }}>MONTSE JIMÉNEZ</Text>
      <Text style={{ fontFamily: fonts.text, fontSize: width * 0.05, letterSpacing: width * 0.03, color: colors.brand }}>ESTÈTICA</Text>
    </View>
  );
}

// Ona: la asistente virtual (mascota) del centro
export function Ona({ size = 44 }: { size?: number }) {
  return <OnaMascot size={size} testID="ona-avatar" />;
}

export function OnaNote({ text, testID }: { text?: string; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View testID={testID || "ona-note"} style={{ flexDirection: "row", alignItems: "center", gap: 12, ...glassCard(colors), backgroundColor: colors.glassFillStrong, borderRadius: radius.lg, padding: 12 }}>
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
  btn: { minHeight: 48, borderRadius: radius.lg, borderWidth: 1, borderColor: c.surfaceInverse, overflow: "hidden", paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, alignItems: "center", justifyContent: "center" },
  btnBorder: { ...glassCard(c) },
  btnGhost: { borderColor: c.veil },
  btnShadow: { borderTopColor: c.btnEdgeTop, borderLeftColor: c.btnEdgeTop, borderRightColor: c.btnEdgeBottom, borderBottomColor: c.btnEdgeBottom, boxShadow: `inset 0 1px 0 ${c.btnEdgeTop}, 0 8px 20px ${c.shadowBerry}` },
  btnRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, maxWidth: "100%" },
  btnText: { flexShrink: 1, fontFamily: fonts.text, fontSize: 13, lineHeight: 18, fontWeight: "600", letterSpacing: 0.4, textAlign: "center" },
  chip: { minHeight: 44, flexShrink: 0, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderRadius: radius.md, ...glassCard(c) },
  chipSel: { backgroundColor: c.surfaceInverse, borderTopColor: c.btnEdgeTop, borderLeftColor: c.btnEdgeTop, borderRightColor: c.btnEdgeBottom, borderBottomColor: c.btnEdgeBottom, boxShadow: `inset 0 1px 0 ${c.btnEdgeTop}, 0 4px 12px ${c.shadowBerry}` },
  chipText: { fontFamily: fonts.text, fontSize: 12, color: c.onSurfaceTertiary, fontWeight: "600", letterSpacing: 0.2 },
  label: { fontFamily: fonts.text, fontSize: 11, color: c.onSurfaceTertiary, letterSpacing: 0.9, fontWeight: "600", textTransform: "uppercase" },
  input: { minHeight: 48, borderRadius: radius.md, ...glassCard(c), backgroundColor: c.glassFillStrong, paddingHorizontal: spacing.lg, fontFamily: fonts.text, fontSize: 15, color: c.onSurface },
  inputFocused: { borderTopColor: c.inputFocus, borderLeftColor: c.inputFocus, borderRightColor: c.inputFocus, borderBottomColor: c.inputFocus, backgroundColor: c.glassBorder, boxShadow: `0 0 0 2px ${c.brandTertiary}` },
  notice: { padding: spacing.md, ...glassCard(c), borderLeftWidth: 2, borderLeftColor: c.brandPrimary, borderRadius: radius.md },
  iconBtn: { width: 44, height: 44, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", ...glassCard(c) },
  badge: { position: "absolute", top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeText: { color: c.onBrandPrimary, fontSize: 11, fontWeight: "700", fontFamily: fonts.text },
}));
