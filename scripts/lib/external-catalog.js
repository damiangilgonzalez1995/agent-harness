// external-catalog.js — el catálogo de skills de terceros (external/skills.json) y sus reglas.
//
// El código de estas skills NO viaja en el paquete: solo el repo, el commit fijado, la lista de
// ficheros y el sha256 de cada uno. Lo que se instala sale de ahí y se verifica contra esos hashes
// (scripts/lib/external.js). La decisión y lo que se descartó: docs/adr/ADR-001.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const EXTERNAL_FILE = join(ROOT, 'external', 'skills.json');
const SCHEMA_FILE = join(ROOT, 'schema', 'external.schema.json');

export const COMMIT_RE = /^[0-9a-f]{40}$/;
// Igual que el patrón de `repo` en schema/external.schema.json.
export const REPO_RE = /^(?!\.{1,2}\/)[A-Za-z0-9_.-]+\/(?!\.{1,2}$)[A-Za-z0-9_.-]+$/;

// Ruta relativa a la carpeta de la skill (la de `files[].path` y `exclude[]` en el esquema).
export const SAFE_REL_RE = /^(?!\.{1,2}(?:\/|$))[^/\\:?#%\x00-\x1f]+(?:\/(?!\.{1,2}(?:\/|$))[^/\\:?#%\x00-\x1f]+)*$/;

export const shortCommit = (commit) => String(commit).slice(0, 7);
export const externalUpstream = (entry) => `${entry.repo}@${shortCommit(entry.commit)}`;

// Lo que se enseña junto a una skill externa (catálogo, listados, docs). Vacío para una skill propia.
export const externalMark = (skill) => (skill?.source === 'external' ? `externa · ${skill.upstream} · ${skill.license}` : '');

// Lista vacía si el fichero no existe: un paquete sin externas es un paquete válido. Un JSON roto SÍ
// lanza: callar aquí dejaría pasar un catálogo corrupto como si estuviera vacío.
export function loadExternalCatalog(file = EXTERNAL_FILE) {
  let raw;
  try { raw = readFileSync(file, 'utf8'); } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  return JSON.parse(raw);
}

let compiled;
function schemaValidator() {
  if (!compiled) {
    const ajv = new Ajv({ allErrors: true });
    compiled = ajv.compile(JSON.parse(readFileSync(SCHEMA_FILE, 'utf8')));
  }
  return compiled;
}

// Lo que dice una regla de patrón, en cristiano: el texto de Ajv enseña la expresión regular entera.
const PATTERN_HINTS = {
  id: 'tiene que ser minúsculas, números y guiones',
  repo: 'tiene que ser owner/name',
  commit: 'tiene que ser un SHA completo de 40 hex en minúscula (nunca una rama ni un tag)',
  sha256: 'tiene que ser 64 hex en minúscula',
  path: "tiene que ser una ruta relativa, sin '..', sin '\\', sin ':' ni '/' inicial o doble",
};

const labelOf = (entries, index) => {
  const id = Array.isArray(entries) ? entries[index]?.id : undefined;
  return typeof id === 'string' && id ? id : `external[${index}]`;
};

// Devuelve la lista de errores (vacía = válido). Nunca lanza por una entrada mala.
export function validateExternalCatalog(entries, { skillIds = [] } = {}) {
  if (!Array.isArray(entries)) return ['external/skills.json: tiene que ser una lista de entradas'];
  const validate = schemaValidator();
  const errors = [];
  if (!validate(entries)) {
    for (const e of validate.errors) {
      const parts = e.instancePath.split('/').filter(Boolean);
      const label = /^\d+$/.test(parts[0] || '') ? labelOf(entries, Number(parts[0])) : 'external';
      const where = parts.slice(1).join('.') || (e.params?.missingProperty ? '' : '(entrada)');
      const missing = e.keyword === 'required' ? ` ${e.params.missingProperty}` : '';
      const extra = e.keyword === 'additionalProperties' ? ` ${e.params.additionalProperty}` : '';
      const text = e.keyword === 'pattern' ? PATTERN_HINTS[parts[parts.length - 1]] || e.message : e.message;
      errors.push(`${label}: ${where}${missing}${extra} ${text}`.replace(/\s+/g, ' ').trim());
    }
  }
  const onDisk = new Set(skillIds);
  const seen = new Set();
  entries.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return;
    const id = entry.id;
    if (typeof id === 'string' && id) {
      if (onDisk.has(id)) errors.push(`${id}: el id coincide con una carpeta de skills/ — una skill es propia o externa, no las dos`);
      if (seen.has(id)) errors.push(`${id}: id repetido en external/skills.json`);
      seen.add(id);
    }
    const label = labelOf(entries, index);
    if (Array.isArray(entry.files)) {
      const paths = new Set();
      for (const file of entry.files) {
        const p = file?.path;
        if (typeof p !== 'string') continue;
        const key = p.normalize('NFC').toLowerCase();
        if (paths.has(key)) errors.push(`${label}: files repetido (mismo nombre salvo mayúsculas o forma Unicode): ${p}`);
        paths.add(key);
      }
      const hasSkillMd = entry.files.some((f) => f?.path === 'SKILL.md');
      if (entry.files.length && !hasSkillMd) errors.push(`${label}: files tiene que incluir SKILL.md, o lo descargado no es una skill`);
    }
  });
  return errors;
}
