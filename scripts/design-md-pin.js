#!/usr/bin/env node
// Script de mantenedor: regenera `skills/design/references/design-md-index.json`.
//
//   node scripts/design-md-pin.js <commit-sha-de-40> [--out <ruta>]
//
// El índice fija la colección VoltAgent/awesome-design-md (MIT) a UN commit: guarda solo metadatos
// (slug, categoría, una línea de descripción, ruta, tamaño y sha256 de cada DESIGN.md) y nunca su
// contenido. `skills/design/scripts/design-md.mjs` baja el fichero elegido de
// raw.githubusercontent.com a ese mismo commit y lo verifica contra este hash antes de escribir nada.
//
// Subir de versión = correr esto con otro commit y revisar el diff en una PR. Nadie lo corre al
// instalar ni en CI: es la única pieza que necesita red, y por eso `fetch` va inyectado.
//
// Mismo formato que la entrada externa de #66 (repo + commit de 40 + sha256 por fichero), para que el
// ADR de ese mecanismo cubra este segundo uso.
import { createHash } from 'node:crypto';
import { mkdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = 'VoltAgent/awesome-design-md';
export const LICENSE_ID = 'MIT';
export const DEFAULT_OUT = fileURLToPath(new URL('../skills/design/references/design-md-index.json', import.meta.url));

const SHA40 = /^[0-9a-f]{40}$/;

// La decisión editorial vive aquí, en código revisado en la PR, no en el índice a mano. Una marca
// entra en la lista cuando el resumen de su README junta un fondo crema o marfil con un acento
// verde, terracota o naranja, o con un serif de titular: es justo la combinación de la «plantilla
// IA» que `redesign` y `design` ya prohíben como punto de partida. `claude` y `anthropic` van
// siempre (decisión de #65). La guía `design-md-collection.md` repite esta lista y un test las cruza.
export const POR_DEFECTO_FALSE = {
  anthropic: 'Marfil cálido con serif en las frases: el cliché crema + serif que el harness evita.',
  claude: 'Acento terracota con maquetación editorial: el cliché crema + terracota que el harness evita.',
  oura: 'Crema de papel, serif editorial y acentos de tierra: el cliché crema + serif que el harness evita.',
  replit: 'Lienzo crema con acciones naranja: el cliché crema + terracota que el harness evita.',
  starbucks: 'Lienzo crema con verde tierra: el cliché crema + verde que el harness evita.',
};

// `slack` es la única carpeta del repo sin línea en el README. Se describe con texto propio, escrito
// a mano, en lugar de copiar prosa del fichero: el índice no lleva contenido de ningún DESIGN.md.
export const RESPALDO_SIN_README = {
  slack: {
    categoria: 'Productivity & SaaS',
    descripcion: 'Workplace messaging. Deep aubergine primary, cream-lavender hero gradients, pill CTAs.',
  },
};

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

function assertFullSha(commit) {
  if (typeof commit !== 'string' || !SHA40.test(commit)) {
    throw new Error(`el commit debe ser un SHA completo de 40 caracteres hex (una rama o un tag se mueven): ${JSON.stringify(commit)}`);
  }
}

async function request(fetchImpl, url, what) {
  const headers = process.env.GITHUB_TOKEN && url.startsWith('https://api.github.com/')
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' }
    : { Accept: 'application/vnd.github+json' };
  let res;
  try {
    res = await fetchImpl(url, { headers });
  } catch (e) {
    throw new Error(`no se pudo pedir ${what} (${url}): ${e.message}`);
  }
  if (!res || !res.ok) throw new Error(`${what}: respuesta ${res ? res.status : 'vacía'} en ${url}`);
  return res;
}

// `### Categoría` seguido de líneas `- [**Nombre**](https://getdesign.md/<slug>/design-md) - descripción`.
// El slug sale de la URL, que coincide con el nombre de la carpeta (comprobado al commit f263c87).
export function parseReadme(text) {
  const out = new Map();
  let categoria = null;
  for (const line of String(text).split(/\r?\n/)) {
    const h = /^###\s+(.+?)\s*$/.exec(line);
    if (h) { categoria = h[1]; continue; }
    if (/^##\s/.test(line)) { categoria = null; continue; }
    const m = /^- \[\*\*.+?\*\*\]\(https:\/\/getdesign\.md\/([^/)\s]+)\/design-md\)\s+-\s+(.+?)\s*$/.exec(line);
    if (m && categoria) out.set(m[1], { categoria, descripcion: m[2] });
  }
  return out;
}

// Reparte las peticiones en pocas a la vez: 134 ficheros de ~25 KB, sin saturar a GitHub.
async function pool(items, size, worker) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i], i);
    }
  }));
  return results;
}

