// Profesional que la clienta ha elegido para tratarse: se mantiene durante toda la reserva
import { useSyncExternalStore } from "react";

let chosen: string | null = null;
const subs = new Set<() => void>();

export const getChosenStaff = () => chosen;
export const setChosenStaff = (id: string | null) => {
  chosen = id;
  subs.forEach((f) => f());
};
export const useChosenStaff = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, getChosenStaff, getChosenStaff);
