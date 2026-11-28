// Calendario mensual de citas (tipo Google Calendar, con el estilo de la marca)
import { useState } from "react";
import { View } from "react-native";
import Feather from "@/src/components/icon";
import { Appointment } from "@/src/api";
import { Body, Display, PressableScale, StatusPill, LONG_MONTHS, isoLocal } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function MonthAgenda({ appts }: { appts: Appointment[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const today = isoLocal(new Date());
  const [offset, setOffset] = useState(0);
  const [sel, setSel] = useState(today);
  const base = new Date();
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const lead = (first.getDay() + 6) % 7; // la semana empieza en lunes
  const total = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => isoLocal(new Date(first.getFullYear(), first.getMonth(), i + 1)))];
  while (cells.length % 7) cells.push(null);
  const active = appts.filter((a) => a.status !== "cancelled" && a.status !== "rejected");
  const of = (iso: string) => active.filter((a) => a.date === iso).sort((x, y) => x.start.localeCompare(y.start));
  const tone = (a: Appointment) => (a.status === "pending" ? colors.brandPrimary : a.status === "completed" ? colors.muted : colors.surfaceInverse);
  const day = of(sel);

  return (
    <View style={styles.card} testID="month-agenda">
      <View style={styles.head}>
        <Display size={18} style={{ textTransform: "capitalize" }}>{LONG_MONTHS[first.getMonth()]} {first.getFullYear()}</Display>
        <View style={styles.row}>
          <PressableScale testID="month-today" onPress={() => { setOffset(0); setSel(today); }} style={styles.today}><Body size={12} weight="600">Hoy</Body></PressableScale>
          <PressableScale testID="month-prev" onPress={() => setOffset(offset - 1)} style={styles.nav}><Feather name="chevron-left" size={16} color={colors.onSurface} /></PressableScale>
          <PressableScale testID="month-next" onPress={() => setOffset(offset + 1)} style={styles.nav}><Feather name="chevron-right" size={16} color={colors.onSurface} /></PressableScale>
        </View>
      </View>
      <View style={styles.week}>{["L", "M", "X", "J", "V", "S", "D"].map((d) => <Body key={d} size={11} muted style={styles.wd}>{d}</Body>)}</View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={styles.week}>
          {cells.slice(r * 7, r * 7 + 7).map((iso, i) => {
            if (!iso) return <View key={i} style={styles.cell} />;
            const ev = of(iso);
            const on = iso === sel;
            return (
              <PressableScale key={iso} testID={`month-day-${iso}`} onPress={() => setSel(iso)} style={[styles.cell, on && styles.cellOn]}>
                <View style={[styles.num, iso === today && styles.numToday]}><Body size={12} weight={iso === today ? "700" : "500"} style={{ color: iso === today ? colors.onSurfaceInverse : colors.onSurface }}>{Number(iso.slice(8))}</Body></View>
                {ev.slice(0, 1).map((a) => <View key={a.id} style={[styles.ev, { backgroundColor: tone(a) }]}><Body size={8} weight="700" numberOfLines={1} style={{ color: a.status === "pending" ? colors.onBrandPrimary : colors.onSurfaceInverse }}>{a.start}</Body></View>)}
                {ev.length > 1 ? <Body size={8} muted>+{ev.length - 1}</Body> : null}
              </PressableScale>
            );
          })}
        </View>
      ))}
      <View style={styles.dayList}>
        {day.length === 0 ? <Body size={12} muted testID="month-day-empty">Sin citas este día.</Body> : null}
        {day.map((a) => (
          <View key={a.id} style={styles.dayRow} testID={`month-event-${a.id}`}>
            <View style={[styles.bar, { backgroundColor: tone(a) }]} />
            <View style={{ flex: 1 }}>
              <Body size={13} weight="600" numberOfLines={1}>{a.service_name}</Body>
              <Body size={12} muted>{a.start}–{a.end} · con {a.staff_name}</Body>
            </View>
            <StatusPill status={a.status} />
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  head: { flexDirection: "row", flexWrap: "wrap", gap: 4, alignItems: "center", justifyContent: "space-between", marginBottom: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  today: { height: 44, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.borderStrong, justifyContent: "center" },
  nav: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
  week: { flexDirection: "row" },
  wd: { flex: 1, textAlign: "center" },
  cell: { flex: 1, minHeight: 44, alignItems: "center", gap: 2, paddingVertical: 3, borderTopWidth: 1, borderTopColor: c.divider, borderRadius: radius.sm },
  cellOn: { backgroundColor: c.brandTertiary, borderTopColor: c.brand },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  numToday: { backgroundColor: c.surfaceInverse },
  ev: { alignSelf: "stretch", marginHorizontal: 2, borderRadius: 4, paddingHorizontal: 3, alignItems: "center" },
  dayList: { borderTopWidth: 1, borderTopColor: c.divider, paddingTop: spacing.sm, gap: spacing.sm },
  dayRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44 },
  bar: { width: 4, alignSelf: "stretch", borderRadius: 2 },
}));
