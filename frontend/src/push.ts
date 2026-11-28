import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { api } from "@/src/api";

export type PushState = "granted" | "denied" | "blocked" | "unavailable";

// Registra el móvil para recibir avisos. Con ask=true muestra el permiso del sistema (solo tras una acción de la clienta).
export async function registerForPush(userId: string, ask: boolean): Promise<PushState> {
  if (Platform.OS === "web" || !Device.isDevice) return "unavailable";
  try {
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && ask && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return perm.canAskAgain ? "denied" : "blocked";
    const tokenResp = await Notifications.getDevicePushTokenAsync();
    await api("/register-push", { body: { user_id: userId, platform: Platform.OS, device_token: tokenResp.data } });
    return "granted";
  } catch {
    return "unavailable"; // p. ej. Expo Go: los avisos push requieren la app publicada
  }
}
