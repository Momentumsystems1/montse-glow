export type Quality = {
  score: number; sufficient: boolean; threshold: number; explanation: string; guidance: string[];
  criteria: Record<string, { score: number; reason: string }>;
};
export type PrivacyPolicy = {
  ready: boolean; version: string; retention_days: number; legal_name: string; contact_email: string;
  postal_address: string; dpo_contact: string; transfers: string; provider_retention: string;
  contracts_checked: boolean; risk_reviewed: boolean; notice_approved: boolean;
  purpose: string; basis: string; processors: string; retention: string; erasure: string; limits: string; rights: string; automation: string;
};
type Pt = { x: number; y: number };
export type SkinMarker = Pt & { category: string; label: string };
export type SkinPreliminary = {
  summary: string; zones_reviewed: string[]; limitations: string[]; observations: { category: string; visibility: string; level?: string; area: string; evidence: string }[];
  face_box?: { x: number; y: number; w: number; h: number } | null; landmarks?: { left_eye: Pt; right_eye: Pt; nose_tip: Pt; mouth: Pt; chin: Pt } | null;
  zones?: Record<"forehead" | "left_cheek" | "right_cheek" | "chin" | "left_undereye" | "right_undereye" | "neck", Pt> | null;
  markers?: SkinMarker[]; image_size?: { w: number; h: number } | null; pre_evaluation?: string; focus?: string[];
  interim?: { product: { id: string; name: string; image: string; price: number } | null; advice: string } | null;
};
export type SkinReport = {
  id: string; status: string; stage: string; schema_version: number; created_at: string; expires_at: string;
  capture_id?: string; client_name?: string; answers?: Record<string, string | string[]>; quality?: Quality;
  report?: { summary: string; observations: { category: string; visibility: string; area: string; evidence: string; limitation: string }[]; limitations: string[]; questions_for_montse: string[] };
  preliminary?: SkinPreliminary | null;
  final?: { skin_type: string; concerns: string[]; sensitivity?: string; note: string; validated_by: string; validated_at: string };
};
export const qualityLabels: Record<string, string> = { lighting: "Iluminación", sharpness: "Nitidez", framing: "Encuadre", visibility: "Piel visible" };
export const observationLabels: Record<string, string> = { imperfecciones: "Granos e imperfecciones", rojeces: "Rojeces e irritación", ojeras: "Ojeras y contorno de ojos", manchas_tono: "Manchas y variaciones de tono", lineas: "Líneas visibles", textura: "Textura de la piel", brillos: "Brillos visibles" };
export const answerLabels: Record<string, string> = { after_cleanse: "Después de limpiar la piel", reactivity: "Sensación de reactividad", priorities: "Lo que le preocupa", routine: "Rutina actual" };