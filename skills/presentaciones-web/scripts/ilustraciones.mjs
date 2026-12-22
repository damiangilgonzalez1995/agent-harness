#!/usr/bin/env node
/**
 * ilustraciones.mjs: con qué se generan las ilustraciones de un deck, y el prompt base con los colores
 * del tema. No genera nada ni llama a ninguna API: decide y prepara.
 *
 *   node <skill>/scripts/ilustraciones.mjs via
 *   node <skill>/scripts/ilustraciones.mjs prompt "<sujeto>" (--tema <nombre> | --design-md <ruta|slug>) [--fondo transparente|tema]
 *
 * via     mira qué hay y devuelve un JSON con la vía:
 *           nano-banana  la skill está instalada y hay GEMINI_API_KEY (entorno o .env del proyecto)
 *           replicate    hay REPLICATE_API_TOKEN: la skill replicate-images con google/nano-banana-2
 *           ninguna      no hay clave que sirva: el deck sale SIN ilustraciones generadas y se dice
 *         Sale con 0 también con `ninguna`: no es un fallo. Solo comprueba si las claves existen; no las
 *         lee ni las imprime, y nunca hay que pedirlas por el chat.
 * prompt  el prompt (en inglés) de una ilustración: mismo estilo siempre, colores del tema del deck.
 *
 * Salida: 0 bien · 1 uso o entrada mala.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolverDesignMd, temaDesdeDesignMd } from "./design-md-tema.mjs";
import { TEMAS } from "./temas.mjs";

const PLACEHOLDER = /^(pega[-_ ]?aqui|tu[-_ ](clave|token)|your[-_ ]?(key|token)|<)/i;
const usable = (v) => typeof v === "string" && v.trim() !== "" && !PLACEHOLDER.test(v.trim());

/** Las carpetas del proyecto donde mirar un .env: la actual y las de arriba hasta la raíz del repo. */
function carpetas(cwd) {
  const cadena = [];
  for (let d = path.resolve(cwd); ; d = path.dirname(d)) {
    cadena.push(d);
    if (fs.existsSync(path.join(d, ".git"))) return cadena;
    if (path.dirname(d) === d) return [cadena[0]];
  }
}

/** ¿Existe `nombre` con un valor de verdad, en el entorno o en un .env del proyecto? Nunca devuelve el valor. */
export function buscarVariable(nombre, { env = process.env, cwd = process.cwd() } = {}) {
  if (usable(env[nombre])) return true;
  const fila = new RegExp(`^\\s*(?:export\\s+)?${nombre}\\s*=(.*)$`);
  for (const dir of carpetas(cwd)) {
    const file = path.join(dir, ".env");
    if (!fs.existsSync(file)) continue;
    let texto;
    try { texto = fs.readFileSync(file, "utf8"); } catch { continue; }
    for (const linea of texto.split(/\r?\n/)) {
      const m = fila.exec(linea);
      if (!m) continue;
      const v = m[1].trim().replace(/^(["'])(.*?)\1.*$/, "$2").replace(/\s+#.*$/, "").trim();
      if (usable(v)) return true;
    }
  }
  return false;
}

/** La ruta de nb3.mjs si la skill nano-banana está instalada junto a esta o en el proyecto. */
export function nb3Cerca(dirScripts, cwd = process.cwd()) {
  const candidatos = [
    path.resolve(dirScripts, "..", "..", "nano-banana", "scripts", "nb3.mjs"),
    path.resolve(cwd, ".agent-harness", "skills", "nano-banana", "scripts", "nb3.mjs"),
    path.resolve(cwd, ".claude", "skills", "nano-banana", "scripts", "nb3.mjs"),
  ];
  return candidatos.find((f) => fs.existsSync(f)) ?? null;
}

const SIN_CLAVE = "No pidas la clave por el chat: la persona la pone ella misma en el .env del proyecto.";

/** Qué vía usar dado lo que hay. Puro. */
export function decidirVia({ nanoBanana, gemini, replicate }) {
  if (nanoBanana && gemini) return { via: "nano-banana" };
  if (replicate) {
    const porque = nanoBanana
      ? "Se usa Replicate porque falta GEMINI_API_KEY para nano-banana."
      : gemini ? "Se usa Replicate: hay GEMINI_API_KEY pero la skill nano-banana no está instalada (npx @damiangilgonzalez/agent-harness add nano-banana)." : undefined;
    return { via: "replicate", modelo: "google/nano-banana-2", nota: "Sigue la skill replicate-images; el token se lee del entorno.", ...(porque ? { aviso: porque } : {}) };
  }
  let falta;
  if (nanoBanana) falta = "Falta GEMINI_API_KEY (la skill nano-banana está instalada).";
  else if (gemini) falta = "Hay GEMINI_API_KEY pero falta la skill nano-banana: instálala con npx @damiangilgonzalez/agent-harness add nano-banana.";
  else falta = "No hay GEMINI_API_KEY ni REPLICATE_API_TOKEN, ni la skill nano-banana.";
  return {
    via: "ninguna",
    aviso: `${falta} El deck sale sin ilustraciones generadas: díselo a la persona en el resumen y ofrécele activarlo (GEMINI_API_KEY con nano-banana, o REPLICATE_API_TOKEN). ${SIN_CLAVE}`,
  };
}

/** El prompt de una ilustración. Mismo estilo en todas (el juego tiene que ser coherente); cambia el sujeto. */
export function promptBase(tema, sujeto, { fondo = "transparente" } = {}) {
  const { bg, primary, fg } = tema.tokens;
  const fondoTxt = fondo === "tema" ? `Solid ${bg} background, exactly that color.` : "Transparent background.";
  return [
    `Soft 3D illustration of ${sujeto}.`,
    "Rounded, matte, clay-like forms with gentle studio lighting and a subtle contact shadow.",
    `Color palette limited to ${bg} (background tone), ${primary} (accent) and ${fg} (highlights), plus neutral greys.`,
    fondoTxt,
    "Centered subject with generous empty margin. No text, no letters, no logos, no watermarks.",
  ].join(" ");
}

function parse(argv, valued) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (valued.includes(argv[i])) {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith("--")) throw new Error(`falta el valor de ${argv[i]}`);
      flags[argv[i]] = v;
      i += 1;
    } else if (argv[i].startsWith("--")) {
      throw new Error(`opción desconocida: ${argv[i]}`);
    } else {
      pos.push(argv[i]);
    }
  }
  return { flags, pos };
}

