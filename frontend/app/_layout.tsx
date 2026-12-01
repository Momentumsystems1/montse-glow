import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Linking, LogBox, Modal, Platform, StyleSheet, View } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { ToastProvider } from "@/src/components/toast";
import { queryClient } from "@/src/query-client";
import { AuthProvider, useAuth } from "@/src/auth";
import { registerForPush } from "@/src/push";
import { trackPointer } from "@/src/components/ona";
import { storage } from "@/src/utils/storage";
import { Body, Button, Display } from "@/src/components/ui";
import { CartProvider } from "@/src/cart";
import { colors } from "@/src/theme";

LogBox.ignoreAllLogs(true);

// Avisos: cómo se muestran con la app abierta y canal de Android (deben existir antes de recibir el primero)
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}
if (Platform.OS === "android") {
  Notifications.setNotificationChannelAsync("default", { name: "Avisos", importance: AndroidImportance.MAX, sound: "default" });
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

function PushManager() {
  const router = useRouter();
  const { user } = useAuth();
  const [nudge, setNudge] = useState(false);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const data: any = response?.notification.request.content.data || {};
      const url = data.deeplink || data.action_url;
      if (!url) return;
      if (String(url).startsWith("http")) Linking.openURL(url);
      else router.push(url);
    };
    const tapSub = Notifications.addNotificationResponseReceivedListener(open);
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    return () => tapSub.remove();
  }, [router]);

  useEffect(() => {
    if (Platform.OS === "web" || !user || user.role !== "client") return;
    registerForPush(user.id, false); // los tokens rotan: se renueva en cada apertura si ya hay permiso
    (async () => {
      const { status, canAskAgain } = await Notifications.getPermissionsAsync();
      if (status !== "denied" || canAskAgain) return;
      const last = await storage.getItem("pushNudgeAt", null);
      if (last && Date.now() - Number(last) <= WEEK) return;
      setNudge(true);
    })().catch(() => {});
  }, [user]);

  const close = async (settings: boolean) => {
    await storage.setItem("pushNudgeAt", String(Date.now()));
    setNudge(false);
    if (settings) Linking.openSettings();
  };

  return (
    <Modal visible={nudge} transparent animationType="fade" onRequestClose={() => close(false)}>
      <View style={styles.nudgeBg}>
        <View style={styles.nudge} testID="push-nudge">
          <Display size={24}>Activa los avisos</Display>
          <Body muted>Te avisamos de cuándo salir hacia tu cita, de incidencias en tu ruta y de huecos que se liberan. Están desactivados en los ajustes del teléfono.</Body>
          <Button testID="push-nudge-settings" title="Abrir ajustes" onPress={() => close(true)} />
          <Button testID="push-nudge-later" title="Más tarde" variant="ghost" onPress={() => close(false)} />
        </View>
      </View>
    </Modal>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Outfit: require("../assets/fonts/Outfit.ttf"),
    OutfitSemi: require("../assets/fonts/OutfitSemi.ttf"),
    CormorantItalic: require("../assets/fonts/CormorantItalic.ttf"),
    DMSans: require("../assets/fonts/DMSans.ttf"),
  });
  return (
    <GestureHandlerRootView style={styles.root} onTouchStart={(e) => trackPointer(e.nativeEvent.pageX, e.nativeEvent.pageY)} onTouchMove={(e) => trackPointer(e.nativeEvent.pageX, e.nativeEvent.pageY)}>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <KeyboardProvider>
            <AuthProvider>
              <CartProvider>
                <ToastProvider>
                  <StatusBar style="dark" />
                  <PushManager />
                  {/* En Safari/WebKit el evento de useFonts puede quedarse pendiente aunque las fuentes ya estén disponibles.
                      No bloquear la navegación web: las fuentes se intercambian cuando cargan. */}
                  {Platform.OS === "web" || loaded ? (
                    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }}>
                      <Stack.Screen name="reservar" options={{ presentation: "modal" }} />
                      <Stack.Screen name="carrito" options={{ presentation: "modal" }} />
                      <Stack.Screen name="diario-nuevo" options={{ presentation: "modal" }} />
                      <Stack.Screen name="welcome" options={{ animation: "fade" }} />
                      <Stack.Screen name="trayecto" options={{ presentation: "modal" }} />
                      <Stack.Screen name="analisis" options={{ presentation: "modal" }} />
                    </Stack>
                  ) : (
                    <View style={[styles.root, { backgroundColor: colors.surface }]} />
                  )}
                </ToastProvider>
              </CartProvider>
            </AuthProvider>
          </KeyboardProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  nudgeBg: { flex: 1, backgroundColor: colors.scrim, justifyContent: "center", padding: 24 },
  nudge: { backgroundColor: colors.surface, borderRadius: 20, padding: 24, gap: 12 },
});
