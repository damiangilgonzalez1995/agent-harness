#!/usr/bin/env node
/**
 * nb3.mjs: Nano Banana 3 (gemini-nano-banana-3) desde la terminal, sin SDK ni dependencias.
 *
 *   node <skill>/scripts/nb3.mjs gen    "<prompt>" salida.png [--ar 16:9] [--size 2K] [--transparent]
 *   node <skill>/scripts/nb3.mjs layers entrada.png carpeta/  [--n 4] [--ar <la de la imagen>] [--size 2K]
 *   node <skill>/scripts/nb3.mjs edit   capa.png "<cambio>" salida.png [--ar <la de la imagen>] [--size 2K] [--transparent]
 *
 * gen     genera una imagen (con --transparent: PNG RGBA de verdad).
 * layers  descompone una imagen en N capas PNG de lienzo completo:
 *         layer-0.png = fondo reconstruido; layer-1..N = recortes transparentes.
 * edit    cambia una parte de una imagen (color, material, fondo) sin mover nada más.
 *
 * Clave: GEMINI_API_KEY, de la variable de entorno o de un .env del proyecto (la carpeta actual y
 * las de arriba hasta la raíz del repo). Se manda solo en la cabecera x-goog-api-key: no se escribe
 * en ningún fichero ni sale por pantalla, ni siquiera dentro de un mensaje de error.
 *
 * API (Interactions): POST https://generativelanguage.googleapis.com/v1beta/interactions
 * Comprobada contra la documentación de Gemini el 2026-12-21.
 *
 * Salida: 0 bien · 1 uso o entrada mala (no llega a llamar a la red) · 2 falta la clave ·
 *         3 error de la API o de la red · 4 la respuesta no trae imagen · 5 no se pudo escribir.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MODEL = 'gemini-nano-banana-3';
export const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
export const API_REVISION = '2026-05-20';

const SIZES = ['1K', '2K', '4K', '8K'];
const RATIOS = ['1:1', '3:2', '2:3', '3:4', '4:3', '1:4', '4:1', '4:5', '5:4', '1:8', '8:1', '9:16', '16:9', '21:9'];
// Precio de lista por imagen devuelta (USD), de la página de precios de Gemini, 2026-12-21.
const PRICE = { '1K': 0.0336, '2K': 0.0504, '4K': 0.113, '8K': 0.3402 };
const TIMEOUT_MS = 300_000;
const PLACEHOLDER = /^(pega-aqui|tu-clave|your[-_ ]?key|<)/i;

const USAGE = [
  'Uso: nb3.mjs gen    "<prompt>" salida.png [--ar 16:9] [--size 2K] [--transparent]',
  '     nb3.mjs layers entrada.png carpeta/ [--n 4] [--ar 16:9] [--size 2K]',
  '     nb3.mjs edit   capa.png "<cambio>" salida.png [--ar 16:9] [--size 2K] [--transparent]',
  `Tamaños: ${SIZES.join(', ')} · proporciones: ${RATIOS.join(' ')}`,
  '',
].join('\n');

// ── la clave ────────────────────────────────────────────────────────────────

const usable = (v) => typeof v === 'string' && v.trim() !== '' && !PLACEHOLDER.test(v.trim());

function valueOf(raw) {
  const v = raw.trim();
  const quoted = /^(["'])(.*?)\1/.exec(v);
  return (quoted ? quoted[2] : v.replace(/\s+#.*$/, '')).trim();
}

/** Las carpetas donde buscar el .env: la actual y las de arriba hasta la raíz del repo; sin repo, solo la actual. */
function projectDirs(cwd) {
  const chain = [];
  for (let d = path.resolve(cwd); ; d = path.dirname(d)) {
    chain.push(d);
    if (fs.existsSync(path.join(d, '.git'))) return chain;
    if (path.dirname(d) === d) return [chain[0]];
  }
}

/** GEMINI_API_KEY del entorno o de un .env del proyecto. `null` si no hay una clave de verdad. */
export function findKey({ env = process.env, cwd = process.cwd() } = {}) {
  if (usable(env.GEMINI_API_KEY)) return env.GEMINI_API_KEY.trim();
  for (const dir of projectDirs(cwd)) {
    const file = path.join(dir, '.env');
    if (!fs.existsSync(file)) continue;
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
    for (const line of text.split(/\r?\n/)) {
      const m = /^\s*(?:export\s+)?GEMINI_API_KEY\s*=(.*)$/.exec(line);
      if (m && usable(valueOf(m[1]))) return valueOf(m[1]);
    }
  }
  return null;
}

// ── la imagen de entrada ────────────────────────────────────────────────────

/** De las proporciones que admite Gemini, la más cercana a la de un PNG. 16:9 si no se puede leer. */
export function inferAspect(buf) {
  const isPng = buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.toString('ascii', 12, 16) === 'IHDR';
  if (!isPng) return '16:9';
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (!w || !h) return '16:9';
  let best = '16:9';
  let gap = Infinity;
  for (const r of RATIOS) {
    const [a, b] = r.split(':').map(Number);
    const d = Math.abs(Math.log(w / h / (a / b)));
    if (d < gap) { gap = d; best = r; }
  }
  return best;
}

