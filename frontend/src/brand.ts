import { BACKEND_URL } from "@/src/api";

// Fotografías públicas del centro en su propia web (uso pendiente de confirmación).
// El almacenamiento privado de Emergent no está disponible en este despliegue.
export const CENTER_PHOTOS = {
  reception: "https://content.app-sources.com/s/132895637743851831/uploads/fotos_salon/18-9637279.jpg?format=webp",
  presentation: "https://content.app-sources.com/s/132895637743851831/uploads/Images/0003-carta_de_presentacion-0531088.jpeg?format=webp",
  about: "https://content.app-sources.com/s/132895637743851831/uploads/Images/sobre_nosotros_montse_jimenez-9646783.png?format=webp",
} as const;

export const HERO = CENTER_PHOTOS.reception;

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
  { id: "luminosidad", label: "Luminosidad", desc: "Quiero una piel con aspecto fresco y radiante", icon: "sun" },
  { id: "hidratacion", label: "Hidratación", desc: "Más confort, suavidad y elasticidad", icon: "droplet" },
  { id: "antiedad", label: "Arrugas y firmeza", desc: "Suavizar líneas y cuidar la firmeza", icon: "clock" },
  { id: "unificar", label: "Unificar el tono", desc: "Mejorar el aspecto de las manchas y el tono", icon: "aperture" },
  { id: "calmar", label: "Calmar mi piel", desc: "Reducir la sensación de irritación o tirantez", icon: "shield" },
  { id: "relax", label: "Bienestar y relax", desc: "Disfrutar de un ritual para mí", icon: "heart" },
] as const;

export const SENSITIVITY = [
  { id: "baja", label: "Casi nunca", desc: "Tolera bien productos nuevos" },
  { id: "media", label: "A veces", desc: "Algún producto me irrita" },
  { id: "alta", label: "Con frecuencia", desc: "Reacciona con facilidad" },
] as const;

// Tonos percibidos: ilustrativos, no equivalen a fototipo Fitzpatrick.
export const SKIN_TONES = [
  { id: "muy_clara", label: "Muy clara", color: "#F4D6CA" },
  { id: "clara", label: "Clara", color: "#E8B8A0" },
  { id: "media", label: "Media", color: "#CB9472" },
  { id: "morena", label: "Morena", color: "#AA6E4E" },
  { id: "oscura", label: "Oscura", color: "#75442F" },
  { id: "muy_oscura", label: "Muy oscura", color: "#4A2923" },
] as const;

export const labelOf = (list: readonly { id: string; label: string }[], id?: string | null) => list.find((x) => x.id === id)?.label ?? id ?? "";

export type QuizAnswers = { skin_type?: string; concerns: string[]; goals: string[]; sensitivity?: string; tone?: string };
// Respuestas del diagnóstico hechas antes de crear la cuenta.
export const quizDraft: { value: QuizAnswers | null } = { value: null };
