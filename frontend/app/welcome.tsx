import { useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { HERO, WELCOME } from "@/src/brand";

// La imagen aprobada ya contiene nombre, logo y botón: no superponer textos.
const ART_WIDTH = 941;
const ART_HEIGHT = 1672;
const CTA = { centerY: 1515, width: 555, height: 128 };

export default function Welcome() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const [imageError, setImageError] = useState(false);

  // La portada pública aparece sin esperar a un login ni consultar la API.
  const posterWidth = Math.min(width, 580, height * ART_WIDTH / ART_HEIGHT);
  const posterHeight = height;
  const scale = Math.max(posterWidth / ART_WIDTH, posterHeight / ART_HEIGHT);
  const imageHeight = ART_HEIGHT * scale;
  const verticalCrop = (imageHeight - posterHeight) / 2;
  const hotspotHeight = CTA.height * scale;
  const hotspotWidth = Math.min(posterWidth - 24, CTA.width * scale);
  const hotspotTop = Math.max(0, Math.min(posterHeight - hotspotHeight, CTA.centerY * scale - verticalCrop - hotspotHeight / 2));

  return (
    <View testID="welcome-screen" style={styles.root}>
      <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
        colors={["#160A11", "#4A2230", "#1B0B12"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      <View style={[styles.poster, { width: posterWidth, height: posterHeight }]}>
        <Image testID="welcome-hero-image"
          source={{ uri: imageError ? HERO : WELCOME }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="center"
          transition={180}
          cachePolicy="memory-disk"
          onError={() => setImageError(true)}
          accessibilityLabel="Montse Jiménez Estética, portada dorada con cosmética y el botón Comenzar" />
        <Pressable testID="welcome-start-button"
          accessibilityRole="button"
          accessibilityLabel="Comenzar la experiencia de Montse Jiménez"
          onPress={() => router.push("/onboarding")}
          style={[styles.touchTarget, { top: hotspotTop, width: hotspotWidth, height: hotspotHeight, left: (posterWidth - hotspotWidth) / 2 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, alignItems: "center", justifyContent: "center", backgroundColor: "#170A10" },
  poster: { position: "relative", overflow: "hidden", backgroundColor: "#29111A" },
  touchTarget: { position: "absolute", backgroundColor: "transparent" },
});
