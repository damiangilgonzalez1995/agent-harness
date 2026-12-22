// Una copia desechable del repo (solo lo versionado) para ejecutar los scripts como programa principal
// sin tocar manifest.json ni external/skills.json reales, que otros tests leen en paralelo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function copyRepo(prefix = 'agent-harness-repo-copy-') {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  const files = execFileSync('git', ['ls-files'], { cwd: REPO_ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const rel of files) {
    const dest = join(dir, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, readFileSync(join(REPO_ROOT, rel)));
  }
  // Los imports de paquetes (ajv...) resuelven por node_modules hacia arriba: se enlaza, no se copia.
  symlinkSync(join(REPO_ROOT, 'node_modules'), join(dir, 'node_modules'), 'junction');
  return dir;
}
