#!/usr/bin/env node
// external-pin.js — herramienta de MANTENEDOR para fijar (o subir) una skill de terceros en
// `external/skills.json`. No la llama el instalador ni ningún comando de `agent-harness`: viaja en el paquete porque
// `scripts/` entero viaja, pero solo la usa quien mantiene el catálogo, y el cambio que produce se revisa
// en un PR (ADR-001 D6).
//
//   node scripts/external-pin.js <id> <commit> [--repo owner/name] [--path carpeta] [--license SPDX]
//        [--description "texto nuestro"] [--tags a,b] [--profiles ui,full] [--exclude carpeta,otra]
//        [--file external/skills.json]
//
// Para una entrada que ya existe, `repo`, `path`, `license` y la descripción salen de ella. Para una nueva
// hacen falta --repo, --path (vacío = raíz del repo), --license y --description.
//
// --exclude deja fuera carpetas o ficheros de esa carpeta (un corpus de cientos de guías que la skill sirve
// por npx, los tests del repo de terceros). Se guarda en la entrada como `exclude` para que subir de commit
// repita el mismo corte; el instalador no lo mira: baja lo que dice `files`.
//
// Qué hace, por orden, y no escribe NADA hasta el último paso:
//   1. exige un SHA de 40 hex: una rama o un tag cambian sin que nadie lo revise (y nunca se resuelven aquí);
//   2. lista los ficheros de esa carpeta en ese commit (API de GitHub, árbol por SHA);
//   3. baja cada uno (raw.githubusercontent.com por SHA) y calcula su sha256;
//   4. enseña la licencia que hay en la raíz del repo en ese commit, para comprobarla A MANO;
//   5. si la entrada ya existía, enseña el diff de contenido contra el commit anterior;
//   6. valida el catálogo resultante y solo entonces reescribe el fichero.
// Si cualquier descarga falla, el fichero queda byte a byte como estaba.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  COMMIT_RE, EXTERNAL_FILE, REPO_RE, SAFE_REL_RE, loadExternalCatalog, shortCommit, validateExternalCatalog,
} from './lib/external-catalog.js';
import { Fail, FETCH_TIMEOUT_MS, MAX_FILE_BYTES, downloadFile, externalFileUrl } from './lib/external.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LICENSE_NAME = /^(LICEN[CS]E|COPYING|UNLICENSE)(\.(md|txt|rst))?$/i;
const LICENSE_LINES = 14;
const DIFF_CONTEXT = 2;
const DIFF_MAX_LINES = 4000;

const fail = (reason) => ({ ok: false, reason });
const sha256Of = (buffer) => createHash('sha256').update(buffer).digest('hex');
const byId = (a, b) => a.id.localeCompare(b.id);

// Diff unificado mínimo (LCS por líneas) para REVISAR a mano lo que cambia entre dos commits. No es un
// parche aplicable: es lo que una persona lee antes de aprobar el PR.
export function unifiedDiff(before, after, context = DIFF_CONTEXT) {
  const a = before === '' ? [] : before.replace(/\n$/, '').split('\n');
  const b = after === '' ? [] : after.replace(/\n$/, '').split('\n');
  if (a.length > DIFF_MAX_LINES || b.length > DIFF_MAX_LINES) {
    return a.join('\n') === b.join('\n') ? [] : [`(demasiado largo para un diff aquí: ${a.length} → ${b.length} líneas; compáralo a mano)`];
  }
  // Tabla de la subsecuencia común más larga, de atrás hacia delante.
  const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { ops.push([' ', a[i]]); i++; j++; }
    else if (j < b.length && (i === a.length || lcs[i][j + 1] >= lcs[i + 1][j])) { ops.push(['+', b[j]]); j++; }
    else { ops.push(['-', a[i]]); i++; }
  }
  const changed = ops.map(([k], index) => (k === ' ' ? -1 : index)).filter((index) => index >= 0);
  if (!changed.length) return [];
  // Agrupa los cambios cercanos en hunks con `context` líneas alrededor.
  const hunks = [];
  for (const index of changed) {
    const last = hunks[hunks.length - 1];
    if (last && index - last.end <= context * 2 + 1) last.end = index;
    else hunks.push({ start: index, end: index });
  }
  const out = [];
  let oldLine = 1;
  let newLine = 1;
  const position = ops.map(([k]) => {
    const here = [oldLine, newLine];
    if (k !== '+') oldLine++;
    if (k !== '-') newLine++;
    return here;
  });
  for (const { start, end } of hunks) {
    const from = Math.max(0, start - context);
    const to = Math.min(ops.length - 1, end + context);
    const slice = ops.slice(from, to + 1);
    const oldCount = slice.filter(([k]) => k !== '+').length;
    const newCount = slice.filter(([k]) => k !== '-').length;
    out.push(`@@ -${position[from][0]},${oldCount} +${position[from][1]},${newCount} @@`);
    for (const [k, line] of slice) out.push(`${k}${line}`);
  }
  return out;
}

