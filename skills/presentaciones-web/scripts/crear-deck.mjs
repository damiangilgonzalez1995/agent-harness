#!/usr/bin/env node
/**
 * crear-deck.mjs: prepara un proyecto Bolt Slides listo para escribir la presentación.
 *
 *   node <skill>/scripts/crear-deck.mjs <carpeta-nueva> --tema <noche|dia|clasico>
 *   node <skill>/scripts/crear-deck.mjs <carpeta-nueva> --design-md <ruta|slug>
 *   node <skill>/scripts/crear-deck.mjs --temas        (lista los temas, sin red)
 *
 * 1. Clona Bolt Slides (MIT) en la versión probada.
 * 2. Instala dependencias y vite-plugin-singlefile (salida en un solo HTML).
 * 3. Crea vite.single.config.ts y src/vite-env.d.ts (para poder importar las ilustraciones).
 * 4. Aplica el tema en tokens.css, base.css e index.html.
 *
 * --design-md saca colores, radios y fuentes de un DESIGN.md (el del proyecto, o uno de la colección ya
 * bajado con `design-md get <slug>`). Sin bloque `colors:`, o si el texto no se lee, sale con error y no
 * crea nada. No se combina con --tema. El nombre de la marca de origen no llega al deck.
 * Sin --tema ni --design-md usa `noche` y lo avisa: el agente debe preguntar o deducir el tema antes (SKILL.md).
 * `clasico` (crema, verde y serif) solo sale con --tema clasico, si el usuario lo pide.
 * `--oscuro` y `--claro` siguen valiendo como atajos de `noche` y `dia`.
 * Necesita git y Node 18+.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { aplicarTema } from "./aplicar-tema.mjs";
import { resolverDesignMd, temaDesdeDesignMd, valorDesignMd } from "./design-md-tema.mjs";
import { carpetaDe, listarTemas, resolverTema } from "./temas.mjs";

const COMMIT = "53b55bcf365dc2864fac29e7a5594213611142be";
const REPO = "https://github.com/stackblitz/bolt-slides";

const args = process.argv.slice(2);
if (args.includes("--temas")) {
  console.log(listarTemas());
  process.exit(0);
}
const dir = carpetaDe(args);
if (!dir) {
  console.log("Uso: node crear-deck.mjs <carpeta-nueva> --tema <noche|dia|clasico> | --design-md <ruta|slug>   (--temas lista los temas)");
  process.exit(1);
}
let elegido;
let avisosTema = [];
try {
  const designMd = valorDesignMd(args);
  if (designMd === undefined) {
    elegido = resolverTema(args);
  } else {
    if (args.some((a) => a === "--tema" || a.startsWith("--tema=") || a === "--oscuro" || a === "--claro")) {
      throw new Error("--design-md y --tema no se combinan: el tema sale de uno o del otro");
    }
    const { texto, ruta } = resolverDesignMd(designMd);
    const r = temaDesdeDesignMd(texto);
    avisosTema = r.avisos;
    console.log(`Tema calculado desde ${path.relative(process.cwd(), ruta) || ruta}`);
    elegido = { id: "design-md", tema: r.tema, porDefecto: false };
  }
} catch (e) {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
}
const { id: temaId, tema, porDefecto } = elegido;
for (const aviso of avisosTema) console.log(`AVISO: ${aviso}`);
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

// Sin esto, `tsc --noEmit` rechaza `import portada from './ilustraciones/portada.png'` (TS2307).
fs.writeFileSync(path.join(W, "src/vite-env.d.ts"), '/// <reference types="vite/client" />\n');

console.log(`4/4 Aplicando el tema "${temaId}"…`);
aplicarTema(W, tema);

console.log(`\nok → proyecto listo en ${W}`);
console.log("Siguiente: escribir src/App.tsx y compilar con");
console.log("  npx tsc --noEmit && npx vite build --config vite.single.config.ts");
