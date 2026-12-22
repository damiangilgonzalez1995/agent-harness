#!/usr/bin/env node
// design-md.mjs — trae un DESIGN.md de la colección VoltAgent/awesome-design-md (MIT) bajo demanda.
//
//   node design-md.mjs list [--filtro <texto>] [--todos] [--json]
//   node design-md.mjs get <slug> [--dest .agent-harness/design-md]
//   node design-md.mjs check <slug> [--dest .agent-harness/design-md] [--json]
//
// `list` lee el índice empaquetado (`../references/design-md-index.json`), sin red.
// `get` baja el DESIGN.md de raw.githubusercontent.com FIJADO al commit del índice, comprueba su
//   sha256 y solo entonces lo escribe, con una cabecera de procedencia. Hash que no cuadra, slug
//   desconocido o sin red: no escribe nada.
// `check` mide el contraste del fichero bajado ANTES de proponerlo, con `checkPairings` del harness.
//
// Node >= 18, sin dependencias. Nada del texto que escribe el usuario se convierte en una ruta o una
// URL: el slug solo sirve para BUSCAR una entrada del índice, y la ruta sale de la entrada.
//
// Salida: 0 bien · 1 uso · 2 slug que no está en el índice · 3 sin red o GitHub no responde ·
//   4 el hash no cuadra · 5 índice corrupto · 6 check: falla un par · 7 check: ilegible (no se pudo
//   medir) · 8 no se pudo escribir en disco.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_INDEX = fileURLToPath(new URL('../references/design-md-index.json', import.meta.url));
const DEFAULT_DEST = '.agent-harness/design-md';
const SLUG = /^[a-z0-9][a-z0-9.-]*$/;
const SHA40 = /^[0-9a-f]{40}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const HEADER_OPEN = '<!-- agent-harness:design-md\n';
// La cabecera que escribía la 1.3.x (ADR-003): se sigue reconociendo como nuestra.
const LEGACY_HEADER_OPEN = '<!-- rsc:design-md\n';
const HEADER_CLOSE = '\n-->\n';
const FETCH_TIMEOUT_MS = 20_000;

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const isSafeSlug = (s) => typeof s === 'string' && SLUG.test(s) && !s.includes('..');

class IndexError extends Error {}

// ── el índice ───────────────────────────────────────────────────────────────

/** Lee y valida el índice. Un índice corrupto no llega a construir ninguna URL ni ruta. */
export function loadIndex(path = DEFAULT_INDEX) {
  let index;
  try {
    index = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    throw new IndexError(`no se puede leer el índice (${path}): ${e.message}`);
  }
  const bad = (why) => { throw new IndexError(`índice corrupto: ${why}`); };
  if (!index || typeof index !== 'object') bad('no es un objeto');
  if (typeof index.repo !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(index.repo)) bad('repo');
  if (typeof index.commit !== 'string' || !SHA40.test(index.commit)) bad('el commit debe ser un SHA de 40');
  if (typeof index.license !== 'string') bad('licencia');
  if (!Array.isArray(index.entries)) bad('entries no es una lista');
  const seen = new Set();
  for (const e of index.entries) {
    if (!e || !isSafeSlug(e.slug)) bad(`slug inseguro: ${JSON.stringify(e && e.slug)}`);
    if (seen.has(e.slug)) bad(`slug repetido: ${e.slug}`);
    seen.add(e.slug);
    if (e.path !== `design-md/${e.slug}/DESIGN.md`) bad(`${e.slug}: la ruta no se deriva del slug`);
    if (typeof e.sha256 !== 'string' || !SHA256.test(e.sha256)) bad(`${e.slug}: sha256`);
    if (typeof e.descripcion !== 'string') bad(`${e.slug}: descripción`);
  }
  return index;
}

// Búsqueda por comparación, nunca por clave de objeto: `constructor` o `__proto__` no son marcas.
function findEntry(index, slug) {
  if (!isSafeSlug(slug)) return null;
  return index.entries.find((e) => e.slug === slug) || null;
}

// ── la cabecera de procedencia ──────────────────────────────────────────────

function provenanceHeader(index, entry) {
  return [
    '<!-- agent-harness:design-md',
    `repo: ${index.repo}`,
    `commit: ${index.commit.slice(0, 7)}`,
    `origen: https://github.com/${index.repo}/blob/${index.commit}/${entry.path}`,
    `licencia: ${index.license} (ver LICENSE del repo de origen)`,
    `sha256: ${entry.sha256}`,
    'Lenguaje visual, no marca: toma proporciones, escala, radios, ritmo y tipo de acento.',
    'No copies el nombre, el logo ni los textos, ni la combinación exacta de color de una marca registrada.',
    '-->',
    '',
  ].join('\n');
}

