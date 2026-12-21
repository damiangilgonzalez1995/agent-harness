#!/usr/bin/env node
/**
 * crear-deck.mjs: prepara un proyecto Bolt Slides listo para escribir la presentación.
 *
 *   node <skill>/scripts/crear-deck.mjs <carpeta-nueva> --tema <noche|dia|clasico>
 *   node <skill>/scripts/crear-deck.mjs --temas        (lista los temas, sin red)
 *
 * 1. Clona Bolt Slides (MIT) en la versión probada.
 * 2. Instala dependencias y vite-plugin-singlefile (salida en un solo HTML).
 * 3. Crea vite.single.config.ts.
 * 4. Aplica el tema en tokens.css, base.css e index.html.
 *
 * Sin --tema usa `noche` y lo avisa: el agente debe preguntar o deducir el tema antes (SKILL.md).
 * `clasico` (crema, verde y serif) solo sale con --tema clasico, si el usuario lo pide.
 * `--oscuro` y `--claro` siguen valiendo como atajos de `noche` y `dia`.
 * Necesita git y Node 18+.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { carpetaDe, listarTemas, resolverTema, tokensCss } from "./temas.mjs";

const COMMIT = "53b55bcf365dc2864fac29e7a5594213611142be";
const REPO = "https://github.com/stackblitz/bolt-slides";

const args = process.argv.slice(2);
if (args.includes("--temas")) {
  console.log(listarTemas());
  process.exit(0);
}
const dir = carpetaDe(args);
if (!dir) {
  console.log("Uso: node crear-deck.mjs <carpeta-nueva> --tema <noche|dia|clasico>   (--temas lista los temas)");
  process.exit(1);
}
let elegido;
try {
  elegido = resolverTema(args);
} catch (e) {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
}
const { id: temaId, tema, porDefecto } = elegido;
if (porDefecto) {
  console.log(`AVISO: sin --tema se usa "${temaId}". Antes de ejecutar esto hay que preguntar el estilo al usuario o sacarlo de su marca.`);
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

console.log(`4/4 Aplicando el tema "${temaId}"…`);
const tokens = path.join(W, "src/styles/tokens.css");
fs.writeFileSync(tokens, fs.readFileSync(tokens, "utf8").replace(/:root \{[\s\S]*?\n\}/, tokensCss(tema)));

const base = path.join(W, "src/styles/base.css");
let b = fs.readFileSync(base, "utf8").split("\n");
b[0] = `@import url('${tema.fuentes.importUrl}');`;
b = b.join("\n").replace(/color-scheme:\s*(dark|light);/, `color-scheme: ${tema.esquema};`);
fs.writeFileSync(base, b);

const html = path.join(W, "index.html");
fs.writeFileSync(
  html,
  fs.readFileSync(html, "utf8")
    .replace(/<html lang="[^"]*">/, '<html lang="es">')
    .replace(/<meta name="theme-color" content="[^"]*"/, `<meta name="theme-color" content="${tema.tokens.bg}"`),
);

console.log(`\nok → proyecto listo en ${W}`);
console.log("Siguiente: escribir src/App.tsx y compilar con");
console.log("  npx tsc --noEmit && npx vite build --config vite.single.config.ts");
