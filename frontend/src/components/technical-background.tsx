import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "@/src/theme";

// Quiet ivory canvas: sections and photography, rather than background decoration, lead.
export function TechnicalBackground({ subtle }: { subtle?: boolean }) {
  const { colors: c } = useTheme();
  return <View testID="aurora-background" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, subtle && styles.subtle]}>
    <LinearGradient colors={[c.backgroundChampagne, c.surface, c.backgroundPearl]} locations={[0, 0.22, 1]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
  </View>;
}
const styles = StyleSheet.create({ subtle: { opacity: 0.7 } });