/** Separa nuestra cabecera del contenido original. Sin cabecera, todo es contenido. */
function splitHeader(buf) {
  const starts = (h) => buf.length >= h.length && buf.subarray(0, h.length).equals(Buffer.from(h));
  if (!starts(HEADER_OPEN) && !starts(LEGACY_HEADER_OPEN)) return { header: null, content: buf };
  const end = buf.indexOf(HEADER_CLOSE);
  if (end === -1) return { header: null, content: buf };
  const cut = end + HEADER_CLOSE.length;
  return { header: buf.subarray(0, cut).toString('utf8'), content: buf.subarray(cut) };
}

// ── get ─────────────────────────────────────────────────────────────────────

const posixPath = (p) => p.replace(/\\/g, '/');
const destDirOf = (cwd, dest) => (isAbsolute(dest) ? dest : resolve(cwd, dest));
const displayPath = (dest, slug) => `${posixPath(dest).replace(/\/+$/, '')}/${slug}.md`;

async function get({ index, entry, dest, cwd, fetchImpl, out, err }) {
  if (!entry.por_defecto) {
    err(`aviso: ${entry.slug} no se ofrece por defecto${entry.motivo ? `: ${entry.motivo}` : ''} Ofrécela solo si la persona la ha pedido con palabras.\n`);
  }
  const dir = destDirOf(cwd, dest);
  const file = join(dir, `${entry.slug}.md`);
  const shown = displayPath(dest, entry.slug);

  if (existsSync(file)) {
    try {
      const { header, content } = splitHeader(readFileSync(file));
      if (header && sha256(content) === entry.sha256) {
        out(`ok → ${shown} (ya estaba, hash verificado)\n`);
        return 0;
      }
    } catch { /* ilegible: se vuelve a bajar */ }
  }

  if (typeof fetchImpl !== 'function') {
    err('sin red: este Node no trae fetch (hace falta Node >= 18). El flujo sigue con las otras fuentes de punto de partida.\n');
    return 3;
  }
  const url = `https://raw.githubusercontent.com/${index.repo}/${index.commit}/${entry.path}`;
  let buf;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res || !res.ok) {
      err(`no se pudo bajar ${entry.slug}: GitHub respondió ${res ? res.status : 'nada'} (${url}). El flujo sigue con las otras fuentes de punto de partida.\n`);
      return 3;
    }
    buf = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    err(`sin red: no se pudo bajar ${entry.slug} (${e.message}). El flujo sigue con las otras fuentes de punto de partida.\n`);
    return 3;
  }

  // Se verifica en memoria, antes de tocar el disco: un fichero que no es el que se fijó no existe.
  if (sha256(buf) !== entry.sha256) {
    err(`el hash no cuadra para ${entry.slug}: se esperaba sha256 ${entry.sha256} y llegó ${sha256(buf)} (${buf.length} bytes). No se escribe nada.\n`);
    return 4;
  }

  const tmp = join(dir, `.${entry.slug}.md.tmp-${process.pid}`);
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(tmp, Buffer.concat([Buffer.from(provenanceHeader(index, entry)), buf]));
    renameSync(tmp, file);
  } catch (e) {
    rmSync(tmp, { force: true });
    err(`no se pudo escribir ${shown}: ${e.message}\n`);
    return 8;
  }
  out(`ok → ${shown}\n`);
  return 0;
}

// ── check ───────────────────────────────────────────────────────────────────

// Los valores que `parseColors` entrega son los del fichero; esto los deja en `#rrggbb` o dice que no.
function normHex(v) {
  if (typeof v !== 'string') return null;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(v.trim());
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (h.length === 8) {
    if (h.slice(6) !== 'ff') return null; // un color con transparencia no tiene contraste propio
    h = h.slice(0, 6);
  }
  return `#${h}`;
}

