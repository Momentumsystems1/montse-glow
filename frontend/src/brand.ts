import { BACKEND_URL } from "@/src/api";

// Imagen de marca subida por el centro (sin el rótulo antiguo del logo).
// Imágenes de marca subidas por el centro
export const HERO = "https://customer-assets-rejwkqb3.emergentagent.net/job_montse-glow--5ro51s0z/artifacts/14e06c87076404c8_Anuncio%20dorado%20de%20Montse%20Jim%C3%A9nez.png";
export const WELCOME = "https://customer-assets-rejwkqb3.emergentagent.net/job_montse-glow--5ro51s0z/artifacts/d176aa13a16aa011_Bienvenida%20a%20Montse%20Jim%C3%A9nez%20Est%C3%A8tica.png";
// Fotografías de alta calidad de Unsplash (uso libre)
export const STOCK = {
  scan: "https://images.unsplash.com/photo-1715702480583-0b365e59c00f?auto=format&fit=crop&w=900&q=80",
  traffic: "https://images.unsplash.com/photo-1775657325246-14cafacc0821?auto=format&fit=crop&w=900&q=80",
  promos: "https://images.unsplash.com/photo-1760804775871-ccf97811de4d?auto=format&fit=crop&w=900&q=80",
  skin: "https://images.unsplash.com/photo-1564750197755-4621e1b410e9?auto=format&fit=crop&w=900&q=80",
  treatments: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=80",
  shelf: "https://images.unsplash.com/photo-1512206973099-46128b60f85e?auto=format&fit=crop&w=900&q=80",
  space: "https://images.unsplash.com/photo-1598901986949-f593ff2a31a6?auto=format&fit=crop&w=900&q=80",
  routine: "https://images.unsplash.com/photo-1786118791436-531a094afc3e?auto=format&fit=crop&w=900&q=80",
};

// Fotografías reales del centro (las mismas de su web).
export const photo = (n: string) => `https://esteticamontsejimenez.com/assets/${n}.webp`;
export const CATEGORY_PHOTOS: Record<string, string> = {
  Faciales: photo("photo-04-small"),
  Corporales: photo("photo-29-small"),
  Rituales: photo("rituales-ambiente"),
  Depilación: photo("photo-30-small"),
};

export const media = (name: string) => `${BACKEND_URL}/api/media/${name}.jpg`;
export const img = (u?: string) => (u?.startsWith("/api/") ? `${BACKEND_URL}${u}` : u);

const pad = (n: number) => String(n).padStart(2, "0");
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const miPielPath = () => `/mi-piel?date=${todayIso()}`;

export const SKIN_TYPES = [
  { id: "seca", label: "Seca", desc: "Tirante, con falta de confort", icon: "wind" },
  { id: "grasa", label: "Grasa", desc: "Brillos y poros visibles", icon: "droplet" },
  { id: "mixta", label: "Mixta", desc: "Zona T con brillos, mejillas secas", icon: "layers" },
  { id: "normal", label: "Normal", desc: "Equilibrada y confortable", icon: "smile" },
  { id: "sensible", label: "Sensible", desc: "Se enrojece o reacciona con facilidad", icon: "feather" },
] as const;

export const CONCERNS = [
  { id: "manchas", label: "Manchas", icon: "sun" },
  { id: "arrugas", label: "Arrugas y líneas", icon: "activity" },
  { id: "deshidratacion", label: "Deshidratación", icon: "droplet" },
  { id: "acne", label: "Granitos y poros", icon: "target" },
  { id: "ojeras", label: "Ojeras y bolsas", icon: "eye" },
  { id: "rojeces", label: "Rojeces", icon: "thermometer" },
  { id: "firmeza", label: "Falta de firmeza", icon: "trending-up" },
  { id: "tono", label: "Tono apagado", icon: "cloud" },
] as const;

export const GOALS = [
  { id: "luminosidad", label: "Más luminosidad", icon: "star" },
  { id: "hidratacion", label: "Hidratación profunda", icon: "droplet" },
  { id: "antiedad", label: "Prevenir el envejecimiento", icon: "clock" },
  { id: "unificar", label: "Unificar el tono", icon: "circle" },
  { id: "calmar", label: "Calmar y proteger", icon: "shield" },
  { id: "relax", label: "Un momento para mí", icon: "heart" },
] as const;

export const SENSITIVITY = [
  { id: "baja", label: "Casi nunca", desc: "Tolera bien productos nuevos" },
  { id: "media", label: "A veces", desc: "Algún producto me irrita" },
  { id: "alta", label: "Con frecuencia", desc: "Reacciona con facilidad" },
] as const;

export const labelOf = (list: readonly { id: string; label: string }[], id?: string | null) => list.find((x) => x.id === id)?.label ?? id ?? "";

export type QuizAnswers = { skin_type?: string; concerns: string[]; goals: string[]; sensitivity?: string };
// Respuestas del diagnóstico hechas antes de crear la cuenta.
export const quizDraft: { value: QuizAnswers | null } = { value: null };