async function githubJson(url, { fetchImpl, token, timeoutMs }) {
  const ctrl = new AbortController();
  let timer;
  const expired = new Promise((_, reject) => { timer = setTimeout(() => { ctrl.abort(); reject(new Error('timeout')); }, timeoutMs); });
  try {
    const request = (async () => {
      const headers = { accept: 'application/vnd.github+json', 'user-agent': 'agent-harness-external-pin' };
      if (token) headers.authorization = `Bearer ${token}`;
      const res = await fetchImpl(url, { signal: ctrl.signal, headers });
      if (res.status !== 200) {
        const hint = res.status === 403 || res.status === 429 ? ' (¿límite de peticiones? define GITHUB_TOKEN)' : '';
        throw new Fail(`la API de GitHub respondió ${res.status} a ${url}${hint}`);
      }
      return res.json();
    })();
    return await Promise.race([request, expired]);
  } catch (err) {
    if (err instanceof Fail) throw err;
    throw new Fail(`no se pudo hablar con GitHub (${err?.message || err})`);
  } finally {
    clearTimeout(timer);
  }
}

function listSkillsOnDisk() {
  try {
    return readdirSync(join(ROOT, 'skills'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch { return []; }
}

export async function pinExternal({
  id, commit, repo, path, license, description, tags, profiles, exclude,
  file = EXTERNAL_FILE, fetchImpl = globalThis.fetch, skillIds = listSkillsOnDisk(),
  token = process.env.GITHUB_TOKEN, maxBytes = MAX_FILE_BYTES, timeoutMs = FETCH_TIMEOUT_MS,
} = {}) {
  try {
    if (typeof commit !== 'string' || !COMMIT_RE.test(commit)) {
      return fail(`el commit tiene que ser un SHA completo de 40 hex en minúscula, no una rama ni un tag (recibido: ${JSON.stringify(commit)}). `
        + 'Para resolver una rama: gh api repos/<owner>/<name>/commits/<rama> --jq .sha');
    }
    if (typeof id !== 'string' || !id) return fail('falta el id de la skill');
    if (typeof fetchImpl !== 'function') return fail('esta versión de Node no trae fetch (hace falta Node 18 o superior)');

    const catalog = loadExternalCatalog(file);
    const existing = catalog.find((e) => e.id === id);
    const cfg = {
      repo: repo ?? existing?.repo,
      path: path ?? existing?.path,
      license: license ?? existing?.license,
      description: description ?? existing?.description,
    };
    if (!cfg.repo) return fail('falta --repo owner/name (la entrada no existe todavía)');
    if (!REPO_RE.test(cfg.repo)) return fail(`--repo no válido (tiene que ser owner/name): ${JSON.stringify(cfg.repo)}`);
    if (typeof cfg.path !== 'string') return fail("falta --path (la carpeta de la skill dentro del repo; '' si está en la raíz)");
    if (!cfg.license) return fail('falta --license (la licencia SPDX que has comprobado en el repo; no se adivina)');
    if (!cfg.description) return fail('falta --description (el texto del catálogo lo escribimos nosotros, no se copia de la skill)');
    const skip = exclude ?? existing?.exclude ?? [];
    const badSkip = skip.filter((p) => typeof p !== 'string' || !SAFE_REL_RE.test(p));
    if (badSkip.length) return fail(`--exclude no válido (ruta relativa a la carpeta de la skill, sin '..', sin '\\' ni '/' inicial o doble): ${badSkip.map((p) => JSON.stringify(p)).join(', ')}`);
    if (skip.includes('SKILL.md')) return fail('--exclude no puede dejar fuera SKILL.md: sin él lo descargado no es una skill');
    const isSkipped = (rel) => skip.some((p) => rel === p || rel.startsWith(`${p}/`));

    // 2. Los ficheros de esa carpeta en ese commit.
    const tree = await githubJson(`https://api.github.com/repos/${cfg.repo}/git/trees/${commit}?recursive=1`, { fetchImpl, token, timeoutMs });
    if (tree.truncated) return fail('GitHub devolvió el árbol truncado (repo demasiado grande): acota --path a una carpeta más pequeña');
    const blobs = (tree.tree || []).filter((n) => n.type === 'blob');
    const prefix = cfg.path ? `${cfg.path}/` : '';
    const everything = blobs.filter((n) => n.path.startsWith(prefix)).map((n) => ({ rel: n.path.slice(prefix.length), size: n.size }));
    const inside = everything.filter((f) => !isSkipped(f.rel));
    const left = everything.filter((f) => isSkipped(f.rel));
    if (!inside.length) return fail(`no hay ningún fichero en ${cfg.repo}@${shortCommit(commit)} bajo "${cfg.path}"`);
    const tooBig = inside.filter((f) => Number.isFinite(f.size) && f.size > maxBytes);
    if (tooBig.length) return fail(`${tooBig.map((f) => `${f.rel} (${f.size} bytes)`).join(', ')}: pasa del límite de ${maxBytes} bytes por fichero; no es una skill, o hay que acotar --path`);
    const rels = inside.map((f) => f.rel).sort((x, y) => (x === 'SKILL.md' ? -1 : y === 'SKILL.md' ? 1 : x < y ? -1 : x > y ? 1 : 0));
    if (!rels.includes('SKILL.md')) return fail(`${cfg.path || '(raíz)'} no tiene SKILL.md en ese commit: no es una skill`);

    // 3. Descarga y hash de cada fichero. En memoria: si algo falla, no hay nada que deshacer.
    const base = { repo: cfg.repo, commit, path: cfg.path };
    const downloaded = [];
    for (const rel of rels) {
      const body = await downloadFile({ url: externalFileUrl(base, rel), file: rel, fetchImpl, maxBytes, timeoutMs });
      downloaded.push({ path: rel, sha256: sha256Of(body), text: body.toString('utf8') });
    }
    const files = downloaded.map(({ path: p, sha256 }) => ({ path: p, sha256 }));

    // 4. La licencia que hay en la raíz del repo en ese commit: se enseña, no se decide aquí.
    const report = [];
    report.push(`${id} → ${cfg.repo}@${shortCommit(commit)}  (carpeta: ${cfg.path || '(raíz)'})`);
    report.push(`licencia declarada: ${cfg.license}`);
    const licenseFile = blobs.filter((n) => !n.path.includes('/') && LICENSE_NAME.test(n.path)).map((n) => n.path).sort()[0];
    if (!licenseFile) {
      report.push('⚠️ no hay fichero de licencia en la raíz del repo en ese commit: confírmala a mano antes de aprobar');
    } else {
      try {
        const text = (await downloadFile({ url: externalFileUrl({ ...base, path: '' }, licenseFile), file: licenseFile, fetchImpl, maxBytes, timeoutMs })).toString('utf8');
        report.push(`licencia en la raíz del repo (${licenseFile}), primeras líneas, para comprobarla a mano:`);
        for (const line of text.split('\n').slice(0, LICENSE_LINES)) report.push(`  | ${line}`);
      } catch (err) {
        report.push(`⚠️ hay ${licenseFile} pero no se pudo leer (${err.message}): comprueba la licencia a mano`);
      }
    }
    report.push(`ficheros (${files.length}):`);
    if (left.length) {
      const sample = left.slice(0, 5).map((f) => f.rel).join(', ');
      report.push(`  (fuera por --exclude ${skip.join(', ')}: ${left.length} ficheros, p. ej. ${sample}${left.length > 5 ? ', …' : ''})`);
    }
    // Lo que no se ve en una terminal (bidi, ancho cero, bloque de etiquetas Unicode) y lo que da permisos a
    // la skill: la revisión humana es la barrera, así que se señala aquí en voz alta.
    for (const f of downloaded) {
      if (/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff\u{e0000}-\u{e007f}]/u.test(f.text)) {
        report.push(`⚠️ caracteres invisibles en ${f.path}: revísalo con un editor que los muestre`);
      }
      const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(f.text)?.[1] || '';
      for (const key of ['allowed-tools', 'hooks']) {
        if (new RegExp(`^${key}\\s*:`, 'm').test(front)) report.push(`⚠️ ${key} en el frontmatter de ${f.path}: da permisos a la skill, revísalo`);
      }
    }
    for (const f of files) report.push(`  ${f.sha256.slice(0, 12)}…  ${f.path}`);

    // 5. Qué cambia respecto al commit anterior.
    if (existing && existing.commit !== commit) {
      report.push(`diff de contenido ${shortCommit(existing.commit)} → ${shortCommit(commit)}:`);
      const previous = new Map();
      try {
        for (const f of existing.files) {
          previous.set(f.path, (await downloadFile({ url: externalFileUrl(existing, f.path), file: f.path, fetchImpl, maxBytes, timeoutMs })).toString('utf8'));
        }
      } catch (err) {
        previous.clear();
        report.push(`  ⚠️ no se pudo bajar la versión anterior para el diff (${err.message}): revisa el contenido entero a mano`);
      }
      if (previous.size) {
        const now = new Map(downloaded.map((f) => [f.path, f.text]));
        for (const [p, before] of previous) {
          if (!now.has(p)) report.push(`  - eliminado: ${p}`);
          else if (now.get(p) !== before) {
            report.push(`  ~ cambiado: ${p}`);
            for (const line of unifiedDiff(before, now.get(p))) report.push(`    ${line}`);
          }
        }
        for (const [p, text] of now) if (!previous.has(p)) report.push(`  + nuevo: ${p} (${text.split('\n').length} líneas)`);
      }
    } else if (existing) {
      report.push(`el commit ya era ${shortCommit(commit)}: se recalculan los hashes sin cambios de contenido que revisar`);
    }

    // 6. El catálogo resultante tiene que ser válido ANTES de tocar el fichero.
    const entry = existing
      ? {
        ...existing,
        repo: cfg.repo,
        commit,
        path: cfg.path,
        license: cfg.license,
        ...(description !== undefined ? { description } : {}),
        ...(tags ? { tags } : {}),
        ...(profiles ? { profiles } : {}),
        ...(skip.length ? { exclude: skip } : {}),
        files,
      }
      : {
        id, repo: cfg.repo, commit, path: cfg.path, license: cfg.license, description: cfg.description,
        ...(tags ? { tags } : {}),
        ...(profiles ? { profiles } : {}),
        ...(skip.length ? { exclude: skip } : {}),
        files,
      };
    const next = [...catalog.filter((e) => e.id !== id), entry].sort(byId);
    const errors = validateExternalCatalog(next, { skillIds });
    if (errors.length) return fail(`el catálogo resultante no es válido, no se escribe nada:\n  ${errors.join('\n  ')}`);

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
    report.push(`✅ ${file} actualizado. Revisa el diff y la licencia a mano antes de abrir el PR.`);
    return { ok: true, entry, previous: existing || null, report };
  } catch (err) {
    return fail(err instanceof Fail ? err.message : `error inesperado: ${err?.message || err}`);
  }
}

const USAGE = `uso: node scripts/external-pin.js <id> <commit-sha-de-40> [--repo owner/name] [--path carpeta] [--license SPDX]
                                    [--description "texto"] [--tags a,b] [--profiles ui,full] [--exclude carpeta,otra] [--file ruta.json]

Herramienta de mantenedor: fija una skill de terceros a un commit, calcula los sha256 y reescribe su entrada en
external/skills.json. No toca nada si algo falla. Una rama o un tag se rechazan: hace falta el SHA completo.
`;

function parseArgs(argv) {
  const flags = {};
  const positional = [];
  const valued = new Set(['repo', 'path', 'license', 'description', 'tags', 'profiles', 'exclude', 'file']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const name = arg.slice(2);
      if (!valued.has(name)) throw new Error(`opción desconocida: ${arg}`);
      if (i + 1 >= argv.length) throw new Error(`${arg} necesita un valor`);
      flags[name] = argv[++i];
    } else positional.push(arg);
  }
  return { flags, positional };
}

async function main() {
  let parsed;
  try { parsed = parseArgs(process.argv.slice(2)); } catch (err) {
    console.error(`external-pin: ${err.message}\n${USAGE}`);
    process.exit(1);
  }
  const { flags, positional } = parsed;
  if (positional.length !== 2) {
    console.error(`external-pin: faltan argumentos\n${USAGE}`);
    process.exit(1);
  }
  const list = (value) => (value === undefined ? undefined : value.split(',').map((s) => s.trim()).filter(Boolean));
  const result = await pinExternal({
    id: positional[0],
    commit: positional[1],
    repo: flags.repo,
    path: flags.path,
    license: flags.license,
    description: flags.description,
    tags: list(flags.tags),
    profiles: list(flags.profiles),
    exclude: list(flags.exclude),
    file: flags.file,
  });
  if (!result.ok) {
    console.error(`external-pin: ${result.reason}`);
    process.exit(1);
  }
  console.log(result.report.join('\n'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
