import { View } from "react-native";
import Feather from "@/src/components/icon";
import { Body, Display, PressableScale, LONG_MONTHS } from "@/src/components/ui";
import { glassCard, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export type Availability = Record<string, { count: number; optimal: boolean }>;
const WD = ["L", "M", "X", "J", "V", "S", "D"];
const pad = (n: number) => String(n).padStart(2, "0");

export function MonthCalendar({ year, month, onMonth, avail, selected, onSelect, loading, minMonth }: {
  year: number; month: number; onMonth: (y: number, m: number) => void; avail: Availability; selected: string | null; onSelect: (iso: string) => void; loading?: boolean; minMonth: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const first = (new Date(year, month - 1, 1).getDay() + 6) % 7; // lunes = 0
  const days = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const canPrev = `${year}-${pad(month)}` > minMonth;
  const shift = (d: number) => {
    const nm = new Date(year, month - 1 + d, 1);
    onMonth(nm.getFullYear(), nm.getMonth() + 1);
  };

  return (
    <View style={styles.wrap} testID="booking-calendar">
      <View style={styles.head}>
        <PressableScale testID="calendar-prev-month" onPress={() => shift(-1)} disabled={!canPrev} style={[styles.nav, !canPrev && { opacity: 0.3 }]}>
          <Feather name="chevron-left" size={20} color={colors.onSurface} />
        </PressableScale>
        <Display size={18} testID="calendar-month-label">{LONG_MONTHS[month - 1][0].toUpperCase() + LONG_MONTHS[month - 1].slice(1)} {year}</Display>
        <PressableScale testID="calendar-next-month" onPress={() => shift(1)} style={styles.nav}>
          <Feather name="chevron-right" size={20} color={colors.onSurface} />
        </PressableScale>
      </View>
      <View style={styles.row}>
        {WD.map((d) => <View key={d} style={styles.cell}><Body size={11} weight="600" muted>{d}</Body></View>)}
      </View>
      <View style={[styles.grid, loading && { opacity: 0.4 }]}>
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={styles.cell} />;
          const iso = `${year}-${pad(month)}-${pad(d)}`;
          const a = avail[iso];
          const sel = selected === iso;
          return (
            <View key={iso} style={styles.cell}>
              <PressableScale testID={`calendar-day-${iso}`} disabled={!a} onPress={() => onSelect(iso)} style={[styles.day, sel && styles.daySel, !sel && a?.optimal && styles.dayOpt]}>
                <Body size={13} weight={a ? "600" : "400"} style={{ color: sel ? colors.onSurfaceInverse : a ? colors.onSurface : colors.disabled }}>{d}</Body>
                {a ? <View style={[styles.dot, { backgroundColor: sel ? colors.brandSecondary : a.optimal ? colors.brandPrimary : colors.muted }]} /> : null}
              </PressableScale>
            </View>
          );
        })}
      </View>
      <View style={styles.legend}>
        <View style={styles.legItem}><View style={[styles.dot, { backgroundColor: colors.brandPrimary }]} /><Body size={11} muted>Con huecos recomendados</Body></View>
        <View style={styles.legItem}><View style={[styles.dot, { backgroundColor: colors.muted }]} /><Body size={11} muted>Disponible</Body></View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { ...glassCard(c), borderRadius: radius.lg, padding: spacing.md, gap: 4 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nav: { width: 44, height: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, alignItems: "center", paddingVertical: 2 },
  day: { width: "100%", height: 44, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", gap: 2 },
  dayOpt: { backgroundColor: c.brandTertiary },
  daySel: { backgroundColor: c.surfaceInverse },
  dot: { width: 5, height: 5, borderRadius: 3 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, justifyContent: "center", marginTop: spacing.xs },
  legItem: { flexDirection: "row", alignItems: "center", gap: 6 },
}));
