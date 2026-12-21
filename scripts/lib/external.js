// external.js — el descargador de skills de terceros.
//
// Es la única barrera entre texto que escribió otra persona y un agente que lo va a obedecer como
// instrucciones, así que hace una sola cosa y la hace sin concesiones:
//
//   1. pide cada fichero de la entrada a https://raw.githubusercontent.com/<repo>/<commit>/<path>/<file>,
//      con el SHA completo (nunca una rama: una rama cambia sin que nadie lo revise);
//   2. verifica el sha256 de CADA fichero contra el que está en external/skills.json;
//   3. solo si todos cuadran, escribe en una carpeta temporal y la mueve a `dest`.
//
// Un hash que no cuadra, un 404, un fichero demasiado grande, un corte de red o un tiempo agotado dejan
// `dest` como estaba (si había una versión anterior verificada, se queda) y devuelven `{ ok: false, reason }`.
// NUNCA lanza: instalar el resto del harness es lo que importa, y quien llama decide qué hacer con el aviso.
// No ejecuta nada de lo que baja. Sin dependencias: `fetch` (Node 18+), node:crypto y node:fs.
// Decisión y alternativas descartadas: docs/adr/ADR-001.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { COMMIT_RE } from './external-catalog.js';

export const MAX_FILE_BYTES = 1024 * 1024;
export const FETCH_TIMEOUT_MS = 20000;
const RAW_HOST = 'https://raw.githubusercontent.com';

// Lo que la validación del catálogo ya exige, repetido aquí a propósito: el descargador no confía en que
// quien lo llama (un test, otro script, un `external/skills.json` editado a mano) haya validado antes.
const REPO_SEGMENT = /^(?!\.{1,2}$)[A-Za-z0-9_.-]+$/;
const PATH_SEGMENT = /^(?!\.{1,2}$)[^/\\:?#%\x00-\x1f]+$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

const segmentsOk = (p, { allowEmpty = false } = {}) => {
  if (typeof p !== 'string') return false;
  if (p === '') return allowEmpty;
  return p.split('/').every((seg) => PATH_SEGMENT.test(seg));
};

const repoOk = (repo) => {
  if (typeof repo !== 'string') return false;
  const parts = repo.split('/');
  return parts.length === 2 && parts.every((part) => REPO_SEGMENT.test(part));
};

export class Fail extends Error {}

// null si la entrada es descargable; si no, el motivo en una frase.
function refuse(entry) {
  if (!entry || typeof entry !== 'object') return 'la entrada del catálogo externo no es un objeto';
  if (typeof entry.id !== 'string' || !ID_RE.test(entry.id)) return `id no válido: ${JSON.stringify(entry.id)}`;
  if (!repoOk(entry.repo)) return `repo no válido (tiene que ser owner/name): ${JSON.stringify(entry.repo)}`;
  if (typeof entry.commit !== 'string' || !COMMIT_RE.test(entry.commit)) {
    return `commit no válido: tiene que ser un SHA completo de 40 hex, nunca una rama ni un tag (${JSON.stringify(entry.commit)})`;
  }
  if (!segmentsOk(entry.path, { allowEmpty: true })) return `path no válido: ${JSON.stringify(entry.path)}`;
  if (!Array.isArray(entry.files) || !entry.files.length) return 'la entrada no lista ningún fichero';
  const seen = new Set();
  for (const file of entry.files) {
    if (!file || typeof file !== 'object') return 'files contiene algo que no es un fichero';
    if (!segmentsOk(file.path)) return `ruta de fichero no válida (relativa, sin '..' ni '\\'): ${JSON.stringify(file.path)}`;
    if (typeof file.sha256 !== 'string' || !SHA256_RE.test(file.sha256)) return `${file.path}: sha256 no válido`;
    // Windows y macOS no distinguen mayúsculas (y macOS normaliza Unicode): dos nombres que solo cambian
    // en eso serían el mismo fichero en disco y el segundo pisaría al primero ya verificado.
    const key = file.path.normalize('NFC').toLowerCase();
    if (seen.has(key)) return `${file.path}: fichero repetido (mismo nombre salvo mayúsculas o forma Unicode)`;
    seen.add(key);
  }
  if (!entry.files.some((f) => f.path === 'SKILL.md')) return 'la entrada no incluye SKILL.md: lo descargado no sería una skill';
  return null;
}

export function externalFileUrl(entry, file) {
  const [owner, name] = entry.repo.split('/');
  const parts = [owner, name, entry.commit, ...(entry.path ? entry.path.split('/') : []), ...file.split('/')];
  return `${RAW_HOST}/${parts.map(encodeURIComponent).join('/')}`;
}

async function readLimited(res, maxBytes, file) {
  const declared = Number(res.headers?.get?.('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Fail(`${file}: pesa ${declared} bytes y el límite es ${maxBytes}`);
  }
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch { /* ya está cortado */ }
        throw new Fail(`${file}: pasa del límite de ${maxBytes} bytes`);
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks.map((c) => Buffer.from(c)));
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength > maxBytes) throw new Fail(`${file}: pesa ${buf.byteLength} bytes y el límite es ${maxBytes}`);
  return buf;
}

