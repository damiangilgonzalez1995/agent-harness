#!/usr/bin/env node
/**
 * capturas.mjs: recorre la presentación pulsando → y guarda una captura por paso. Además comprueba
 * el fondo animado, el contraste del texto sobre él y que no queden restos del ejemplo del motor.
 *
 *   node <skill>/scripts/capturas.mjs [dist-single/index.html] [carpeta-capturas] [--movil] [--sin-fondo]
 *
 * Se ejecuta desde la carpeta del deck. La primera vez instala Playwright allí:
 *   npm i -D playwright && npx playwright install chromium
 *
 * Imprime al final `errores:`, `imágenes rotas:`, `fondo:`, `fondo con reduced-motion:`, `contraste sobre
 * el fondo:` y `restos de la demo:`. Sale con código 1 si falla el fondo, el contraste, hay restos de la
 * demo o alguna imagen no carga (una ilustración en public/ no entra en el HTML único).
 * Los errores de consola solo se listan: sin red, las fuentes de Google fallan y no es culpa del deck.
 * `--sin-fondo` salta la comprobación del fondo (el usuario no lo quiere); `--movil` solo captura.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { MARCA_FONDO, contrasteSobreFondo, imagenesRotas, restosDemo, veredictoFondo } from "./fondo.mjs";
import { FONDO_ALFA_MAX } from "./temas.mjs";

const args = process.argv.slice(2);
const movil = args.includes("--movil");
const sinFondo = args.includes("--sin-fondo");
const [file = "dist-single/index.html", out = "capturas"] = args.filter((a) => !a.startsWith("--"));

let chromium;
try {
  ({ chromium } = createRequire(path.join(process.cwd(), "package.json"))("playwright"));
} catch {
  console.error("Falta Playwright en este proyecto: npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const [w, h] = movil ? [390, 844] : [1440, 810];
const url = pathToFileURL(path.resolve(file)).href;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto(url);
await p.waitForTimeout(1200);

// Avanza hasta la última diapositiva (lee el contador "n / total" del dock)
// y captura además sus pasos finales.
const pos = () =>
  p.evaluate(() => {
    const m = document.body.innerText.match(/(\d+)\s*\/\s*(\d+)/);
    return m ? [+m[1], +m[2]] : [0, 0];
  });
let textoTotal = "";
let atEnd = 0;
for (let i = 0; i < 300 && atEnd < 4; i++) {
  await p.screenshot({ path: path.join(out, `${movil ? "m" : "d"}-${String(i).padStart(3, "0")}.png`) });
  textoTotal += "\n" + (await p.evaluate(() => document.body.innerText));
  const [n, total] = await pos();
  if (total && n >= total) atEnd++;
  await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(900);
}
const titulo = await p.title();
console.log(`capturas en ${path.resolve(out)}`);
console.log("errores:", errs.length ? errs : "ninguno");

let fallo = false;

// Imágenes que no cargan: con el HTML abierto desde un fichero, lo de public/ no existe.
const rotas = imagenesRotas(
  await p.evaluate(() => [...document.images].map((i) => ({ src: i.currentSrc || i.src, completa: i.complete, ancho: i.naturalWidth }))),
);
console.log("imágenes rotas:", rotas.length ? rotas : "ninguna");
if (rotas.length) {
  console.log("  PROBLEMA: las ilustraciones van en src/ilustraciones/ y se importan desde el código (public/ no entra en el HTML único)");
  fallo = true;
}

const restos = restosDemo(textoTotal, titulo);
console.log("restos de la demo:", restos.length ? restos : "ninguno");
if (restos.length) fallo = true;

// El fondo: se mide solo, con el deck oculto para ver únicamente lo que hay detrás.
if (!movil && !sinFondo) {
  await p.goto(url);
  await p.waitForTimeout(1200);
  const fondo = await p.evaluate((marca) => {
    const el = document.querySelector(`[${marca}]`);
    if (!el) return { hay: false };
    const cs = getComputedStyle(document.documentElement);
    const tokens = Object.fromEntries(["bg", "primary", "fg", "fg-muted", "fg-faint"].map((k) => [k, cs.getPropertyValue(`--${k}`).trim()]));
    return { hay: true, nombre: el.getAttribute(marca), alfa: el.getAttribute("data-alfa-max"), tokens };
  }, MARCA_FONDO);

  const soloFondo = { content: ".deck{visibility:hidden !important}" };
  const par = async (pagina) => {
    await pagina.addStyleTag(soloFondo);
    const a = await pagina.screenshot();
    await pagina.waitForTimeout(2000);
    return [a, await pagina.screenshot()];
  };

  let normal;
  let reducido;
  if (fondo.hay) {
    normal = await par(p);
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
    const q = await ctx.newPage();
    await q.goto(url);
    await q.waitForTimeout(1200);
    reducido = await par(q);
    await ctx.close();
  }
  const v = veredictoFondo({ hay: fondo.hay, normal, reducido });
  console.log("fondo:", fondo.hay ? `${fondo.nombre} (alfa máx ${fondo.alfa ?? "sin declarar"})` : "NO HAY");
  if (fondo.hay) console.log("fondo con reduced-motion:", reducido && v.problemas.every((x) => !x.includes("SIGUE")) ? "quieto" : "SE MUEVE");
  for (const prob of v.problemas) console.log("  PROBLEMA:", prob);
  if (!v.ok) fallo = true;

  if (fondo.hay) {
    const alfa = fondo.alfa ? Number(fondo.alfa) : NaN;
    if (!Number.isFinite(alfa) || alfa > FONDO_ALFA_MAX) {
      console.log(`  PROBLEMA: data-alfa-max debe declararse y ser <= ${FONDO_ALFA_MAX} (es ${fondo.alfa ?? "ausente"})`);
      fallo = true;
    }
    const c = contrasteSobreFondo(fondo.tokens, Number.isFinite(alfa) ? alfa : FONDO_ALFA_MAX);
    const medidas = c.medidas.map((m) => `${m.rol} ${m.ratio.toFixed(1)}`).join(", ");
    console.log("contraste sobre el fondo:", c.ok ? `ok (${medidas})` : c.noMedido.length ? `NO MEDIDO: ${c.noMedido.join(", ")} no son #rrggbb en :root` : `FALLA (${c.fallos.map((m) => `${m.rol} ${m.ratio.toFixed(1)} < ${m.min}`).join(", ")})`);
    if (!c.ok) fallo = true;
  }
}

await b.close();
if (fallo) process.exitCode = 1;
