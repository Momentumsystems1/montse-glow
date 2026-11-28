import { useEffect, useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useQueryClient } from "@tanstack/react-query";
import { MiPiel, Tip, api } from "@/src/api";
import { useApi } from "@/src/use-api";
import { img, miPielPath } from "@/src/brand";
import { Body, Button, Display, Eyebrow, PressableScale, eur } from "@/src/components/ui";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function ConsejosPanel({ data }: { data: MiPiel }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const tips = useApi<Tip[]>("/tips");
  const [open, setOpen] = useState<string | null>(data.advice[0]?.id ?? null);
  const unread = data.unread_advice;

  // Marca como leídos al entrar; el distintivo "Nuevo" se mantiene hasta salir.
  useEffect(() => {
    if (!unread) return;
    api("/advice/read", { method: "POST" }).catch(() => {});
    return () => {
      qc.invalidateQueries({ queryKey: [miPielPath()] });
    };
  }, [unread, qc]);

  return (
    <View style={{ gap: spacing.lg }} testID="advice-panel">
      <View style={styles.cta}>
        <View style={{ flex: 1, gap: 2 }}>
          <Display size={24}>¿Una duda sobre tu piel?</Display>
          <Body size={13} muted>Pregunta a Ona. Montse revisa cada respuesta.</Body>
        </View>
        <Button testID="advice-new-button" title="Hablar con Ona" onPress={() => router.push("/asesora")} style={{ minHeight: 46, paddingHorizontal: spacing.lg }} />
      </View>

      <Eyebrow>Recomendaciones para ti</Eyebrow>
      {data.advice.length === 0 ? (
        <View style={styles.empty} testID="advice-empty">
          <Feather name="inbox" size={24} color={colors.brand} />
          <Body muted style={{ textAlign: "center" }}>Aquí guardaremos cada consejo personal que Montse apruebe para ti.</Body>
        </View>
      ) : null}
      {data.advice.map((a) => {
        const isOpen = open === a.id;
        const prods = a.products.map((id) => data.products[id]).filter(Boolean);
        return (
          <PressableScale key={a.id} testID={`advice-card-${a.id}`} onPress={() => setOpen(isOpen ? null : a.id)} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.verified}>
                <Feather name="check-circle" size={13} color={colors.success} />
                <Body size={11} weight="700" style={{ color: colors.success, letterSpacing: 0.8 }}>VERIFICADO POR {String(a.approved_by || "Montse").split(" ")[0].toUpperCase()}</Body>
              </View>
              {!a.read ? <View style={styles.new}><Body size={10} weight="700" style={{ color: colors.onBrandPrimary }}>NUEVO</Body></View> : <Body size={12} muted>{a.approved_at.slice(8, 10)}/{a.approved_at.slice(5, 7)}</Body>}
            </View>
            {a.question ? <Display size={20} italic numberOfLines={isOpen ? undefined : 1}>«{a.question}»</Display> : null}
            <Body numberOfLines={isOpen ? undefined : 3} style={{ lineHeight: 22 }}>{a.content}</Body>
            {isOpen && prods.length > 0 ? (
              <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                {prods.map((p) => (
                  <PressableScale key={p.id} testID={`advice-product-${p.id}`} onPress={() => router.push(`/producto/${p.id}`)} style={styles.prod}>
                    <Image source={{ uri: img(p.image) }} style={styles.prodImg} contentFit="cover" />
                    <View style={{ flex: 1 }}>
                      <Body weight="600" numberOfLines={1}>{p.name}</Body>
                      <Body size={12} muted>{eur(p.price)}</Body>
                    </View>
                    <Feather name="chevron-right" size={18} color={colors.muted} />
                  </PressableScale>
                ))}
              </View>
            ) : null}
            <Body size={12} weight="600" style={{ textDecorationLine: "underline" }}>{isOpen ? "Ver menos" : "Leer completo"}</Body>
          </PressableScale>
        );
      })}

      <Eyebrow style={{ marginTop: spacing.md }}>Consejos del centro</Eyebrow>
      {(tips.data || []).map((t) => (
        <View key={t.id} style={styles.tip} testID={`mi-piel-tip-${t.id}`}>
          <Body size={11} weight="600" muted style={{ letterSpacing: 1 }}>{t.category.toUpperCase()}</Body>
          <Display size={20}>{t.title}</Display>
          <Body muted size={13}>{t.body}</Body>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  cta: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.brandTertiary, borderRadius: 24, padding: spacing.xl },
  empty: { alignItems: "center", gap: spacing.md, padding: spacing.xl, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  verified: { flexDirection: "row", alignItems: "center", gap: 6 },
  new: { backgroundColor: c.brandPrimary, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  prod: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: c.surface, borderRadius: radius.md, padding: spacing.sm },
  prodImg: { width: 48, height: 56, borderRadius: radius.sm },
  tip: { borderBottomWidth: 1, borderBottomColor: c.divider, paddingBottom: spacing.lg, gap: 4 },
}));
