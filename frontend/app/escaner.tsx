import { useRef, useState } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { CameraView } from "expo-camera";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { useQueryClient } from "@tanstack/react-query";
import { Scan, api, apiUpload } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useApi } from "@/src/use-api";
import { SKIN_TYPES, labelOf } from "@/src/brand";
import { useCameraAccess } from "@/src/camera-access";
import { Picked, usePhotoPicker } from "@/src/photo-picker";
import { Body, Button, Display, Eyebrow, Field, IconButton, Loading, PressableScale, fmtDate } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export const VERDICT = {
  apto: { label: "Apto para tu piel", icon: "check-circle", tone: "success" },
  precaucion: { label: "Úsalo con precaución", icon: "alert-circle", tone: "warning" },
  no_recomendado: { label: "No recomendado para tu piel", icon: "x-circle", tone: "error" },
} as const;

export default function Escaner() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const { user } = useAuth();
  const scans = useApi<Scan[]>("/scans");
  const scanPending = useRef(false);
  const history = Array.isArray(scans.data) ? scans.data : [];
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const cam = useCameraAccess("Usamos la cámara para leer el código de barras del producto. No se guarda ninguna imagen.");

  const finish = (s: Scan) => {
    qc.invalidateQueries({ queryKey: ["/scans"] });
    router.push({ pathname: "/escaner-resultado", params: { id: s.id } });
  };

  const sendPhoto = async (p: Picked) => {
    setBusy(true);
    try {
      finish(await apiUpload<Scan>("/scan/label", {}, { photo: { uri: p.uri, name: p.fileName || "etiqueta.jpg", mimeType: p.mimeType || "image/jpeg" } }));
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  const picker = usePhotoPicker(sendPhoto, "Fotografía solo la lista de ingredientes. La etiqueta se enviará al servicio de análisis de Montse.");

  const sendCode = async (c: string) => {
    const clean = c.replace(/\D/g, "");
    if (scanPending.current) return;
    if (clean.length < 8 || clean.length > 14) return toast("Introduce el código completo (8 a 14 cifras)", "error");
    scanPending.current = true;
    setScanning(false);
    setBusy(true);
    try {
      finish(await api<Scan>("/scan/barcode", { body: { code: clean } }));
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      scanPending.current = false;
      setBusy(false);
    }
  };

  if (busy) {
    return (
      <View style={[styles.root, { justifyContent: "center" }]} testID="scan-loading">
        <Loading label="Analizando cada ingrediente para tu piel..." />
      </View>
    );
  }

  if (scanning) {
    return (
      <View style={styles.camRoot} testID="barcode-camera">
        <CameraView style={StyleSheet.absoluteFill} facing="back" autofocus="on" barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }} onBarcodeScanned={({ data }) => sendCode(data)} />
        <View style={[styles.camTop, { paddingTop: insets.top + spacing.sm }]}>
          <IconButton name="x" testID="barcode-close-button" onPress={() => setScanning(false)} />
        </View>
        <View style={styles.frame} />
        <View style={[styles.camBottom, { paddingBottom: insets.bottom + spacing.xl }]}>
          <Body style={{ color: colors.onSurfaceInverse, textAlign: "center" }} weight="600">Centra el código de barras dentro del marco</Body>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root} testID="scanner-screen">
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="scanner-back-button" onPress={() => router.back()} />
        <Body weight="600" size={15}>Escáner de productos</Body>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl, paddingBottom: insets.bottom + spacing.xxl }} keyboardShouldPersistTaps="handled">
        <View>
          <Display size={32}>¿Qué lleva</Display>
          <Display size={32} italic style={{ color: colors.brand, marginTop: -6 }}>tu cosmético?</Display>
          <Body muted style={{ marginTop: spacing.sm }}>Te explicamos para qué sirve cada ingrediente y si está indicado para {user?.skin_type ? `tu piel ${labelOf(SKIN_TYPES, user.skin_type).toLowerCase()}` : "tu piel"}.</Body>
        </View>

        {!user?.skin_type ? (
          <PressableScale testID="scanner-quiz-cta" onPress={() => router.push("/analisis")} style={styles.notice}>
            <Feather name="info" size={18} color={colors.onBrandTertiary} />
            <Body size={13} style={{ flex: 1, color: colors.onBrandTertiary }}>Aún no conocemos tu tipo de piel. Haz tu pre-diagnóstico para un análisis personalizado.</Body>
          </PressableScale>
        ) : null}

        {Platform.OS === "web" && <Button title="Leer etiqueta en este dispositivo" icon="file-text" variant="secondary" onPress={() => window.location.assign(new URL("./ingredientes.html", window.location.href).href)} />}
        <View style={styles.card}>
          <View style={styles.cardIcon}><Feather name="file-text" size={22} color={colors.brand} /></View>
          <Display size={22}>Foto de los ingredientes</Display>
          <Body size={13} muted>Fotografía la lista de ingredientes (INCI) del envase. Sirve para cualquier producto.</Body>
          <View style={styles.row}>
            <Button testID="scan-label-camera" title="Cámara" icon="camera" onPress={() => picker.ask("camera")} style={{ flex: 1 }} />
            <Button testID="scan-label-gallery" title="Galería" icon="image" variant="secondary" onPress={() => picker.ask("library")} style={{ flex: 1 }} />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardIcon}><Feather name="maximize" size={22} color={colors.brand} /></View>
          <Display size={22}>Código de barras</Display>
          <Body size={13} muted>Buscamos el producto en la base de datos abierta Open Beauty Facts. Si no aparece, usa la foto.</Body>
          <Button testID="scan-barcode-camera" title="Escanear código" icon="maximize" onPress={async () => (await cam.ensure()) && setScanning(true)} />
          <View style={[styles.row, { alignItems: "flex-end" }]}>
            <View style={{ flex: 1 }}>
              <Field testID="scan-barcode-input" label="O escríbelo" value={code} onChangeText={setCode} keyboardType="number-pad" placeholder="8412345678901" onSubmitEditing={() => sendCode(code)} />
            </View>
            <Button testID="scan-barcode-submit" title="Buscar" variant="secondary" onPress={() => sendCode(code)} />
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <Eyebrow>Mis productos analizados</Eyebrow>
          {history.length === 0 ? <Body muted testID="scans-empty">Todavía no has analizado ningún producto.</Body> : null}
          {history.map((s) => {
            const v = VERDICT[s.verdict] || VERDICT.precaucion;
            return (
              <PressableScale key={s.id} testID={`scan-item-${s.id}`} onPress={() => router.push({ pathname: "/escaner-resultado", params: { id: s.id } })} style={styles.item}>
                <Feather name={v.icon} size={20} color={colors[v.tone]} />
                <View style={{ flex: 1 }}>
                  <Body weight="600" numberOfLines={1}>{s.product_name}</Body>
                  <Body size={12} muted numberOfLines={1}>{[s.brand, fmtDate(s.created_at.slice(0, 10))].filter(Boolean).join(" · ")}</Body>
                </View>
                <Feather name="chevron-right" size={18} color={colors.muted} />
              </PressableScale>
            );
          })}
        </View>
        <Body size={12} muted>Análisis orientativo preparado por Ona. No es definitivo hasta que Montse lo revise: ante cualquier duda, consúltale.</Body>
      </ScrollView>
      {picker.sheet}
      {cam.sheet}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  notice: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg },
  card: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  cardIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", gap: spacing.md },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 60, borderBottomWidth: 1, borderBottomColor: c.divider },
  camRoot: { flex: 1, backgroundColor: c.surfaceInverse, justifyContent: "center", alignItems: "center" },
  camTop: { position: "absolute", top: 0, left: spacing.xl },
  frame: { width: 280, height: 160, borderRadius: radius.lg, borderWidth: 2, borderColor: c.brandSecondary },
  camBottom: { position: "absolute", bottom: 0, left: 0, right: 0, paddingHorizontal: spacing.xl },
}));