/** El bloque `colors:` del frontmatter YAML como { clave: texto }. `null` si no hay frontmatter o bloque. */
export function parseColors(text) {
  const src = String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!src.startsWith('---\n')) return null;
  const close = src.indexOf('\n---', 4);
  const front = src.slice(4, close === -1 ? src.length : close).split('\n');
  const start = front.findIndex((l) => /^colors:\s*(#.*)?$/.test(l));
  if (start === -1) return null;
  const colors = {};
  for (const line of front.slice(start + 1)) {
    if (line.trim() === '' || /^\s*#/.test(line)) continue;
    if (!/^\s/.test(line)) break; // una clave de primer nivel cierra el bloque
    const m = /^\s+([A-Za-z0-9_.-]+)\s*:\s*(?:"([^"]*)"|'([^']*)'|([^\s#]+))\s*(?:#.*)?$/.exec(line);
    if (m) colors[m[1]] = m[2] ?? m[3] ?? m[4];
  }
  return colors;
}

const MUTED = /mute|subtle|faint|soft|disabled|placeholder|secondary|deep|tint/;
const GROUND_EXACT = ['canvas', 'background', 'bg', 'page'];
const firstKey = (keys, pred) => keys.find(pred);

/**
 * Reparte las claves de `colors:` en los roles que mide el harness: `canvas*`/`surface*` → ground,
 * `ink*`/`text*` → ink, `primary` → accent. Devuelve las CLAVES elegidas, los roles que faltan (porque
 * no hay clave o porque su valor no es un hex medible) y todos los lienzos candidatos: muchas marcas
 * traen uno de noche y otro de día, y `check` mide la tinta sobre el que la lleva.
 */
export function mapRoles(colors) {
  const keys = Object.keys(colors || {});
  const usable = (k) => normHex(colors[k]) !== null;
  const canvasLike = [
    ...GROUND_EXACT.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !GROUND_EXACT.includes(k) && k.includes('canvas')),
  ];
  const surfaceLike = keys.filter((k) => k.startsWith('surface'));
  const groundCandidates = (canvasLike.length ? canvasLike : surfaceLike).filter(usable);
  const pick = {
    ink: () => ['ink', 'text', 'foreground', 'fg'].find((k) => keys.includes(k))
      ?? firstKey(keys, (k) => k.startsWith('ink') && !MUTED.test(k))
      ?? firstKey(keys, (k) => k.startsWith('text') && !MUTED.test(k)),
    accent: () => ['primary', 'accent', 'brand'].find((k) => keys.includes(k)),
  };
  const roles = {};
  const faltan = [];
  if (groundCandidates.length) roles.ground = groundCandidates[0]; else faltan.push('ground');
  for (const role of ['ink', 'accent']) {
    const key = pick[role]();
    if (key && usable(key)) roles[role] = key;
    else faltan.push(role);
  }
  return { roles, faltan, groundCandidates };
}

// `checkPairings` vive en el harness (scripts/lib/starting-point.js) y es la única definición de
// contraste que hay: aquí se importa, no se reescribe. Se busca junto al script (checkout del repo o
// paquete npm) y, si esta copia está instalada en un proyecto, en `AGENT_HARNESS_DIR` o en el paquete
// `@damiangilgonzalez/agent-harness` resoluble desde el proyecto. Si no aparece, `check` dice que no pudo
// medir; nunca devuelve ok.
async function loadCheckPairings(cwd) {
  const candidates = [
    () => new URL('../../../scripts/lib/starting-point.js', import.meta.url).href,
    () => ((process.env.AGENT_HARNESS_DIR ?? process.env.RSC_HARNESS_DIR) ? pathToFileURL(join((process.env.AGENT_HARNESS_DIR ?? process.env.RSC_HARNESS_DIR), 'scripts', 'lib', 'starting-point.js')).href : null),
    () => {
      const pkg = createRequire(join(cwd, 'noop.js')).resolve('@damiangilgonzalez/agent-harness/package.json');
      return pathToFileURL(join(dirname(pkg), 'scripts', 'lib', 'starting-point.js')).href;
    },
  ];
  for (const candidate of candidates) {
    try {
      const href = candidate();
      if (!href) continue;
      const mod = await import(href);
      if (typeof mod.checkPairings === 'function') return mod.checkPairings;
    } catch { /* se prueba el siguiente sitio */ }
  }
  return null;
}

const toPair = (rol, p) => ({ rol, nombre: p.name, fg: p.fg, bg: p.bg, ratio: p.ratio, min: p.min, ok: p.ok });

