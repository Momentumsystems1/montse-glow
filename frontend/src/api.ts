import { storage } from "@/src/utils/storage";
import { uploadForm, LocalFile } from "@/src/utils/upload";

export const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL as string;
export const API = `${BACKEND_URL}/api`;
export const TOKEN_KEY = "mj_token";

let memToken: string | null = null;

export async function getToken(): Promise<string | null> {
  if (memToken) return memToken;
  const t = await storage.secureGet(TOKEN_KEY, null);
  memToken = (t as string) || null;
  return memToken;
}

export async function setToken(t: string | null) {
  memToken = t;
  if (t) await storage.secureSet(TOKEN_KEY, t);
  else await storage.secureRemove(TOKEN_KEY);
}

export function tokenSync() {
  return memToken;
}

async function parse(res: Response) {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const detail = data?.detail;
    const msg = typeof detail === "string" ? detail : Array.isArray(detail) ? "Revisa los datos introducidos" : "Algo no ha ido bien";
    throw new Error(msg);
  }
  return data;
}

export async function api<T = any>(path: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  return parse(res);
}

export async function apiUpload<T = any>(path: string, fields: Record<string, string>, files: Record<string, LocalFile>): Promise<T> {
  const token = await getToken();
  const res = await uploadForm(`${API}${path}`, {
    fields,
    files,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return parse(res as unknown as Response);
}

export function fileUrl(path: string) {
  return `${API}/files/${path}?token=${encodeURIComponent(memToken || "")}`;
}

export type Service = { id: string; name: string; category: string; duration: number; price: number; description: string; image: string };
export type Staff = { id: string; name: string; role: string; categories: string[]; image: string };
export type Slot = { start: string; end: string; staff_id: string; staff_name: string; score: number; optimal: boolean; bonus_points: number; date?: string; weekday?: string; parts?: { service_id: string; service_name: string; start: string; end: string; staff_name: string }[] };
export type Appointment = {
  id: string; service_name: string; category: string; price: number; duration: number; date: string; start: string; end: string;
  staff_name: string; staff_id: string; status: string; optimal: boolean; bonus_points: number; client_name: string; client_phone?: string; notes?: string; admin_message?: string; service_id: string; visit_id?: string | null;
};
export type Product = { id: string; name: string; category: string; price: number; size: string; tagline: string; description: string; image: string; featured: boolean; stock: number; skin_types: string[]; active: boolean };
export type Promotion = { id: string; title: string; description: string; code?: string; discount_percent: number; applies_to: string; status: string; source: string; rationale?: string; image?: string; client_ids?: string[] | null; private?: boolean };
export type Tip = { id: string; title: string; body: string; category: string; skin_types: string[] };
export type User = { id: string; email: string; name: string; phone?: string; birthday?: string; skin_type?: string; concerns?: string[]; goals?: string[]; sensitivity?: string; skin_validated?: boolean; skin_pre_evaluation?: { analysis_id: string; text: string; focus: string[]; created_at: string; status: string } | null; travel?: { mode: string; label: string; address: string; lat: number; lon: number } | null; role: "client" | "admin"; points: number };

export type RoutineStep = { id: string; title: string; how: string; product_id: string | null };
export type DiaryEntry = { id: string; date: string; photo_path?: string | null; note?: string; feeling?: number | null; source: string };
export type Advice = { id: string; content: string; products: string[]; approved_by?: string; approved_at: string; question?: string; question_photo?: string | null; read: boolean };
export type MiPiel = {
  profile: { skin_type?: string | null; concerns: string[]; goals: string[]; sensitivity?: string | null };
  routine: { am: RoutineStep[]; pm: RoutineStep[]; done: string[]; date: string; streak: number; week: { date: string; done: number; total: number }[] };
  diary: DiaryEntry[];
  advice: Advice[];
  unread_advice: number;
  products: Record<string, Product>;
};

export type ScanIngredient = { name: string; common: string; function: string; purpose: string; verdict: "ok" | "precaucion" | "evitar"; reason: string; not_recommended_when?: string };
export type Scan = { id: string; source: string; product_name: string; brand: string; summary: string; verdict: "apto" | "precaucion" | "no_recomendado"; ingredients: ScanIngredient[]; created_at: string; profile?: { skin_type?: string }; score?: number; pros?: string[]; cons?: string[]; key_actives?: string[]; alternative?: Product | null; alternative_reason?: string; shelf_status?: string | null; review?: { by: string; at: string; note: string } | null };
export type TravelPlan = {
  configured: boolean; mode: string; mode_label: string; origin_label: string; origin_address?: string; duration_min: number; distance_km: number; margin_min: number; incident_margin_min: number; traffic_delay_min: number;
  leave_at: string; minutes_to_leave: number; appointment_start: string; incidents: { id: string; road: string; cause: string; description: string; type: string; towards: string; level: number }[];
  live_traffic: boolean; source: string; incident_source?: string | null; approximate: boolean; maps_url: string;
};
export type SkinAnalysis = {
  id: string; status: "generating" | "pending_review" | "validated"; photo_path?: string | null; client_name: string; answers: Record<string, any>; created_at: string; error?: string;
  pre?: { photo_quality?: { ok: boolean; issues: string[] }; skin_type: string; confidence: string; hydration: string; oiliness: string; sensitivity: string; concerns: string[]; observations: string[]; care_focus: string[]; see_professional?: string } | null;
  final?: { skin_type: string; concerns: string[]; sensitivity?: string | null; note: string; validated_by: string; validated_at: string } | null;
};
export type ShelfItem = { id: string; scan_id?: string; product_id?: string; name: string; brand: string; score?: number | null; verdict?: string | null; actives: string[]; image?: string | null; own: boolean; status: "tengo" | "quiero" | "no_me_fue" };
