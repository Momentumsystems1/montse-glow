import { useState } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useAuth } from "@/src/auth";
import { SKIN_TYPES, labelOf, quizDraft } from "@/src/brand";
import { Body, Button, Display, Eyebrow, Field, IconButton } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

// Acepta DD/MM/AAAA y devuelve AAAA-MM-DD
function parseBirthday(v: string): string | null {
  const m = v.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (d < 1 || d > 31 || mo < 1 || mo > 12 || y < 1900) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [f, setF] = useState({ name: "", email: "", password: "", phone: "", birthday: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const quiz = quizDraft.value;

  const submit = async () => {
    if (!f.name || !f.email || f.password.length < 6) return toast("Completa nombre, email y una contraseña de 6+ caracteres", "error");
    const birthday = f.birthday ? parseBirthday(f.birthday) : undefined;
    if (f.birthday && !birthday) return toast("Cumpleaños con formato DD/MM/AAAA", "error");
    setBusy(true);
    try {
      // Tono visual permanece en almacenamiento local; el backend aún no tiene ese campo.
      const { tone: _localTone, ...serverQuiz } = quiz || {};
      await register({ name: f.name.trim(), email: f.email.trim(), password: f.password, phone: f.phone || undefined, birthday: birthday || undefined, ...serverQuiz });
      quizDraft.value = null;
      toast("¡Bienvenida! Te regalamos 50 puntos");
      // First meeting with Ona is optional and keeps the desired next action.
      router.replace(next === "diagnostico" ? "/ona-bienvenida?next=diagnostico" : next === "laser" ? "/ona-bienvenida?next=laser" : next === "tienda" ? "/(tabs)/tienda" : "/ona-bienvenida");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xl }]} keyboardShouldPersistTaps="handled">
        <IconButton name="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))} testID="register-back-button" />
        <View style={{ gap: spacing.xs }}>
          <Eyebrow>{next === "laser" ? "Depilación láser · Acceso rápido" : next === "diagnostico" ? "Último paso · Valoración de piel" : "Club Montse Jiménez"}</Eyebrow>
          <Display size={34}>Crea tu espacio</Display>
          <Display size={34} italic style={{ color: colors.brand, marginTop: -6 }}>de cuidado</Display>
        </View>
        {quiz?.skin_type ? (
          <View style={styles.quiz} testID="register-quiz-summary">
            <Feather name="check-circle" size={18} color={colors.brand} />
            <Body style={{ flex: 1 }} size={13}>Perfil orientativo listo: <Body size={13} weight="600">piel {labelOf(SKIN_TYPES, quiz.skin_type).toLowerCase()}</Body>. Guardaremos tu rutina personalizada.</Body>
          </View>
        ) : null}
        <Field testID="register-name-input" label="Nombre" value={f.name} onChangeText={set("name")} placeholder="Tu nombre" />
        <Field testID="register-email-input" label="Email" value={f.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" placeholder="tu@email.com" />
        <Field testID="register-password-input" label="Contraseña" value={f.password} onChangeText={set("password")} secureTextEntry placeholder="Mínimo 6 caracteres" />
        <Field testID="register-phone-input" label="Teléfono (opcional)" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" placeholder="600 000 000" />
        <Field testID="register-birthday-input" label="Cumpleaños (para tu regalo)" value={f.birthday} onChangeText={set("birthday")} placeholder="DD/MM/AAAA" keyboardType="numbers-and-punctuation" />
        <Button testID="register-submit-button" title={next === "diagnostico" ? "Crear cuenta y elegir cita" : "Crear mi cuenta"} onPress={submit} loading={busy} />
        <Pressable testID="register-login-link" onPress={() => router.push("/login")} style={{ alignItems: "center", paddingVertical: spacing.sm }}>
          <Body muted>¿Ya tienes cuenta? <Body weight="600" style={{ textDecorationLine: "underline" }}>Entrar</Body></Body>
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  content: { paddingHorizontal: spacing.xl, gap: spacing.lg },
  quiz: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg },
}));
