import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

// Only invoked by an explicit export action. Temporary native file removed after sharing.
export async function exportPrivateJson(data: unknown) {
  const text = JSON.stringify(data, null, 2); const name = "mi-expediente-montse.json";
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error("No puedes exportar archivos desde este dispositivo.");
  const file = new File(Paths.cache, name);
  try { file.create({ overwrite: true }); file.write(text); await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Guardar una copia de mis datos" }); }
  finally { if (file.exists) file.delete(); }
}