async function check({ entry, dest, cwd, contrast }) {
  const base = { slug: entry.slug, pares: [], faltan: [], omitidos: [] };
  const illegible = (motivo, extra = {}) => ({ ...base, ...extra, estado: 'ilegible', motivo });

  const file = join(destDirOf(cwd, dest), `${entry.slug}.md`);
  if (!existsSync(file)) {
    return illegible(`no está descargado en ${displayPath(dest, entry.slug)}: ejecuta primero \`design-md.mjs get ${entry.slug}\``);
  }
  let raw;
  try { raw = readFileSync(file); } catch (e) { return illegible(`no se puede leer ${displayPath(dest, entry.slug)}: ${e.message}`); }
  const { header, content } = splitHeader(raw);
  if (!header || sha256(content) !== entry.sha256) {
    return illegible('el fichero no coincide con el hash (sha256) del índice, quizá se tocó a mano: vuelve a bajarlo con `get`');
  }

  const colors = parseColors(content.toString('utf8'));
  if (!colors) {
    return illegible('este DESIGN.md no trae un bloque `colors:` en su frontmatter, así que no hay valores que medir; no se propone');
  }
  const { roles, faltan, groundCandidates } = mapRoles(colors);
  if (faltan.length) {
    return illegible(`faltan roles que medir (${faltan.join(', ')}) o su valor no es un hex #rrggbb; no se propone`, { faltan });
  }

  const checkPairings = contrast || await loadCheckPairings(cwd);
  if (!checkPairings) {
    return illegible('no encuentro el módulo de contraste del harness (scripts/lib/starting-point.js). Ejecuta esto con `npx @damiangilgonzalez/agent-harness design-md check <slug>`, o fija AGENT_HARNESS_DIR a la carpeta del paquete');
  }

  const ink = normHex(colors[roles.ink]);
  const accent = normHex(colors[roles.accent]);
  // Con varios lienzos, la tinta se mide sobre el que mejor la sostiene: es el que la lleva en la
  // página. Si ninguno la sostiene, el mejor sigue sin llegar y el veredicto es falla.
  let groundKey = roles.ground;
  let best = -1;
  for (const key of groundCandidates) {
    const probe = checkPairings([{ role: 'ground', hex: normHex(colors[key]) }, { role: 'ink', hex: ink }]);
    const ratio = probe.pairs.length ? probe.pairs[0].ratio : -1;
    if (ratio > best) { best = ratio; groundKey = key; }
  }
  const ground = normHex(colors[groundKey]);
  const main = checkPairings([
    { role: 'ground', hex: ground, name: groundKey },
    { role: 'ink', hex: ink, name: roles.ink },
    { role: 'accent', hex: accent, name: roles.accent },
  ]);
  const pares = main.pairs.map((p) => toPair(p.role, p));

  // El texto del botón sobre el color primario: un par más, con la misma función.
  if ('on-primary' in colors) {
    const onPrimary = normHex(colors['on-primary']);
    if (!onPrimary) return illegible('`on-primary` no es un hex #rrggbb: no se puede medir el texto del botón', { pares, faltan: ['on-primary'] });
    const btn = checkPairings([
      { role: 'ground', hex: accent, name: roles.accent },
      { role: 'ink', hex: onPrimary, name: 'on-primary' },
    ]);
    pares.push(...btn.pairs.map((p) => toPair('on-primary', p)));
    if (!btn.pairs.length) return illegible('no se pudo medir el texto del botón', { pares });
  } else {
    base.omitidos.push('on-primary');
  }

  const falla = pares.filter((p) => !p.ok);
  if (!falla.length && !main.ok) {
    return illegible(`no se pudo medir todo: ${main.reason}`, { pares });
  }
  return falla.length
    ? { ...base, pares, estado: 'falla', motivo: `${falla.length} par(es) por debajo de su mínimo: ${falla.map((p) => p.rol).join(', ')}; no se propone` }
    : { ...base, pares, estado: 'ok', motivo: `${pares.length} par(es) medidos, todos por encima de su mínimo` };
}

function printCheck(r, out) {
  out(`${r.slug}: ${r.estado}${r.motivo ? ` — ${r.motivo}` : ''}\n`);
  for (const p of r.pares) {
    out(`  ${p.rol.padEnd(10)} ${p.fg} sobre ${p.bg}  ${p.ratio}:1 (mínimo ${p.min})  ${p.ok ? 'ok' : 'FALLA'}\n`);
  }
  if (r.omitidos.length) out(`  no medido: ${r.omitidos.join(', ')} (el fichero no lo trae)\n`);
}

// ── list ────────────────────────────────────────────────────────────────────