const USO = 'Uso: ilustraciones.mjs via\n     ilustraciones.mjs prompt "<sujeto>" (--tema <nombre> | --design-md <ruta|slug>) [--fondo transparente|tema]\n';

export async function main(argv = [], io = {}) {
  const {
    env = process.env,
    cwd = process.cwd(),
    scriptDir = path.dirname(fileURLToPath(import.meta.url)),
    out = (s) => process.stdout.write(s),
    err = (s) => process.stderr.write(s),
  } = io;
  const [cmd, ...rest] = argv;
  try {
    if (cmd === "via") {
      const nb3 = nb3Cerca(scriptDir, cwd);
      const via = decidirVia({
        nanoBanana: Boolean(nb3),
        gemini: buscarVariable("GEMINI_API_KEY", { env, cwd }),
        replicate: buscarVariable("REPLICATE_API_TOKEN", { env, cwd }),
      });
      if (via.via === "nano-banana") {
        via.comando = `node "${nb3}" gen "<prompt de ilustraciones.mjs prompt>" src/ilustraciones/<nombre>.png --ar 1:1 --size 1K --transparent`;
        via.coste = "unos 0,05 $ por imagen en 2K y unos 0,03 $ en 1K: dilo antes de generar";
      }
      out(`${JSON.stringify(via, null, 2)}\n`);
      return 0;
    }
    if (cmd === "prompt") {
      const { flags, pos } = parse(rest, ["--tema", "--design-md", "--fondo"]);
      if (pos.length !== 1 || !pos[0].trim()) throw new Error(`falta el sujeto de la ilustración (una sola frase entre comillas)\n${USO}`);
      const fondo = flags["--fondo"] ?? "transparente";
      if (!["transparente", "tema"].includes(fondo)) throw new Error("--fondo es transparente o tema");
      let tema;
      if (flags["--design-md"] !== undefined) {
        tema = temaDesdeDesignMd(resolverDesignMd(flags["--design-md"], { cwd }).texto).tema;
      } else if (flags["--tema"] !== undefined) {
        if (!Object.hasOwn(TEMAS, flags["--tema"])) throw new Error(`tema desconocido "${flags["--tema"]}": usa ${Object.keys(TEMAS).join(", ")}`);
        tema = TEMAS[flags["--tema"]];
      } else {
        throw new Error("pasa el mismo --tema o --design-md con el que se creó el deck: las ilustraciones usan sus colores");
      }
      out(`${promptBase(tema, pos[0], { fondo })}\n`);
      return 0;
    }
    err(USO);
    return 1;
  } catch (e) {
    err(`ERROR: ${e.message}\n`);
    return 1;
  }
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}
