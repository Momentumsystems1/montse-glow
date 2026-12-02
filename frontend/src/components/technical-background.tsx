import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "@/src/theme";

// Lienzo marfil → champagne → rubor con tres halos de luz: da contraste al cristal de los contenedores.
export function TechnicalBackground({ subtle }: { subtle?: boolean }) {
  const { colors: c } = useTheme();
  return <View testID="aurora-background" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, styles.clip, subtle && styles.subtle]}>
    <LinearGradient colors={[c.backgroundChampagne, c.bgPearlWarm, c.backgroundPearl, c.bgBlush]} locations={[0, 0.32, 0.6, 1]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
    <View style={[styles.blob, styles.tl, { backgroundColor: c.blobRose, boxShadow: `0 0 120px 90px ${c.blobRose}` }]} />
    <View style={[styles.blob, styles.mr, { backgroundColor: c.blobGold, boxShadow: `0 0 120px 90px ${c.blobGold}` }]} />
    <View style={[styles.blob, styles.bl, { backgroundColor: c.blobBerry, boxShadow: `0 0 140px 100px ${c.blobBerry}` }]} />
  </View>;
}
const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  subtle: { opacity: 0.7 },
  blob: { position: "absolute", width: 160, height: 160, borderRadius: 80 },
  tl: { top: -48, left: -48 },
  mr: { top: "38%", right: -64 },
  bl: { bottom: -32, left: "8%" },
});
