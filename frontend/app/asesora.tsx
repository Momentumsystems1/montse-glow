import { useEffect, useRef, useState } from "react";
import { FlatList, Linking, Modal, Platform, TextInput, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TechnicalBackground } from "@/src/components/technical-background";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { Product, apiUpload, fileUrl, tokenSync } from "@/src/api";
import { useApi } from "@/src/use-api";
import { Body, Button, Display, Eyebrow, IconButton, Loading, Ona, PressableScale, eur } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { img } from "@/src/brand";
import { OnaMascot } from "@/src/components/ona";
import { glassCard, fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Msg = { id: string; sender: "client" | "advisor"; content: string; photo_path?: string; status: string; products?: string[]; approved_by?: string; created_at: string };
type Picked = { uri: string; mimeType?: string; fileName?: string | null };

export default function Asesora() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const q = useApi<{ messages: Msg[]; products: Record<string, Product> }>("/advisor/thread");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [sending, setSending] = useState(false);
  const [focused, setFocused] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const onaMood = sending ? "think" : speaking ? "alive" : focused || text ? "listen" : undefined;
  const [perm, setPerm] = useState<null | { kind: "camera" | "library"; blocked: boolean }>(null);
  const listRef = useRef<FlatList>(null);
  const msgs = q.data?.messages || [];
  const reviewing = msgs.some((m) => m.status !== "approved");

  useEffect(() => {
    if (!reviewing) return;
    const t = setInterval(() => q.refetch(), 5000);
    return () => clearInterval(t);
  }, [reviewing, q]);

  const pick = async (kind: "camera" | "library") => {
    const res = kind === "camera" ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6, allowsEditing: true, aspect: [3, 4] }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6, allowsEditing: true, aspect: [3, 4] });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  };

  const askPhoto = async (kind: "camera" | "library") => {
    if (Platform.OS === "web") return pick(kind);
    const cur = kind === "camera" ? await ImagePicker.getCameraPermissionsAsync() : await ImagePicker.getMediaLibraryPermissionsAsync();
    if (cur.granted) return pick(kind);
    setPerm({ kind, blocked: !cur.canAskAgain });
  };

  const confirmPerm = async () => {
    if (!perm) return;
    if (perm.blocked) {
      Linking.openSettings();
      setPerm(null);
      return;
    }
    const r = perm.kind === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (r.granted) {
      setPerm(null);
      pick(perm.kind);
    } else setPerm({ kind: perm.kind, blocked: !r.canAskAgain });
  };

  const send = async () => {
    if (!text.trim() && !photo) return;
    setSending(true);
    try {
      const files: Record<string, any> = photo ? { photo: { uri: photo.uri, name: photo.fileName || "piel.jpg", mimeType: photo.mimeType || "image/jpeg" } } : {};
      await apiUpload("/advisor/messages", { text: text.trim() }, files);
      setText("");
      setPhoto(null);
      await q.refetch();
      setSpeaking(true);
      setTimeout(() => setSpeaking(false), 3500);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 300);
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setSending(false);
    }
  };

  const imgSource = (path: string) => ({ uri: fileUrl(path), headers: { Authorization: `Bearer ${tokenSync()}` } });

  const render = ({ item: m }: { item: Msg }) => {
    if (m.sender === "client") {
      return (
        <Animated.View entering={FadeInUp} style={styles.clientWrap}>
          {m.photo_path ? <Image source={imgSource(m.photo_path)} style={styles.photo} contentFit="cover" testID={`advisor-photo-${m.id}`} /> : null}
          {m.content ? <View style={styles.clientBubble}><Body style={{ color: colors.onSurfaceInverse }}>{m.content}</Body></View> : null}
        </Animated.View>
      );
    }
    if (m.status === "generating" || m.status === "in_review") {
      return (
        <View style={styles.reviewBubble} testID={m.status === "generating" ? "advisor-generating" : "advisor-in-review"}>
          <Ona size={36} />
          <View style={{ flex: 1 }}>
            <Body weight="600">{m.status === "generating" ? "Ona está pensando..." : "Montse te responderá personalmente"}</Body>
            <Body size={13} muted>{m.status === "generating" ? "Dame unos segundos, estoy mirando tu consulta con calma." : "No he podido preparar una respuesta. Montse ha recibido tu consulta y te contestará aquí."}</Body>
          </View>
        </View>
      );
    }
    const provisional = m.status === "provisional";
    const prods = (m.products || []).map((id) => q.data?.products[id]).filter(Boolean) as Product[];
    return (
      <Animated.View entering={FadeInUp} style={styles.advisorBubble} testID={`advisor-answer-${m.id}`}>
        <View style={styles.verified}>
          <Ona size={28} />
          <Body size={13} weight="700" style={{ flex: 1 }}>Ona</Body>
          {provisional ? (
            <View style={styles.provTag} testID={`advisor-provisional-${m.id}`}><Feather name="clock" size={11} color={colors.onBrandTertiary} /><Body size={10} weight="700" style={{ color: colors.onBrandTertiary, letterSpacing: 0.6 }}>PROVISIONAL</Body></View>
          ) : (
            <View style={styles.okTag} testID={`advisor-approved-${m.id}`}><Feather name="check-circle" size={11} color={colors.success} /><Body size={10} weight="700" style={{ color: colors.success, letterSpacing: 0.6 }}>APROBADA POR {String(m.approved_by || "Montse").split(" ")[0].toUpperCase()}</Body></View>
          )}
        </View>
        <Body style={{ lineHeight: 22 }}>{m.content}</Body>
        {provisional ? <Body size={12} weight="600" style={{ color: colors.brand }} testID="advisor-provisional-note">Esta respuesta no es definitiva hasta que Montse la apruebe. Te avisaré cuando la revise.</Body> : null}
        {prods.length > 0 && (
          <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            <Eyebrow>Tu rutina Montse Jiménez</Eyebrow>
            {prods.map((p) => (
              <PressableScale key={p.id} testID={`advisor-product-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={styles.prod}>
                <Image source={{ uri: img(p.image) }} style={styles.prodImg} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <Body weight="600" numberOfLines={1}>{p.name}</Body>
                  <Body size={12} muted>{p.tagline} · {eur(p.price)}</Body>
                </View>
                <Feather name="chevron-right" size={18} color={colors.muted} />
              </PressableScale>
            ))}
          </View>
        )}
      </Animated.View>
    );
  };

  return (
    <View style={styles.root}>
      <TechnicalBackground />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <IconButton name="arrow-left" testID="advisor-back-button" onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <Eyebrow>Tu asistente virtual</Eyebrow>
          <Display size={22}>Ona</Display>
        </View>
        <OnaMascot size={44} onPress={() => {}} testID="advisor-header-ona" mood={onaMood} />
      </View>
      <KeyboardAvoidingView behavior="translate-with-padding" style={{ flex: 1 }}>
        {q.isLoading ? <Loading /> : (
          <FlatList
            ref={listRef}
            data={msgs}
            keyExtractor={(m) => m.id}
            renderItem={render}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, flexGrow: 1 }}
            ListEmptyComponent={
              <View style={styles.empty} testID="advisor-empty">
                <OnaMascot size={104} onPress={() => {}} testID="advisor-ona-mascot" mood={onaMood} />
                <Display size={28} style={{ textAlign: "center" }}>Hola, soy Ona</Display>
                <Body muted style={{ textAlign: "center" }}>Tu asistente virtual de piel. Envíame una foto con luz natural o cuéntame qué te preocupa y te respondo al momento.</Body>
                <Body size={13} weight="600" style={{ textAlign: "center", color: colors.brand }}>Mis respuestas son provisionales: no son definitivas hasta que Montse las aprueba.</Body>
              </View>
            }
          />
        )}
        <View style={[styles.inputBar, { paddingBottom: insets.bottom + spacing.sm }]}>
          {photo ? (
            <View style={styles.preview}>
              <Image source={{ uri: photo.uri }} style={styles.previewImg} contentFit="cover" />
              <Body size={13} muted style={{ flex: 1 }}>Foto lista para analizar</Body>
              <IconButton name="x" testID="advisor-remove-photo" onPress={() => setPhoto(null)} />
            </View>
          ) : null}
          <View style={styles.inputRow}>
            <IconButton name="camera" testID="advisor-camera-button" onPress={() => askPhoto("camera")} />
            <IconButton name="image" testID="advisor-gallery-button" onPress={() => askPhoto("library")} />
            <TextInput testID="advisor-text-input" value={text} onChangeText={setText} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder="Escríbele a Ona..." placeholderTextColor={colors.muted} style={styles.input} multiline />
            <PressableScale testID="advisor-send-button" onPress={send} disabled={sending || (!text.trim() && !photo)} style={[styles.send, (!text.trim() && !photo) && { opacity: 0.4 }]}>
              <Feather name={sending ? "loader" : "arrow-up"} size={20} color={colors.onBrandPrimary} />
            </PressableScale>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={!!perm} transparent animationType="fade" onRequestClose={() => setPerm(null)}>
        <View style={styles.modalBg}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]} testID="permission-sheet">
            <Feather name={perm?.kind === "camera" ? "camera" : "image"} size={28} color={colors.brand} />
            <Display size={22}>{perm?.blocked ? "Activa el acceso en Ajustes" : perm?.kind === "camera" ? "Analicemos tu piel" : "Elige una foto"}</Display>
            <Body muted>
              {perm?.blocked
                ? "Has desactivado el permiso. Puedes activarlo en los ajustes del teléfono o seguir escribiendo tu consulta sin foto."
                : "Usaremos la foto solo para analizar tu piel y prepararte una rutina personalizada. Solo tú y el equipo del centro podréis verla."}
            </Body>
            <Button testID="permission-continue-button" title={perm?.blocked ? "Abrir ajustes" : "Continuar"} onPress={confirmPerm} />
            <Button testID="permission-cancel-button" title="Ahora no" variant="ghost" onPress={() => setPerm(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: c.border, backgroundColor: c.surface },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  emptyImg: { width: 140, height: 180, borderRadius: 70, marginBottom: spacing.sm },
  clientWrap: { alignSelf: "flex-end", alignItems: "flex-end", gap: spacing.xs, maxWidth: "82%" },
  clientBubble: { backgroundColor: c.surfaceInverse, borderRadius: radius.lg, borderBottomRightRadius: radius.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  photo: { width: 180, height: 240, borderRadius: radius.lg, backgroundColor: c.surfaceTertiary },
  reviewBubble: { flexDirection: "row", alignItems: "center", gap: spacing.md, alignSelf: "flex-start", maxWidth: "90%", backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg },
  advisorBubble: { alignSelf: "flex-start", maxWidth: "92%", ...glassCard(c), borderRadius: radius.lg, borderBottomLeftRadius: radius.sm, padding: spacing.lg, gap: spacing.sm },
  verified: { flexDirection: "row", alignItems: "center", gap: 8 },
  provTag: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.brandTertiary, borderRadius: radius.pill, paddingHorizontal: 8, height: 22 },
  okTag: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: c.success, borderRadius: radius.pill, paddingHorizontal: 8, height: 22 },
  prod: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.sm },
  prodImg: { width: 48, height: 48, borderRadius: radius.sm },
  inputBar: { borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surfaceSecondary, paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.sm },
  preview: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  previewImg: { width: 44, height: 56, borderRadius: radius.sm },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: radius.md, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, paddingHorizontal: spacing.lg, paddingTop: 12, paddingBottom: 10, fontFamily: fonts.text, fontSize: 15, color: c.onSurface },
  send: { width: 44, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  modalBg: { flex: 1, backgroundColor: c.scrim, justifyContent: "flex-end" },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
}));
