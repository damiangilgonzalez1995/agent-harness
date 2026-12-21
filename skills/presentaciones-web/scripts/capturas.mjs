#!/usr/bin/env node
/**
 * capturas.mjs: recorre la presentación pulsando → y guarda una captura por paso.
 *
 *   node <skill>/scripts/capturas.mjs [dist-single/index.html] [carpeta-capturas] [--movil]
 *
 * Se ejecuta desde la carpeta del deck. La primera vez instala Playwright allí:
 *   npm i -D playwright && npx playwright install chromium
 * Imprime los errores de consola al final ("errores: ninguno" si está limpio).
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const movil = args.includes("--movil");
const [file = "dist-single/index.html", out = "capturas"] = args.filter((a) => !a.startsWith("--"));

let chromium;
try {
  ({ chromium } = createRequire(path.join(process.cwd(), "package.json"))("playwright"));
} catch {
  console.error("Falta Playwright en este proyecto: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const [w, h] = movil ? [390, 844] : [1440, 810];
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto(pathToFileURL(path.resolve(file)).href);
await p.waitForTimeout(1200);

// Avanza hasta la última diapositiva (lee el contador "n / total" del dock)
// y captura además sus pasos finales.
const pos = () =>
  p.evaluate(() => {
    const m = document.body.innerText.match(/(\d+)\s*\/\s*(\d+)/);
    return m ? [+m[1], +m[2]] : [0, 0];
  });
let atEnd = 0;
for (let i = 0; i < 300 && atEnd < 4; i++) {
  await p.screenshot({ path: path.join(out, `${movil ? "m" : "d"}-${String(i).padStart(3, "0")}.png`) });
  const [n, total] = await pos();
  if (total && n >= total) atEnd++;
  await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(900);
}
console.log(`capturas en ${path.resolve(out)}`);
console.log("errores:", errs.length ? errs : "ninguno");
await b.close();
