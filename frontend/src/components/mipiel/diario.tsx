import { View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@react-native-vector-icons/feather";
import { useQueryClient } from "@tanstack/react-query";
import { MiPiel, api, fileUrl } from "@/src/api";
import { miPielPath } from "@/src/brand";
import { Body, Button, Display, PressableScale, fmtDate } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { makeStyles, radius, spacing, useTheme } from "@/src/theme";

export const FEELINGS = ["Tirante", "Apagada", "Normal", "Confortable", "Radiante"];

export function DiarioPanel({ data }: { data: MiPiel }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const colW = (Math.min(width, 600) - spacing.xl * 2 - spacing.md) / 2;

  const remove = async (id: string) => {
    try {
      await api(`/diary/${id}`, { method: "DELETE" });
      qc.invalidateQueries({ queryKey: [miPielPath()] });
      toast("Entrada eliminada");
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  return (
    <View style={{ gap: spacing.lg }} testID="diary-panel">
      <View style={styles.intro}>
        <View style={{ flex: 1 }}>
          <Display size={24}>Mi diario de piel</Display>
          <Body size={13} muted>Guarda una foto cada semana y observa tu evolución.</Body>
        </View>
      </View>
      <Button testID="diary-add-button" title="Añadir entrada" icon="camera" onPress={() => router.push("/diario-nuevo")} />
      {data.diary.length === 0 ? (
        <View style={styles.empty} testID="diary-empty">
          <View style={styles.emptyIcon}><Feather name="image" size={24} color={colors.brand} /></View>
          <Body muted style={{ textAlign: "center" }}>Aún no hay entradas. Tu primera foto será el punto de partida de tu evolución.</Body>
        </View>
      ) : (
        <View style={styles.grid}>
          {data.diary.map((e) => (
            <View key={e.id} style={[styles.card, { width: colW }]} testID={`diary-entry-${e.id}`}>
              {e.photo_path ? (
                <Image source={{ uri: fileUrl(e.photo_path) }} style={{ width: colW, height: colW * 1.3 }} contentFit="cover" transition={300} />
              ) : (
                <View style={[styles.noPhoto, { height: colW * 0.6 }]}><Feather name="edit-3" size={20} color={colors.brand} /></View>
              )}
              <View style={{ padding: spacing.md, gap: 2 }}>
                <View style={styles.rowBetween}>
                  <Body size={12} weight="600">{fmtDate(e.date)}</Body>
                  <PressableScale testID={`diary-delete-${e.id}`} onPress={() => remove(e.id)} style={styles.del}>
                    <Feather name="trash-2" size={14} color={colors.muted} />
                  </PressableScale>
                </View>
                {e.feeling ? <Body size={12} style={{ color: colors.brand }} weight="600">{FEELINGS[e.feeling - 1]}</Body> : null}
                {e.source === "consulta" ? <Body size={11} muted>Enviada a tu asesora</Body> : null}
                {e.note ? <Body size={12} muted numberOfLines={3}>{e.note}</Body> : null}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  intro: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  empty: { alignItems: "center", gap: spacing.md, padding: spacing.xl, backgroundColor: c.surfaceSecondary, borderRadius: radius.lg },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, overflow: "hidden" },
  noPhoto: { alignItems: "center", justifyContent: "center", backgroundColor: c.brandTertiary },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  del: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
}));
