import { Product } from "@/src/api";
import { img, STOCK } from "@/src/brand";
import { ThemeColors } from "@/src/theme";

/**
 * Only these two photographs are confirmed on Montse Jiménez's public website.
 * They show the product family, not a verified exact match for every formulation
 * and package size in the demonstration catalog.
 */
const ORIGINAL_MONTSE = {
  tone: "https://esteticamontsejimenez.com/assets/photo-20.webp",
  hydration: "https://esteticamontsejimenez.com/assets/photo-21.webp",
};

type Art = { chapter: string; title: string; accent: keyof ThemeColors; photo?: string; verifiedSource: boolean };

const SCENES: Record<string, Omit<Art, "photo" | "verifiedSource">> = {
  "prod-serum-c.jpg": { chapter: "LUMINOSIDAD", title: "La luz, hecha ritual.", accent: "campaignAmber" },
  "prod-crema-hialuronica.jpg": { chapter: "HIDRATACIÓN", title: "Un instante de frescor.", accent: "campaignIce" },
  "prod-despigmentante.jpg": { chapter: "CUIDADO DEL TONO", title: "El arte del equilibrio.", accent: "campaignSapphire" },
  "prod-gel-limpiador.jpg": { chapter: "LIMPIEZA", title: "Todo empieza aquí.", accent: "campaignSage" },
  "prod-contorno.jpg": { chapter: "CONTORNO DE OJOS", title: "Una mirada al detalle.", accent: "campaignRose" },
  "prod-aceite.jpg": { chapter: "RITUAL CORPORAL", title: "El lujo de parar.", accent: "campaignTerracotta" },
};

export function productArt(product: Product) {
  const key = product.image?.split("?")[0].split("/").pop() || "";
  const scene = SCENES[key];
  const name = product.name.toLowerCase();
  const isTone = key === "prod-despigmentante.jpg" || name.includes("despigment") || name.includes("anti-manchas");
  const isHydration = key === "prod-crema-hialuronica.jpg" || name.includes("crema hidratante");
  const officialPhoto = isTone ? ORIGINAL_MONTSE.tone : isHydration ? ORIGINAL_MONTSE.hydration : undefined;

  // Images for all remaining draft references are editorial illustrations,
  // never represented as photographs of the actual product packaging.
  const illustrative = name.includes("sérum") || name.includes("vitamina")
    ? STOCK.routine
    : name.includes("limpi") ? STOCK.skin
    : name.includes("contorno") ? STOCK.space
    : product.category === "Corporal" ? STOCK.treatments
    : STOCK.shelf;

  const photo = officialPhoto || illustrative;
  return {
    chapter: scene?.chapter || product.category,
    title: scene?.title || product.tagline,
    accent: scene?.accent || "brand",
    campaign: photo,
    photo,
    verifiedSource: !!officialPhoto,
    // These website photos show a related Montse product; exact SKU needs confirmation.
    photoLabel: officialPhoto ? "Fotografía de la gama Montse Jiménez" : "Imagen editorial ilustrativa",
    hasCampaign: true,
  };
}

export function availableToAdd(product: Product, quantityInBag: number) {
  return Math.max(0, Math.min(10, Math.floor(product.stock || 0)) - quantityInBag);
}
