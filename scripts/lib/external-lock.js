// external-lock.js — `.agent-harness/external.lock.json`: de dónde salió cada skill externa instalada.
//
// La procedencia NO va en el frontmatter: editar el SKILL.md de terceros sería modificar su código y el
// hash dejaría de corresponder al original (ADR-001 D3). El lock es estado de máquina, igual que `.agent-harness/`.
// Formato: { "<id>": { "repo": "owner/name", "commit": "<40 hex>", "license": "MIT" } }
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const externalLockFile = (cwd = process.cwd()) => join(cwd, '.agent-harness', 'external.lock.json');

// Un lock ilegible se trata como vacío: es un registro derivado y `agent-harness add` lo reconstruye; lanzar aquí
// rompería `doctor` precisamente cuando hace falta.
export function readExternalLock(cwd = process.cwd()) {
  try {
    const raw = JSON.parse(readFileSync(externalLockFile(cwd), 'utf8'));
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

export function writeExternalLock(cwd, lock) {
  const file = externalLockFile(cwd);
  const ids = Object.keys(lock).sort();
  if (!ids.length) {
    // Sin entradas no se deja un fichero vacío: «no hay lock» y «lock vacío» significan lo mismo.
    rmSync(file, { force: true });
    return file;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(Object.fromEntries(ids.map((id) => [id, lock[id]])), null, 2) + '\n');
  return file;
}