function list({ index, filtro, todos, json, out }) {
  const needle = filtro ? filtro.toLowerCase() : null;
  const matches = index.entries.filter((e) => !needle || `${e.slug} ${e.categoria || ''} ${e.descripcion}`.toLowerCase().includes(needle));
  const ocultas = todos ? [] : matches.filter((e) => e.por_defecto === false).map((e) => e.slug);
  const visibles = matches.filter((e) => todos || e.por_defecto !== false);

  if (json) {
    out(`${JSON.stringify({
      repo: index.repo,
      commit: index.commit,
      entradas: visibles.map((e) => ({ slug: e.slug, categoria: e.categoria, descripcion: e.descripcion, por_defecto: e.por_defecto !== false })),
      ocultas,
    }, null, 2)}\n`);
    return 0;
  }
  out(`# ${index.repo}@${index.commit.slice(0, 7)} · ${index.license} · ${visibles.length} de ${index.entries.length}\n`);
  if (!visibles.length) out('(sin coincidencias)\n');
  for (const e of visibles) {
    out(`${e.slug}\t${e.categoria || ''}\t${e.descripcion}${e.por_defecto === false ? ' [no por defecto]' : ''}\n`);
  }
  if (ocultas.length) {
    out(`# ${ocultas.length} coincidencia(s) no se ofrecen por defecto (${ocultas.join(', ')}): solo si la persona las pide con palabras; --todos las lista\n`);
  }
  return 0;
}

// ── línea de comandos ───────────────────────────────────────────────────────

const USAGE = [
  'Uso: design-md.mjs list [--filtro <texto>] [--todos] [--json]',
  '     design-md.mjs get <slug> [--dest .agent-harness/design-md]',
  '     design-md.mjs check <slug> [--dest .agent-harness/design-md] [--json]',
  '',
].join('\n');

function parseArgs(argv, { valued, boolean }) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (valued.includes(a)) {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) return { error: `falta el valor de ${a}` };
      flags[a] = v;
      i++;
    } else if (boolean.includes(a)) {
      flags[a] = true;
    } else if (a.startsWith('--')) {
      return { error: `opción desconocida: ${a}` };
    } else {
      positional.push(a);
    }
  }
  return { flags, positional };
}

export async function main(argv = [], io = {}) {
  const {
    cwd = process.cwd(),
    indexPath = DEFAULT_INDEX,
    fetchImpl = globalThis.fetch,
    out = (s) => process.stdout.write(s),
    err = (s) => process.stderr.write(s),
    checkPairings: contrast,
  } = io;
  const [cmd, ...rest] = argv;
  if (!['list', 'get', 'check'].includes(cmd)) {
    err(USAGE);
    return 1;
  }
  const spec = {
    list: { valued: ['--filtro'], boolean: ['--todos', '--json'] },
    get: { valued: ['--dest'], boolean: [] },
    check: { valued: ['--dest'], boolean: ['--json'] },
  }[cmd];
  const parsed = parseArgs(rest, spec);
  if (parsed.error) { err(`${parsed.error}\n${USAGE}`); return 1; }
  const { flags, positional } = parsed;
  if (cmd === 'list' && positional.length) { err(`list no lleva argumentos: ${positional.join(' ')}\n${USAGE}`); return 1; }
  if (cmd !== 'list' && positional.length !== 1) { err(`${cmd} necesita exactamente un <slug>\n${USAGE}`); return 1; }

  let index;
  try {
    index = loadIndex(indexPath);
  } catch (e) {
    err(`${e.message}\n`);
    return 5;
  }

  if (cmd === 'list') return list({ index, filtro: flags['--filtro'], todos: !!flags['--todos'], json: !!flags['--json'], out });

  const slug = positional[0];
  const entry = findEntry(index, slug);
  if (!entry) {
    err(`${JSON.stringify(slug)} no está en el índice de la colección. Mira los que hay con \`design-md.mjs list\`.\n`);
    return 2;
  }
  const dest = flags['--dest'] || DEFAULT_DEST;

  if (cmd === 'get') return get({ index, entry, dest, cwd, fetchImpl, out, err });

  const result = await check({ entry, dest, cwd, contrast });
  if (flags['--json']) out(`${JSON.stringify(result, null, 2)}\n`);
  else printCheck(result, out);
  return result.estado === 'ok' ? 0 : result.estado === 'falla' ? 6 : 7;
}

// Por realpath, no por cadena: ver `invokedDirectly` en scripts/drift-check.js.
function invokedDirectly() {
  try {
    return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (invokedDirectly()) process.exitCode = await main(process.argv.slice(2));
