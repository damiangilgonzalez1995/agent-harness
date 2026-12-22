// external-install.js — lo que `applyInstall` hace distinto con una skill externa (ADR-001).
//
// Una propia se copia de `skills/<id>` del paquete. Una externa se descarga de su repo, fijada a un
// commit y verificada por hash (scripts/lib/external.js), y su marca en `.agent-harness/.base-versions.json` es
// `ext:<commit>` en vez de la versión del CLI: subir la versión del harness no vuelve a bajarla, cambiar
// el commit fijado sí. Nada de aquí lanza: un fallo es un aviso y el resto de la instalación sigue.
import { existsSync } from 'node:fs';
import { baseDir } from '../../targets/index.js';
import { externalUpstream } from './external-catalog.js';
import { fetchExternalSkill } from './external.js';

export const externalMarkFor = (entry) => `ext:${entry.commit}`;

// El descargador por defecto. AGENT_HARNESS_EXTERNAL_OFFLINE=1 salta las externas sin intentar la red: sirve en un
// avión y en cualquier test que ejecute una instalación real con el catálogo del paquete.
export async function defaultDownload(args) {
  if (/^(1|true|yes)$/i.test((process.env.AGENT_HARNESS_EXTERNAL_OFFLINE ?? process.env.RSC_EXTERNAL_OFFLINE) || '')) return { ok: false, reason: 'modo sin conexión (AGENT_HARNESS_EXTERNAL_OFFLINE está activo)' };
  return fetchExternalSkill(args);
}

export const externalWarning = (id, reason) => `⚠️ no se pudo instalar ${id}: ${reason}; reintenta con agent-harness add ${id}`;

// Lo que haría falta descargar para instalar `skillIds`: las externas cuya base no está al commit fijado.
export function pendingExternalDownloads({ skillIds, catalog, cwd, baseVersions, ownIds = () => false }) {
  const byId = new Map(catalog.map((e) => [e.id, e]));
  return skillIds
    .filter((id) => byId.has(id) && !ownIds(id))
    .map((id) => byId.get(id))
    .filter((e) => baseVersions[e.id] !== externalMarkFor(e) || !existsSync(baseDir(e.id, cwd)))
    .map((e) => ({ id: e.id, repo: e.repo, commit: e.commit, license: e.license }));
}

// Deja `.agent-harness/skills/<id>` al commit fijado. Muta `baseVersions` y `lock` solo cuando lo consigue.
export async function ensureExternalBase({ entry, cwd, baseVersions, lock, download = defaultDownload, notify = () => {} }) {
  const dest = baseDir(entry.id, cwd);
  const mark = externalMarkFor(entry);
  if (baseVersions[entry.id] !== mark || !existsSync(dest)) {
    notify(`↓ ${entry.id}: ${externalUpstream(entry)} (${entry.license})`);
    let result;
    try {
      result = await download({ entry, dest });
    } catch (err) {
      result = { ok: false, reason: err?.message || String(err) };
    }
    if (!result?.ok) return { ok: false, reason: result?.reason || 'descarga fallida' };
    baseVersions[entry.id] = mark;
  }
  lock[entry.id] = { repo: entry.repo, commit: entry.commit, license: entry.license };
  return { ok: true, dest };
}

