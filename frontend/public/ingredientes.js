const byId = id => document.getElementById(id);
const input = byId("label-text");
const status = byId("label-status");
const controls = [byId("take-label"), byId("choose-label")];
const files = [byId("label-camera"), byId("label-file")];
const functions = new Map([
  ["aqua", "Disolvente"], ["water", "Disolvente"], ["glycerin", "Humectante"],
  ["sodium hyaluronate", "Humectante"], ["hyaluronic acid", "Humectante"],
  ["niacinamide", "Acondicionador de la piel"], ["panthenol", "Humectante y acondicionador"],
  ["squalane", "Emoliente"], ["dimethicone", "Emoliente"], ["parfum", "Fragancia"],
  ["fragrance", "Fragancia"], ["limonene", "Componente de fragancia"],
  ["linalool", "Componente de fragancia"], ["phenoxyethanol", "Conservante"],
  ["sodium benzoate", "Conservante"], ["potassium sorbate", "Conservante"],
  ["citric acid", "Regulador de pH"], ["tocopherol", "Antioxidante"],
  ["ascorbic acid", "Antioxidante"], ["xanthan gum", "Espesante"],
  ["caprylic/capric triglyceride", "Emoliente"], ["cetearyl alcohol", "Emoliente y espesante"],
]);

async function readLabel(file) {
  let worker;
  let timeout;
  let expired = false;
  controls.forEach(button => { button.disabled = true; });
  status.textContent = "Preparando el lector de etiquetas…";
  try {
    const read = async () => {
      const { default: { createWorker } } = await import("https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.esm.min.js");
      worker = await createWorker("eng", 1, {
        workerPath: "https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js",
        logger: event => {
          if (!expired && event.status === "recognizing text") status.textContent = "Leyendo la etiqueta…";
        },
      });
      if (expired) { await worker.terminate(); return ""; }
      return (await worker.recognize(file)).data.text.trim();
    };
    const text = await Promise.race([read(), new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error("OCR timeout")), 45000);
    })]);
    if (text.replace(/[^\p{L}]/gu, "").length < 8) throw new Error("Unreadable label");
    const start = text.match(/\b(?:ingredients|ingredientes|inci)\s*[:：]/i);
    input.value = (start ? text.slice(start.index + start[0].length).trim() : text).slice(0, 6000);
    byId("inci-report").hidden = true;
    status.textContent = "Texto leído. Revisa la lista y corrige posibles errores antes de continuar.";
  } catch {
    status.textContent = "No se pudo leer la etiqueta. Prueba con más luz y sin reflejos, o pega la lista.";
  } finally {
    expired = true;
    clearTimeout(timeout);
    if (worker) void worker.terminate().catch(() => {});
    controls.forEach(button => { button.disabled = false; });
  }
}
files.forEach((field, index) => {
  controls[index].addEventListener("click", () => field.click());
  field.addEventListener("change", () => {
    const file = field.files[0];
    field.value = "";
    if (file) void readLabel(file);
  });
});

byId("inci-form").addEventListener("submit", event => {
  event.preventDefault();
  const names = input.value.replace(/^\s*(ingredients|ingredientes|inci)\s*:/i, "")
    .replace(/([^,;\n])\r?\n(?=[^,;\n])/g, "$1 ")
    .split(/[,;•\n]+/).map(name => name.trim().replace(/\.$/, "")).filter(Boolean);
  if (!names.length) {
    status.textContent = "Introduce al menos un ingrediente.";
    return;
  }
  const list = byId("inci-results");
  list.replaceChildren(...names.map(name => {
    const item = document.createElement("li");
    const label = document.createElement("strong");
    label.textContent = name;
    item.append(label, " · " + (functions.get(name.toLowerCase()) ?? "Función sin identificar"));
    return item;
  }));
  byId("inci-report").hidden = false;
  status.textContent = names.length + (names.length === 1 ? " ingrediente en la lista." : " ingredientes en la lista.");
  byId("inci-report").scrollIntoView({ block: "nearest" });
});