// ── la petición ─────────────────────────────────────────────────────────────

class Fail extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

/** Todos los bloques de imagen de la respuesta, en orden. */
function images(json) {
  const found = [];
  if (json?.output_image?.data) found.push(json.output_image.data);
  for (const step of json?.steps ?? []) {
    if (step.type !== 'model_output') continue;
    for (const c of step.content ?? []) if (c.type === 'image' && c.data) found.push(c.data);
  }
  return found;
}

function hint(status, text) {
  if (status === 402) return 'No queda saldo de prepago en Google AI Studio: pide a la persona que lo recargue. No se reintenta.';
  if (status === 429) return 'Límite de uso de Google: espera un minuto y vuelve a lanzarlo una sola vez.';
  if (status === 401 || status === 403 || /api key|permission|credential/i.test(text)) {
    return 'Revisa GEMINI_API_KEY en el .env del proyecto: tiene que estar bien copiada y su proyecto con saldo de prepago.';
  }
  return '';
}

async function call({ fetchImpl, key, body }) {
  if (typeof fetchImpl !== 'function') throw new Fail(3, 'este Node no trae fetch: hace falta Node 18 o superior.');
  const t0 = Date.now();
  let res;
  try {
    res = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json', 'Api-Revision': API_REVISION },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new Fail(3, `sin respuesta de Google (${e.message}). Si tardó más de 5 minutos, vuelve a lanzarlo una vez.`);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const text = json?.error?.message ?? JSON.stringify(json?.error ?? json ?? {}).slice(0, 400);
    throw new Fail(3, `HTTP ${res.status}: ${text}\n${hint(res.status, text)}`.trim());
  }
  return { json, seconds: (Date.now() - t0) / 1000 };
}

// ── los argumentos ──────────────────────────────────────────────────────────

function parseArgs(argv, valued, boolean) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (valued.includes(a)) {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) throw new Fail(1, `falta el valor de ${a}`);
      flags[a] = v;
      i += 1;
    } else if (boolean.includes(a)) {
      flags[a] = true;
    } else if (a.startsWith('--')) {
      throw new Fail(1, `opción desconocida: ${a}`);
    } else {
      pos.push(a);
    }
  }
  return { flags, pos };
}

function pick(flags, name, allowed, fallback, label) {
  const v = flags[name] ?? fallback;
  if (v !== undefined && !allowed.includes(v)) throw new Fail(1, `${name} ${v} no vale: ${label}`);
  return v;
}

const needPng = (file) => {
  if (!/\.png$/i.test(file)) throw new Fail(1, `el fichero de salida debe acabar en .png (la API devuelve PNG): ${file}`);
};

function readInput(cwd, file) {
  const abs = path.resolve(cwd, file);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) throw new Fail(1, `no existe la imagen de entrada: ${file}`);
  return fs.readFileSync(abs);
}

function mimeOf(file) {
  return /\.jpe?g$/i.test(file) ? 'image/jpeg' : 'image/png';
}

function formatOf({ ar, size, transparent }) {
  const f = { type: 'image', aspect_ratio: ar, image_size: size, mime_type: 'image/png' };
  if (transparent) f.background = 'transparent';
  return f;
}

function writePng(cwd, file, b64) {
  const abs = path.resolve(cwd, file);
  try {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, Buffer.from(b64, 'base64'));
  } catch (e) {
    throw new Fail(5, `no se pudo escribir ${file}: ${e.message}`);
  }
}

function cost(size, count) {
  const dollars = (PRICE[size] * count).toFixed(2).replace('.', ',');
  return `coste orientativo: ${count} imagen${count === 1 ? '' : 'es'} en ${size} ≈ ${dollars} $ (precio de lista de Google, sin nivel gratis)`;
}

// ── las órdenes ─────────────────────────────────────────────────────────────

