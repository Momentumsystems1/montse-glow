// Giros de cabeza capturados en el escaneo guiado. Solo viven en memoria del dispositivo:
// nunca se suben al servidor (Ona analiza únicamente la foto de frente).
export type Pose = "front" | "left" | "right" | "up" | "down";
export type Poses = Partial<Record<Pose, string>>;

const sessions = new Map<string, Poses>();
export const scanSession = {
  set: (captureId: string, poses: Poses) => sessions.set(captureId, poses),
  get: (captureId?: string | null) => (captureId ? sessions.get(captureId) : undefined),
};