// Una petición con tiempo máximo y tope de tamaño. Lanza `Fail` con un motivo legible; también la usa external-pin.
export async function downloadFile({ url, file, fetchImpl, maxBytes = MAX_FILE_BYTES, timeoutMs = FETCH_TIMEOUT_MS }) {
  const ctrl = new AbortController();
  let timedOut = false;
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => { timedOut = true; ctrl.abort(); reject(new Error('timeout')); }, timeoutMs);
  });
  try {
    return await Promise.race([
      (async () => {
        const res = await fetchImpl(url, { signal: ctrl.signal });
        if (res.status !== 200) throw new Fail(`${file}: HTTP ${res.status} al pedir ${url}`);
        return readLimited(res, maxBytes, file);
      })(),
      expired,
    ]);
  } catch (err) {
    if (err instanceof Fail) throw err;
    if (timedOut) throw new Fail(`${file}: se agotó el tiempo (${timeoutMs} ms) pidiendo ${url}`);
    throw new Fail(`${file}: error de red (${err?.message || err})`);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchExternalSkill({
  entry, dest, fetchImpl = globalThis.fetch, maxBytes = MAX_FILE_BYTES, timeoutMs = FETCH_TIMEOUT_MS,
} = {}) {
  let tmp = null;
  try {
    const refusal = refuse(entry);
    if (refusal) return { ok: false, reason: refusal };
    if (typeof dest !== 'string' || !dest) return { ok: false, reason: 'falta la carpeta de destino' };
    if (typeof fetchImpl !== 'function') return { ok: false, reason: 'esta versión de Node no trae fetch (hace falta Node 18 o superior)' };

    // 1+2. Todo en memoria y verificado ANTES de tocar el disco.
    const verified = [];
    for (const file of entry.files) {
      const url = externalFileUrl(entry, file.path);
      const body = await downloadFile({ url, file: file.path, fetchImpl, maxBytes, timeoutMs });
      const got = createHash('sha256').update(body).digest('hex');
      if (got !== file.sha256) {
        return { ok: false, reason: `${file.path}: el sha256 no cuadra (esperado ${file.sha256.slice(0, 12)}…, recibido ${got.slice(0, 12)}…); no se instala nada de ${entry.id || 'esta skill'}` };
      }
      verified.push({ path: file.path, body });
    }

    // 3. Carpeta temporal junto al destino (mismo disco: el rename es atómico) y movimiento final.
    const parent = dirname(dest);
    mkdirSync(parent, { recursive: true });
    tmp = mkdtempSync(join(parent, `.${basename(dest)}.tmp-`));
    for (const file of verified) {
      const target = join(tmp, ...file.path.split('/'));
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, file.body);
    }
    let previous = null;
    if (existsSync(dest)) {
      previous = `${tmp}.old`;
      renameSync(dest, previous);
    }
    try {
      renameSync(tmp, dest);
    } catch (err) {
      if (previous) renameSync(previous, dest);
      throw err;
    }
    tmp = null;
    if (previous) rmSync(previous, { recursive: true, force: true });
    return { ok: true, files: verified.map((f) => f.path) };
  } catch (err) {
    return { ok: false, reason: err instanceof Fail ? err.message : `no se pudo escribir ${dest}: ${err?.message || err}` };
  } finally {
    if (tmp) rmSync(tmp, { recursive: true, force: true });
  }
}
