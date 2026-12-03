// Arma KIT-COMPLETO.md: el LEEME y todos los archivos del kit en un solo archivo, para adjuntarlo a Claude de una vez.
// Uso (desde esta carpeta o desde cualquier lado):  node docs/kit-tendencias/armar-completo.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const FILES = [
  ["servidor/tendencias.ts", "ts"], ["servidor/competencia.ts", "ts"], ["servidor/index.ts", "ts"], ["servidor/tablas.sql", "sql"],
  ["pantalla/kit-ui.js", "js"], ["pantalla/estilos.css", "css"], ["pantalla/demo.html", "html"], ["pantalla/datos-ejemplo.js", "js"],
];
let out = readFileSync(join(DIR, "LEEME.md"), "utf8").trimEnd();
out += "\n\n---\n\n# Archivos del kit\n\nCada archivo va completo, con su ruta dentro de la carpeta `kit-tendencias/`. Copiarlos tal cual.\n";
for (const [f, lang] of FILES) out += `\n## \`${f}\`\n\n\`\`\`\`${lang}\n${readFileSync(join(DIR, f), "utf8").trimEnd()}\n\`\`\`\`\n`;
writeFileSync(join(DIR, "KIT-COMPLETO.md"), out);
console.log(`KIT-COMPLETO.md: ${FILES.length} archivos, ${out.split("\n").length} líneas, ${Math.round(out.length / 1024)} KB`);
