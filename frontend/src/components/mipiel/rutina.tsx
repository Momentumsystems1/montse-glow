import { View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { MiPiel, RoutineStep, api } from "@/src/api";
import { img, miPielPath } from "@/src/brand";
import { Body, Display, PressableScale } from "@/src/components/ui";
import { useToast } from "@/src/components/toast";
import { useState } from "react";
import { Celebration, Counter, HeroCard } from "@/src/components/fx";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const WD = ["D", "L", "M", "X", "J", "V", "S"];

export function RutinaPanel({ data }: { data: MiPiel }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const r = data.routine;
  const total = r.am.length + r.pm.length;
  const [fire, setFire] = useState(0);

  const toggle = async (id: string) => {
    const key = [miPielPath()];
    const prev = qc.getQueryData<MiPiel>(key);
    const done = r.done.includes(id) ? r.done.filter((x) => x !== id) : [...r.done, id];
    if (prev) qc.setQueryData<MiPiel>(key, { ...prev, routine: { ...prev.routine, done } });
    if (!r.done.includes(id)) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await api("/routine/toggle", { body: { step_id: id, date: r.date } });
      if (done.length === total) {
        toast("Rutina completada. Tu piel te lo agradece.");
        setFire((f) => f + 1);
      }
      qc.invalidateQueries({ queryKey: key });
    } catch (e: any) {
      if (prev) qc.setQueryData(key, prev);
      toast(e.message, "error");
    }
  };

  const Section = ({ title, icon, steps }: { title: string; icon: any; steps: RoutineStep[] }) => (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.secHead}>
        <Feather name={icon} size={18} color={colors.brand} />
        <Display size={20}>{title}</Display>
        <Body size={12} muted style={{ marginLeft: "auto" }}>{steps.filter((s) => r.done.includes(s.id)).length}/{steps.length}</Body>
      </View>
      {steps.map((s, i) => {
        const on = r.done.includes(s.id);
        const p = s.product_id ? data.products[s.product_id] : null;
        return (
          <PressableScale key={s.id} testID={`routine-step-${s.id}`} onPress={() => toggle(s.id)} style={[styles.step, on && styles.stepOn]}>
            <View style={[styles.check, on && styles.checkOn]}>
              {on ? <Feather name="check" size={16} color={colors.onBrandPrimary} /> : <Body size={12} weight="600" muted>{i + 1}</Body>}
            </View>
            <View style={{ flex: 1 }}>
              <Body size={15} weight="600" style={on ? { textDecorationLine: "line-through", color: colors.muted } : undefined}>{s.title}</Body>
              <Body size={12} muted numberOfLines={2}>{s.how}</Body>
              {p ? <Body size={12} weight="600" style={{ color: colors.brand, marginTop: 2 }} numberOfLines={1}>{p.name}</Body> : null}
            </View>
            {p ? (
              <PressableScale testID={`routine-product-${s.id}`} onPress={() => router.push(`/producto/${p.id}`)}>
                <Image source={{ uri: img(p.image) }} style={styles.thumb} contentFit="cover" />
              </PressableScale>
            ) : null}
          </PressableScale>
        );
      })}
    </View>
  );

  return (
    <View style={{ gap: spacing.md }} testID="routine-panel">
      <HeroCard style={styles.streak}>
        <View style={{ gap: 2 }}>
          <Counter size={28} value={r.streak} style={{ color: colors.brandSecondary }} testID="routine-streak" />
          <Body size={12} style={{ color: colors.inverseMuted }}>{r.streak === 1 ? "día seguido" : "días seguidos"}</Body>
        </View>
        <View style={styles.week}>
          {r.week.map((d) => {
            const [y, m, dd] = d.date.split("-").map(Number);
            const full = d.total > 0 && d.done >= d.total;
            return (
              <View key={d.date} style={{ alignItems: "center", gap: 8 }}>
                <View style={[styles.weekDot, d.done > 0 && { borderColor: colors.brandPrimary }, full && { backgroundColor: colors.brandPrimary }]}>
                  {full ? <Feather name="check" size={12} color={colors.onBrandPrimary} /> : null}
                </View>
                <Body size={10} style={{ color: colors.inverseMuted }}>{WD[new Date(y, m - 1, dd).getDay()]}</Body>
              </View>
            );
          })}
        </View>
      </HeroCard>
      <Celebration fire={fire} />
      <Section title="Mañana" icon="sunrise" steps={r.am} />
      <Section title="Noche" icon="moon" steps={r.pm} />
      {!data.profile.skin_type ? (
        <PressableScale testID="routine-quiz-cta" onPress={() => router.push("/diagnostico")} style={styles.cta}>
          <Body size={13} style={{ flex: 1 }}>Esta es una rutina base. <Body size={13} weight="600">Haz tu diagnóstico</Body> para adaptarla a tu piel.</Body>
          <Feather name="arrow-right" size={18} color={colors.onSurface} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  streak: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  week: { flexDirection: "row", gap: spacing.sm },
  weekDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: c.inverseMuted, alignItems: "center", justifyContent: "center" },
  secHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.xs },
  step: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, padding: spacing.sm, borderRadius: radius.lg, ...glassCard(c) },
  stepOn: { backgroundColor: c.brandTertiary, borderColor: c.borderStrong },
  check: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: c.brandPrimary, borderColor: c.brandPrimary },
  thumb: { width: 38, height: 40, borderRadius: radius.sm, backgroundColor: c.surface },
  cta: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: c.borderStrong },
}));
