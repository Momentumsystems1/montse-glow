import { useEffect, useState } from "react";
import { Linking, View } from "react-native";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useQueryClient } from "@tanstack/react-query";
import { TravelPlan, api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { registerForPush } from "@/src/push";
import { MODE_ICON } from "@/src/components/citas-extras";
import { Body, Button, Chip, Display, Eyebrow, Field, IconButton, Loading } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const MODES = [["car", "Coche"], ["moto", "Moto"], ["transit", "Transporte público"], ["bike", "Bici"], ["foot", "A pie"]] as const;
const LABELS = ["Casa", "Trabajo", "Otro"];

export default function Trayecto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const { user, refresh } = useAuth();
  const prefs = user?.travel;
  const plan = useApi<TravelPlan>(id ? `/appointments/${id}/travel` : null);
  const [mode, setMode] = useState<string>(prefs?.mode || "car");
  const [label, setLabel] = useState(prefs && LABELS.includes(prefs.label) ? prefs.label : "Casa");
  const [address, setAddress] = useState("");
  const [editing, setEditing] = useState(!prefs);
  const [busy, setBusy] = useState(false);
  const [locPerm, setLocPerm] = useState<null | "explain" | "blocked">(null);
  const [push, setPush] = useState<string | null>(null);
  const p = plan.data?.configured ? plan.data : null;
  useEffect(() => setEditing(!prefs), [prefs]);

  const save = async (body: Record<string, any>) => {
    setBusy(true);
    try {
      await api("/travel/prefs", { method: "PUT", body });
      await refresh();
      qc.invalidateQueries({ queryKey: [`/appointments/${id}/travel`] });
      setEditing(false);
      setAddress("");
      toast("Trayecto guardado");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const locate = async () => {
    setLocPerm(null);
    setBusy(true);
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await save({ mode, label: "Mi ubicación", lat: pos.coords.latitude, lon: pos.coords.longitude });
    } catch {
      setBusy(false);
      toast("No pudimos obtener tu ubicación. Escribe tu dirección.", "error");
    }
  };
  const useLocation = async () => {
    const cur = await Location.getForegroundPermissionsAsync();
    if (cur.granted) return locate();
    setLocPerm(cur.canAskAgain ? "explain" : "blocked");
  };
  const askLocation = async () => {
    const r = await Location.requestForegroundPermissionsAsync();
    if (r.granted) locate();
    else setLocPerm(r.canAskAgain ? null : "blocked");
  };

  const enablePush = async () => {
    const r = user ? await registerForPush(user.id, true) : "unavailable";
    setPush(r);
    if (r === "granted") toast("Avisos activados en este móvil");
  };

  return (
    <View style={styles.root} testID="travel-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="x" testID="travel-close" onPress={() => router.back()} />
        <Body weight="600" size={15}>Cómo llegar a tu cita</Body>
        <View style={{ width: 44 }} />
      </View>
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: insets.bottom + spacing.xxl }} keyboardShouldPersistTaps="handled">
        {plan.isLoading ? <Loading label="Calculando tu trayecto..." /> : p ? (
          <View style={styles.hero} testID="travel-plan">
            <Eyebrow style={{ color: colors.brandSecondary }}>Para llegar a las {p.appointment_start}</Eyebrow>
            <Display size={46} style={{ color: colors.onSurfaceInverse }} testID="travel-plan-leave">Sal a las {p.leave_at}</Display>
            <Body style={{ color: colors.inverseMuted }}>{p.mode_label} desde {p.origin_label.toLowerCase()} · {p.distance_km} km</Body>
            <View style={styles.line} />
            {[
              [`Trayecto${p.approximate ? " (aproximado)" : ""}`, `${p.duration_min} min`],
              [p.mode === "car" ? "Margen para aparcar y llegar con calma" : "Margen para llegar con calma", `${p.margin_min} min`],
              ...(p.traffic_delay_min ? [["Retraso por tráfico (ya incluido)", `${p.traffic_delay_min} min`]] : []),
              ...(p.incident_margin_min ? [["Margen por incidencias", `+${p.incident_margin_min} min`]] : []),
            ].map(([k, v]) => (
              <View key={k} style={styles.rowBetween}>
                <Body size={13} style={{ color: colors.inverseMuted, flex: 1 }}>{k}</Body>
                <Body size={13} weight="600" style={{ color: colors.onSurfaceInverse }}>{v}</Body>
              </View>
            ))}
            <Button testID="travel-open-maps" title={p.mode === "transit" ? "Ver horarios en Google Maps" : "Abrir la ruta en Maps"} icon="map" variant="gold" onPress={() => Linking.openURL(p.maps_url)} style={{ marginTop: spacing.sm }} />
          </View>
        ) : plan.isError ? (
          <Body muted testID="travel-error">No pudimos calcular el trayecto ahora. Inténtalo en unos minutos.</Body>
        ) : null}

        {p && (p.mode === "car" || p.mode === "moto") ? (
          <View style={{ gap: spacing.sm }} testID="travel-incidents-list">
            <Eyebrow>Incidencias en tu ruta</Eyebrow>
            {p.incidents.length === 0 ? <Body muted>Sin incidencias comunicadas ahora mismo en tu ruta.</Body> : p.incidents.map((i) => (
              <View key={i.id} style={styles.incident}>
                <Feather name="alert-triangle" size={18} color={colors.warning} />
                <View style={{ flex: 1 }}>
                  <Body weight="600">{i.cause || i.type} · {i.road}</Body>
                  <Body size={13} muted>{[i.description, i.towards ? `Sentido ${i.towards}` : ""].filter(Boolean).join(" · ")}</Body>
                </View>
              </View>
            ))}
          </View>
        ) : null}
        {p ? (
          <Body size={12} muted testID="travel-source">
            Ruta: {p.source}.{p.incident_source ? ` Incidencias: ${p.incident_source}.` : ""}{!p.live_traffic && p.mode !== "transit" ? " El tiempo no incluye atascos en directo: en hora punta, sal con algo más de margen." : ""}{p.approximate ? " El transporte público es una estimación por distancia: consulta el horario real." : ""}
          </Body>
        ) : null}

        <View style={{ gap: spacing.md }}>
          <Eyebrow>¿Cómo vienes?</Eyebrow>
          <View style={styles.tags}>
            {MODES.map(([k, l]) => <Chip key={k} testID={`travel-mode-${k}`} icon={MODE_ICON[k]} label={l} selected={mode === k} onPress={() => { setMode(k); if (prefs && !editing) save({ mode: k }); }} />)}
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <Eyebrow>¿Desde dónde sales?</Eyebrow>
          {prefs && !editing ? (
            <View style={styles.origin} testID="travel-origin">
              <Feather name="map-pin" size={18} color={colors.brand} />
              <View style={{ flex: 1 }}>
                <Body weight="600">{prefs.label}</Body>
                <Body size={12} muted numberOfLines={2}>{prefs.address}</Body>
              </View>
              <Button testID="travel-edit-origin" title="Cambiar" variant="secondary" onPress={() => setEditing(true)} style={styles.small} />
            </View>
          ) : (
            <>
              <View style={styles.tags}>{LABELS.map((l) => <Chip key={l} testID={`travel-label-${l}`} label={l} selected={label === l} onPress={() => setLabel(l)} />)}</View>
              <Field testID="travel-address-input" label="Dirección" value={address} onChangeText={setAddress} placeholder="Calle, número y ciudad" />
              <Button testID="travel-save-address" title="Guardar dirección" onPress={() => save({ mode, label, address })} loading={busy} disabled={address.trim().length < 4} />
              <Button testID="travel-use-location" title="Usar mi ubicación actual" icon="crosshair" variant="secondary" onPress={useLocation} />
              {locPerm ? (
                <View style={styles.perm} testID="location-permission-box">
                  <Body size={13} style={{ color: colors.onBrandTertiary }}>{locPerm === "explain" ? "Usaremos tu ubicación solo para calcular cuánto tardas en llegar al centro." : "Has desactivado el permiso de ubicación. Actívalo en los ajustes del teléfono o escribe tu dirección."}</Body>
                  <Button testID="location-permission-continue" title={locPerm === "explain" ? "Continuar" : "Abrir ajustes"} onPress={() => (locPerm === "explain" ? askLocation() : Linking.openSettings())} style={styles.small} />
                </View>
              ) : null}
            </>
          )}
        </View>

        <View style={{ gap: spacing.sm }}>
          <Eyebrow>Avisos</Eyebrow>
          <Body size={13} muted>Te avisamos dentro de la app cuando sea hora de salir y si surge una incidencia en tu ruta. Activa también los avisos en el móvil para recibirlos con la app cerrada.</Body>
          <Button testID="travel-enable-push" title="Activar avisos en el móvil" icon="bell" variant="secondary" onPress={enablePush} />
          {push === "unavailable" ? <Body size={12} muted testID="travel-push-unavailable">Los avisos en el móvil estarán disponibles cuando instales la app publicada. Mientras tanto verás los avisos al abrir la app.</Body> : null}
          {push === "blocked" ? <Button testID="travel-push-settings" title="Abrir ajustes para activarlos" variant="ghost" onPress={() => Linking.openSettings()} /> : null}
          {push === "denied" ? <Body size={12} muted>Sin permiso no podremos avisarte con la app cerrada.</Body> : null}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  hero: { backgroundColor: c.surfaceInverse, borderRadius: radius.lg, borderWidth: 1, borderColor: c.borderStrong, padding: spacing.lg, gap: spacing.sm },
  line: { height: 1, backgroundColor: c.sheen, marginVertical: spacing.xs },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  incident: { flexDirection: "row", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  origin: { flexDirection: "row", alignItems: "center", gap: spacing.md, ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg },
  small: { minHeight: 44, paddingHorizontal: spacing.lg, alignSelf: "flex-start" },
  perm: { backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
}));
