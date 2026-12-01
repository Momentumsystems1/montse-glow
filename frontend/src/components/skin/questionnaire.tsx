import { View } from "react-native";
import { Body, Chip } from "@/src/components/ui";
import { glassCard, makeStyles, radius } from "@/src/theme";

const QUESTIONS = [
  { key: "after_cleanse", label: "¿Cómo sientes la piel después de limpiarla?", options: ["Tirante", "Confortable", "Brillos en zona T", "Brillos generales"] },
  { key: "reactivity", label: "¿Sueles notar molestias al usar productos?", options: ["Casi nunca", "A veces", "Con frecuencia"] },
  { key: "priorities", label: "¿En qué te gustaría que Montse se fijara?", options: ["Imperfecciones", "Rojeces", "Manchas y tono", "Líneas visibles", "Textura", "Brillos", "Cuidado general"] },
  { key: "routine", label: "¿Cómo es tu rutina actual?", options: ["Básica", "Varios productos", "No tengo rutina"] },
];
export type Answers = { after_cleanse: string; reactivity: string; priorities: string[]; routine: string };
export const EMPTY_ANSWERS: Answers = { after_cleanse: "", reactivity: "", priorities: [], routine: "" };
export function Questionnaire({ value, onChange }: { value: Answers; onChange: (v: Answers) => void }) {
  const s = useStyles();
  return <View style={s.list} testID="skin-questionnaire">
    <Body testID="skin-answers-notice" size={13} muted>Tu experiencia completa lo que una foto no puede mostrar. Estas respuestas se identificarán como información que tú nos has contado.</Body>
    {QUESTIONS.map((q, i) => <View key={q.key} style={s.panel}>
      <Body testID={`skin-question-${q.key}`} weight="600" size={15}>{String(i + 1).padStart(2, "0")} · {q.label}</Body>
      <View style={s.choices}>{q.options.map((option, index) => {
        const selected = q.key === "priorities" ? value.priorities.includes(option) : value[q.key as keyof Answers] === option;
        return <Chip testID={`skin-answer-${q.key}-${index}`} key={option} label={option} selected={selected} onPress={() => onChange({ ...value, [q.key]: q.key === "priorities" ? selected ? value.priorities.filter(x => x !== option) : [...value.priorities, option] : option })} />;
      })}</View>
    </View>)}
  </View>;
}
const useStyles = makeStyles(c => ({ list: { gap: 16 }, panel: { ...glassCard(c), padding: 16, borderRadius: radius.lg, gap: 16 }, choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 } }));