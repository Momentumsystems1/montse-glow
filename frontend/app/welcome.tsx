import { useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERO, WELCOME } from "@/src/brand";
import { Body, PressableScale } from "@/src/components/ui";
import { useAuth } from "@/src/auth";
import { Loading } from "@/src/components/ui";

const ART_WIDTH = 941;
const ART_HEIGHT = 1672;
// Posición en la fotografía original del botón dorado «Comenzar».
const CTA = { centerY: 1515, width: 555, height: 128 };

export default function Welcome() {
  const router = useRouter();
  const { loading } = useAuth();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [imageError, setImageError] = useState(false);
  if (loading) return <Loading />;
  // Mostrar la portada de la demo también a usuarias que ya han iniciado sesión.
  const posterWidth = Math.min(width, 560);
  const posterHeight = height;
  const scale = Math.max(posterWidth / ART_WIDTH, posterHeight / ART_HEIGHT);
  const actualImageHeight = ART_HEIGHT * scale;
  const clipY = (actualImageHeight - posterHeight) / 2;
  const ctaHeight = Math.max(50, CTA.height * scale);
  const ctaTop = CTA.centerY * scale - clipY - ctaHeight / 2;
  const ctaWidth = Math.min(posterWidth - 24, CTA.width * scale);

  return (
    <View testID="welcome-screen" style={styles.root}>
      <View style={[styles.poster, { width: posterWidth, height: posterHeight }]}>
        <Image
          testID="welcome-hero-image"
          source={{ uri: imageError ? HERO : WELCOME }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="center"
          transition={250}
          cachePolicy="memory-disk"
          onError={() => setImageError(true)}
          accessibilityLabel="Montse Jiménez Estética: modelo y productos cosméticos en una composición luminosa dorada"
        />
        <Pressable
          testID="welcome-start-button"
          accessibilityRole="button"
          accessibilityLabel="Comenzar"
          accessibilityHint="Abre la presentación de Montse Jiménez"
          onPress={() => router.push("/onboarding")}
          style={[styles.touchTarget, { width: ctaWidth, height: ctaHeight, top: ctaTop, left: (posterWidth - ctaWidth) / 2 }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#160D10", alignItems: "center", justifyContent: "center" },
  poster: { position: "relative", overflow: "hidden", backgroundColor: "#29111A" },
  touchTarget: { position: "absolute", backgroundColor: "transparent" },
});
