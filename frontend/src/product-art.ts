import { Product } from "@/src/api";
import { img, media } from "@/src/brand";
import { ThemeColors } from "@/src/theme";
import { CAMPAIGN_ASSETS } from "@/src/brand-assets";

type Art = { asset: string; chapter: string; title: string; accent: keyof ThemeColors };
const SCENES: Record<string, Art> = {
  "prod-serum-c.jpg": { asset: "serum", chapter: "LUMINOSIDAD", title: "La luz, hecha ritual.", accent: "campaignAmber" },
  "prod-crema-hialuronica.jpg": { asset: "hyaluronic", chapter: "HIDRATACIÓN", title: "Un instante de frescor.", accent: "campaignIce" },
  "prod-despigmentante.jpg": { asset: "tone", chapter: "CUIDADO DEL TONO", title: "El arte del equilibrio.", accent: "campaignSapphire" },
  "prod-gel-limpiador.jpg": { asset: "cleanser", chapter: "LIMPIEZA", title: "Todo empieza aquí.", accent: "campaignSage" },
  "prod-contorno.jpg": { asset: "eye", chapter: "CONTORNO DE OJOS", title: "Una mirada al detalle.", accent: "campaignRose" },
  "prod-aceite.jpg": { asset: "oil", chapter: "RITUAL CORPORAL", title: "El lujo de parar.", accent: "campaignTerracotta" },
};

export function productArt(product: Product) {
  const key = product.image?.split("?")[0].split("/").pop() || "";
  const scene = SCENES[key];
  return { chapter: scene?.chapter || product.category, title: scene?.title || product.tagline,
    accent: scene?.accent || "brand", campaign: scene ? CAMPAIGN_ASSETS[scene.asset] || media(`campaign-v1-${scene.asset}`) : img(product.image), hasCampaign: !!scene };
}

export function availableToAdd(product: Product, quantityInBag: number) {
  return Math.max(0, Math.min(10, Math.floor(product.stock || 0)) - quantityInBag);
}