/** Valida todo lo que no necesita la red. Devuelve lo que `execute` hace después de tener la clave. */
function plan(cmd, argv, cwd) {
  if (cmd === 'gen') {
    const { flags, pos } = parseArgs(argv, ['--ar', '--size'], ['--transparent']);
    if (pos.length !== 2) throw new Fail(1, USAGE);
    const [prompt, outFile] = pos;
    if (!prompt.trim()) throw new Fail(1, 'el prompt está vacío');
    needPng(outFile);
    const ar = pick(flags, '--ar', RATIOS, '16:9', RATIOS.join(' '));
    const size = pick(flags, '--size', SIZES, '2K', SIZES.join(', '));
    return {
      count: 1, size,
      body: { model: MODEL, input: [{ type: 'text', text: prompt }], response_format: formatOf({ ar, size, transparent: flags['--transparent'] }) },
      save(imgs) {
        if (!imgs.length) throw new Fail(4, 'la respuesta no trae imagen');
        writePng(cwd, outFile, imgs[0]);
        return `ok → ${outFile}`;
      },
    };
  }

  if (cmd === 'edit') {
    const { flags, pos } = parseArgs(argv, ['--ar', '--size'], ['--transparent']);
    if (pos.length !== 3) throw new Fail(1, USAGE);
    const [input, prompt, outFile] = pos;
    if (!prompt.trim()) throw new Fail(1, 'el prompt está vacío');
    needPng(outFile);
    const buf = readInput(cwd, input);
    const ar = pick(flags, '--ar', RATIOS, inferAspect(buf), RATIOS.join(' '));
    const size = pick(flags, '--size', SIZES, '2K', SIZES.join(', '));
    return {
      count: 1, size,
      body: {
        model: MODEL,
        input: [{ type: 'image', mime_type: mimeOf(input), data: buf.toString('base64') }, { type: 'text', text: prompt }],
        response_format: formatOf({ ar, size, transparent: flags['--transparent'] }),
      },
      save(imgs) {
        if (!imgs.length) throw new Fail(4, 'la respuesta no trae imagen');
        writePng(cwd, outFile, imgs[0]);
        return `ok → ${outFile}`;
      },
    };
  }

  if (cmd === 'layers') {
    const { flags, pos } = parseArgs(argv, ['--ar', '--size', '--n'], []);
    if (pos.length !== 2) throw new Fail(1, USAGE);
    const [input, dir] = pos;
    const n = Number(flags['--n'] ?? 4);
    if (!Number.isInteger(n) || n < 2 || n > 8) throw new Fail(1, `--n ${flags['--n']} no vale: un número entero de 2 a 8`);
    const buf = readInput(cwd, input);
    const ar = pick(flags, '--ar', RATIOS, inferAspect(buf), RATIOS.join(' '));
    const size = pick(flags, '--size', SIZES, '2K', SIZES.join(', '));
    const text = `Decompose this image into ${n} separate full-canvas registered layers. `
      + 'Layer 0 is the background with every foreground element removed and the hidden area filled in. '
      + 'Each following layer isolates one element, ordered from back to front, on a transparent background, '
      + 'in its exact original position, scale and lighting.';
    return {
      count: n, size,
      body: {
        model: MODEL,
        input: [{ type: 'image', mime_type: mimeOf(input), data: buf.toString('base64') }, { type: 'text', text }],
        generation_config: { thinking_level: 'high' },
        response_format: formatOf({ ar, size }),
      },
      save(imgs) {
        if (!imgs.length) throw new Fail(4, 'la respuesta no trae capas');
        imgs.forEach((b64, i) => writePng(cwd, path.join(dir, `layer-${i}.png`), b64));
        return `ok → ${imgs.length} capas en ${dir}`;
      },
    };
  }

  throw new Fail(1, USAGE);
}

/** Entrada del script. Todo lo que toca el mundo (entorno, carpeta, red, pantalla) llega por `io`. */
export async function main(argv = [], io = {}) {
  const {
    env = process.env,
    cwd = process.cwd(),
    fetchImpl = globalThis.fetch,
    out = (s) => process.stdout.write(s),
    err = (s) => process.stderr.write(s),
  } = io;

  let secret = null;
  // Último filtro antes de que nada llegue a la pantalla: la clave no sale ni dentro de un error.
  const clean = (s) => {
    let t = String(s);
    if (secret) t = t.split(secret).join('[clave]');
    return t.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[clave]');
  };
  const say = (s) => out(`${clean(s)}\n`);
  const warn = (s) => err(`${clean(s)}\n`);

  try {
    const [cmd, ...rest] = argv;
    const todo = plan(cmd, rest, cwd);

    const key = findKey({ env, cwd });
    if (!key) {
      throw new Fail(2, [
        'Falta GEMINI_API_KEY.',
        'Créala en https://aistudio.google.com/apikey, activa el saldo de prepago (Nano Banana 3 no tiene nivel gratis)',
        'y pégala tú en un archivo .env de tu proyecto, con la línea GEMINI_API_KEY=<tu clave>, o como variable de entorno.',
        'Comprueba que .env está en .gitignore. Nunca la pegues en el chat.',
      ].join('\n'));
    }
    secret = key;

    warn(cost(todo.size, todo.count));
    const { json, seconds } = await call({ fetchImpl, key, body: todo.body });
    warn(`  ${seconds.toFixed(1)} s`);
    say(todo.save(images(json)));
    return 0;
  } catch (e) {
    if (!(e instanceof Fail)) {
      warn(`ERROR: ${e.message}`);
      return 3;
    }
    warn(e.code === 1 && e.message === USAGE ? e.message.trimEnd() : `ERROR: ${e.message}`);
    return e.code;
  }
}

// Solo corre como programa, no al importarlo (las pruebas lo importan con un fetch falso).
const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry && fs.existsSync(entry) && fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}
