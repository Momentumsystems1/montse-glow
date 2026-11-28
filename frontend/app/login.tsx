import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useAuth } from "@/src/auth";
import { HERO } from "@/src/brand";
import { Body, Button, Display, Field, IconButton, Logo } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, spacing, useTheme } from "@/src/theme";

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email || !password) return toast("Introduce tu email y contraseña", "error");
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      router.replace(u.role === "admin" ? "/admin" : "/(tabs)");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Image source={{ uri: HERO }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ left: "49%", top: "40%" }} transition={400} />
          <LinearGradient colors={[colors.surface, colors.veil, colors.veil, colors.surface]} locations={[0, 0.4, 0.6, 1]} style={StyleSheet.absoluteFill} />
          <View style={[styles.heroTop, { paddingTop: insets.top + spacing.sm }]}>
            <IconButton name="arrow-left" testID="login-back-button" onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))} />
            <Logo width={150} />
            <View style={{ width: 44 }} />
          </View>
        </View>
        <View style={styles.form}>
          <View>
            <Display size={34}>Bienvenida</Display>
            <Display size={34} italic style={{ color: colors.brand, marginTop: -6 }}>de nuevo</Display>
          </View>
          <Field testID="login-email-input" label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="tu@email.com" />
          <Field testID="login-password-input" label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••" onSubmitEditing={submit} />
          <Button testID="login-submit-button" title="Entrar" onPress={submit} loading={busy} />
          <Pressable testID="go-register-link" onPress={() => router.push("/onboarding")} style={styles.link}>
            <Body muted>
              ¿Primera vez? <Body weight="600" style={{ textDecorationLine: "underline" }}>Crea tu espacio y recibe 50 puntos</Body>
            </Body>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  hero: { height: 340, backgroundColor: c.surface },
  heroTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", paddingHorizontal: spacing.xl },
  form: { paddingHorizontal: spacing.xl, gap: spacing.lg },
  link: { alignItems: "center", paddingVertical: spacing.md },
}));
