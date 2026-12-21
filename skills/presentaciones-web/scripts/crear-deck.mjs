#!/usr/bin/env node
/**
 * crear-deck.mjs: prepara un proyecto Bolt Slides listo para escribir la presentación.
 *
 *   node <skill>/scripts/crear-deck.mjs <carpeta-nueva> [--oscuro]
 *
 * 1. Clona Bolt Slides (MIT) en la versión probada.
 * 2. Instala dependencias y vite-plugin-singlefile (salida en un solo HTML).
 * 3. Crea vite.single.config.ts.
 * 4. Aplica el estilo por defecto (crema, verde y serif) o, con --oscuro, uno nocturno.
 * Necesita git y Node 18+.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const COMMIT = "53b55bcf365dc2864fac29e7a5594213611142be";
const REPO = "https://github.com/stackblitz/bolt-slides";

const args = process.argv.slice(2);
const dark = args.includes("--oscuro");
const dir = args.find((a) => !a.startsWith("--"));
if (!dir) {
  console.log("Uso: node crear-deck.mjs <carpeta-nueva> [--oscuro]");
  process.exit(1);
}
const W = path.resolve(dir);
if (fs.existsSync(W) && fs.readdirSync(W).length) {
  console.error(`ERROR: ${W} ya existe y no está vacía.`);
  process.exit(1);
}
const run = (cmd, cwd = W) => execSync(cmd, { cwd, stdio: "inherit" });

console.log("1/4 Clonando Bolt Slides…");
run(`git clone --quiet ${REPO} "${W}"`, process.cwd());
run(`git -c advice.detachedHead=false checkout --quiet ${COMMIT}`);
fs.rmSync(path.join(W, ".git"), { recursive: true, force: true });

console.log("2/4 Instalando dependencias…");
run("npm install --silent --no-fund --no-audit");
run("npm install -D vite-plugin-singlefile@2 --silent --no-fund --no-audit");

console.log("3/4 Configuración de un solo archivo…");
fs.writeFileSync(
  path.join(W, "vite.single.config.ts"),
  `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({ plugins: [react(), viteSingleFile()], build: { outDir: 'dist-single' } });
`,
);

console.log("4/4 Aplicando estilo…");
const LIGHT = {
  bg: "#F9F7F3", "bg-grad-1": "rgba(80, 114, 85, 0.10)", "bg-grad-2": "rgba(186, 171, 148, 0.16)",
  surface: "rgba(5, 6, 9, 0.035)", "surface-2": "#F1ECE3", fg: "#050609", "fg-muted": "#2B2C2F", "fg-faint": "#8E7E66",
  hair: "rgba(5, 6, 9, 0.12)", "hair-2": "rgba(5, 6, 9, 0.07)", primary: "#507255",
  accent: "linear-gradient(115deg, #3A5440 0%, #507255 100%)", "accent-ink": "#F9F7F3",
  shadow: "0 30px 70px -45px rgba(5, 6, 9, 0.35)", glow: "0 20px 60px -40px rgba(80, 114, 85, 0.35)",
  grain: "0.02", vignette: "rgba(0, 0, 0, 0.04)",
};
const DARK = {
  bg: "#04050b", "bg-grad-1": "rgba(120, 90, 255, 0.16)", "bg-grad-2": "rgba(255, 196, 61, 0.10)",
  surface: "rgba(255, 255, 255, 0.045)", "surface-2": "#10121d", fg: "#f3f1ea", "fg-muted": "#b9bccb", "fg-faint": "#8a8fa6",
  hair: "rgba(255, 255, 255, 0.14)", "hair-2": "rgba(255, 255, 255, 0.07)", primary: "#ffcf3f",
  accent: "linear-gradient(100deg, #ffe27a 0%, #ffb830 45%, #ff7ad9 100%)", "accent-ink": "#120d00",
  shadow: "0 30px 80px -40px rgba(0, 0, 0, 0.9)", glow: "0 0 60px -10px rgba(255, 207, 63, 0.45)",
  grain: "0.05", vignette: "rgba(0, 0, 0, 0.55)",
};
const C = dark ? DARK : LIGHT;
const root = `:root {
${Object.entries(C).map(([k, v]) => `  --${k}: ${v};`).join("\n")}
  --radius: 10px;
  --radius-sm: 6px;
  --radius-lg: 14px;
  --font-head: 'Cormorant Garamond', Georgia, serif;
  --font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
  --dur: 0.4s;
  --ease: cubic-bezier(0.32, 0.72, 0, 1);
  --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
  --gutter: clamp(28px, 6vw, 120px);
  --gutter-y: clamp(40px, 8vh, 96px);
}`;
const tokens = path.join(W, "src/styles/tokens.css");
fs.writeFileSync(tokens, fs.readFileSync(tokens, "utf8").replace(/:root \{[\s\S]*?\n\}/, root));

const base = path.join(W, "src/styles/base.css");
let b = fs.readFileSync(base, "utf8").split("\n");
b[0] = "@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');";
b = b.join("\n").replace(/color-scheme:\s*(dark|light);/, `color-scheme: ${dark ? "dark" : "light"};`);
fs.writeFileSync(base, b);

const html = path.join(W, "index.html");
fs.writeFileSync(
  html,
  fs.readFileSync(html, "utf8")
    .replace(/<html lang="[^"]*">/, '<html lang="es">')
    .replace(/<meta name="theme-color" content="[^"]*"/, `<meta name="theme-color" content="${C.bg}"`),
);

console.log(`\nok → proyecto listo en ${W}`);
console.log("Siguiente: escribir src/App.tsx y compilar con");
console.log("  npx tsc --noEmit && npx vite build --config vite.single.config.ts");