export async function buildIndex({ commit, fetchImpl = globalThis.fetch, repo = REPO } = {}) {
  assertFullSha(commit);
  if (typeof fetchImpl !== 'function') throw new Error('no hay fetch: hace falta Node >= 18');

  const treeRes = await request(fetchImpl, `https://api.github.com/repos/${repo}/git/trees/${commit}?recursive=1`, 'el listado del repo');
  const tree = await treeRes.json();
  if (tree.truncated) throw new Error('el listado del repo viene truncado: un índice a medias parecería completo');

  const sizes = new Map();
  for (const e of tree.tree || []) {
    const m = /^design-md\/([^/]+)\/DESIGN\.md$/.exec(e.path || '');
    if (m && e.type === 'blob') sizes.set(m[1], e.size);
  }
  if (sizes.size === 0) throw new Error('el repo no tiene ningún design-md/<marca>/DESIGN.md a ese commit');

  const readmeRes = await request(fetchImpl, `https://raw.githubusercontent.com/${repo}/${commit}/README.md`, 'el README');
  const readme = parseReadme(await readmeRes.text());

  const slugs = [...sizes.keys()].sort();
  const entries = await pool(slugs, 8, async (slug) => {
    const path = `design-md/${slug}/DESIGN.md`;
    const res = await request(fetchImpl, `https://raw.githubusercontent.com/${repo}/${commit}/${path}`, `el DESIGN.md de ${slug}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length !== sizes.get(slug)) {
      throw new Error(`${slug}: bajaron ${buf.length} bytes y el listado dice ${sizes.get(slug)}`);
    }
    const meta = readme.get(slug) || RESPALDO_SIN_README[slug];
    if (!meta) throw new Error(`${slug}: sin línea en el README y sin texto de respaldo en RESPALDO_SIN_README`);
    const entry = {
      slug,
      categoria: meta.categoria,
      descripcion: meta.descripcion,
      path,
      sha256: sha256(buf),
      bytes: buf.length,
      por_defecto: !(slug in POR_DEFECTO_FALSE),
    };
    if (!entry.por_defecto) entry.motivo = POR_DEFECTO_FALSE[slug];
    return entry;
  });

  return { repo, commit, license: LICENSE_ID, entries };
}

export async function main(argv = [], { fetchImpl = globalThis.fetch, out = (s) => process.stdout.write(s), err = (s) => process.stderr.write(s) } = {}) {
  const args = [...argv];
  let dest = DEFAULT_OUT;
  const at = args.indexOf('--out');
  if (at !== -1) {
    if (!args[at + 1]) { err('falta el valor de --out\n'); return 1; }
    dest = resolve(args[at + 1]);
    args.splice(at, 2);
  }
  const [commit, ...rest] = args;
  if (!commit || rest.length) {
    err('Uso: node scripts/design-md-pin.js <commit-sha-de-40> [--out <ruta>]\n');
    return 1;
  }
  let index;
  try {
    index = await buildIndex({ commit, fetchImpl });
  } catch (e) {
    err(`design-md-pin: ${e.message}\n`);
    return 1;
  }
  mkdirSync(dirname(dest), { recursive: true });
  const tmp = `${dest}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(index, null, 2)}\n`);
  renameSync(tmp, dest);
  out(`ok → ${dest} (${index.entries.length} marcas @ ${commit.slice(0, 7)})\n`);
  return 0;
}

// Por realpath, no por cadena: ver `invokedDirectly` en drift-check.js.
function invokedDirectly() {
  try {
    return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (invokedDirectly()) process.exitCode = await main(process.argv.slice(2));
