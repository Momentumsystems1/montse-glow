import { Product } from "@/src/api";
import { img, media } from "@/src/brand";
import { ThemeColors } from "@/src/theme";

type Art = { asset: string; chapter: string; title: string; accent: keyof ThemeColors; photoId: string };
const SCENES: Record<string, Art> = {
  "prod-serum-c.jpg": { asset: "serum", chapter: "LUMINOSIDAD", title: "La luz, hecha ritual.", accent: "campaignAmber", photoId: "photo-1608248543803-ba4f8c70ae0b" },
  "prod-crema-hialuronica.jpg": { asset: "hyaluronic", chapter: "HIDRATACIÓN", title: "Un instante de frescor.", accent: "campaignIce", photoId: "photo-1620916566398-39f1143ab7be" },
  "prod-despigmentante.jpg": { asset: "tone", chapter: "CUIDADO DEL TONO", title: "El arte del equilibrio.", accent: "campaignSapphire", photoId: "photo-1556228578-0d85b1a4d571" },
  "prod-gel-limpiador.jpg": { asset: "cleanser", chapter: "LIMPIEZA", title: "Todo empieza aquí.", accent: "campaignSage", photoId: "photo-1571781926291-c477ebfd024b" },
  "prod-contorno.jpg": { asset: "eye", chapter: "CONTORNO DE OJOS", title: "Una mirada al detalle.", accent: "campaignRose", photoId: "photo-1556229010-6c3f2c9ca5f8" },
  "prod-aceite.jpg": { asset: "oil", chapter: "RITUAL CORPORAL", title: "El lujo de parar.", accent: "campaignTerracotta", photoId: "photo-1601049541289-9b1b7bbbfe19" },
};

export function productArt(product: Product) {
  const key = product.image?.split("?")[0].split("/").pop() || "";
  const scene = SCENES[key];
  return { chapter: scene?.chapter || product.category, title: scene?.title || product.tagline,
    accent: scene?.accent || "brand", campaign: scene ? media(`campaign-v1-${scene.asset}`) : img(product.image), hasCampaign: !!scene,
    illustrative: scene ? `https://images.unsplash.com/${scene.photoId}?auto=format&fit=crop&w=900&q=82` : undefined };
}

export function availableToAdd(product: Product, quantityInBag: number) {
  return Math.max(0, Math.min(10, Math.floor(product.stock || 0)) - quantityInBag);
}