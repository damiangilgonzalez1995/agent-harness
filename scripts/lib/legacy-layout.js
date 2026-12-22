// Migración del layout de la 1.3.x (nombre viejo «rsc») al de la 1.4.0 (agent-harness). ADR-003.
//
// Hasta la 1.3.40 el harness guardaba su estado en `.rsc/`, la decisión del equipo en `.rsc.json`, el
// bootstrap de los hooks en `.claude/rsc-bootstrap.mjs`, y marcaba lo suyo con `rsc-…`. Desde la 1.4.0
// todo eso se llama `agent-harness`. Este módulo es lo ÚNICO que todavía escribe los nombres viejos:
// los necesita para reconocerlos.
//
// Reglas:
//   - corre antes de cualquier comando que toque el proyecto (install, sync, update, doctor, repair…);
//   - no destruye: mueve, y si ya existen las dos cosas se queda la nueva, guarda lo viejo que choca
//     en `.agent-harness/backups/` y avisa;
//   - es idempotente: en un proyecto ya migrado no encuentra nada que hacer y no dice nada.
import {
  cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync,
  statSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BOOTSTRAP_SOURCE = join(HERE, '..', '..', 'targets', 'clone-bootstrap.mjs');

export const LEGACY_DIR = '.rsc';
export const LEGACY_MANIFEST = '.rsc.json';
export const LEGACY_BOOTSTRAP = '.claude/rsc-bootstrap.mjs';
export const NEW_BOOTSTRAP = '.claude/agent-harness-bootstrap.mjs';
export const LEGACY_KNOWLEDGE_BRANCH = 'rsc/knowledge';
export const LEGACY_IGNORE_HEADER = '# rsc local state (hooks, seals, logs) and managed skill links — machine-local';
export const LEGACY_HOOK_MARKER = '# rsc-managed worktree cleanup (post-merge) v1';
export const LEGACY_MARKS = Object.freeze({
  suggestStart: '<!-- rsc-suggest:start -->',
  suggestEnd: '<!-- rsc-suggest:end -->',
  shadow: '<!-- rsc:claude-md-shadow -->',
  memory: 'rsc-memory:managed',
  knowledge: 'rsc-knowledge:managed',
});

// Carpetas de skills por asistente que se llamaban `<carpeta>/rsc`.
const LEGACY_TARGET_ROOTS = ['.codex', '.opencode', '.amp', '.jules', '.zed', '.gemini', '.antigravity', '.github',
  '.windsurf', '.clinerules', '.roo', '.continue', '.junie', '.kiro', '.aider'];
// Donde vive el `.rsc-state.json` de cada asistente (además de las carpetas de arriba).
const STATE_DIRS = ['.claude/skills', '.cursor/rules', ...LEGACY_TARGET_ROOTS.map((d) => `${d}/agent-harness`)];
// Ficheros que el instalador creó con «rsc» en el nombre.
const RENAMED_FILES = [
  ['.cursor/rules/rsc-suggest.mdc', '.cursor/rules/agent-harness-suggest.mdc'],
  ['.cursor/rules/rsc-memory.mdc', '.cursor/rules/agent-harness-memory.mdc'],
  ['.windsurf/rules/rsc-suggest.md', '.windsurf/rules/agent-harness-suggest.md'],
  ['.clinerules/rsc-suggest.md', '.clinerules/agent-harness-suggest.md'],
  ['.roo/rules/rsc-suggest.md', '.roo/rules/agent-harness-suggest.md'],
  ['.continue/rules/rsc-suggest.md', '.continue/rules/agent-harness-suggest.md'],
  ['.kiro/steering/rsc-suggest.md', '.kiro/steering/agent-harness-suggest.md'],
  ['.opencode/plugins/rsc-memory.js', '.opencode/plugins/agent-harness-memory.js'],
  ['.opencode/plugins/rsc-knowledge.js', '.opencode/plugins/agent-harness-knowledge.js'],
  ['docs/.rscignore', 'docs/.agent-harness-ignore'],
  ['docs/raw/worklog/.rsc-memory', 'docs/raw/worklog/.agent-harness-memory'],
];
// Ficheros del proyecto en los que el instalador dejó rutas o marcas con el nombre viejo.
const REWRITTEN_FILES = [
  '.claude/settings.json', '.claude/settings.local.json', '.codex/hooks.json', '.cursor/hooks.json',
  '.gemini/settings.json', '.gitignore', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'CONVENTIONS.md', 'DESIGN.md',
  '.github/copilot-instructions.md', '.junie/guidelines.md', '.antigravity/AGENTS.md',
];

/**
 * Traduce rutas, marcas y nombres del layout viejo al nuevo, dentro de un texto. Solo toca formas que
 * el harness escribió: `.rsc` como carpeta o prefijo de fichero, `<carpeta>/rsc`, las marcas
 * `rsc-…`/`rsc:…` y la rama `rsc/knowledge`. Nunca toca `skills/rsc/suggest` (el hook de la 0.1, que
 * se reconoce y se retira por su cuenta) ni «RSC» de React.
 */
export function legacyToCurrent(text) {
  return String(text)
    .replace(/rsc-bootstrap\.mjs/g, 'agent-harness-bootstrap.mjs')
    .replace(/\.rsc-state\.json/g, '.agent-harness-state.json')
    .replace(/\.rscignore/g, '.agent-harness-ignore')
    .replace(/post-merge\.rsc-local/g, 'post-merge.agent-harness-local')
    .replace(/\.rsc-(?=memory|probe)/g, '.agent-harness-')
    .replace(/(^|[^\w.-])\.rsc(?![\w-])/gm, '$1.agent-harness')
    .replace(/(\.[a-z]+[/\\]{1,2})rsc(?![\w-])/g, '$1agent-harness')
    .replace(/\brsc\/knowledge\b/g, 'agent-harness/knowledge')
    .replace(/(^|[^\w-])rsc-(suggest|memory|knowledge|managed)\b/gm, '$1agent-harness-$2')
    .replace(/(^|[^\w-])rsc:(design-md|claude-md-shadow)/gm, '$1agent-harness:$2')
    .replace(/# rsc local state/g, '# agent-harness local state')
    .replace(/(['"])rsc\.(memory|knowledge)\1/g, '$1agent-harness.$2$1')
    .replace(/\bRsc(Memory|Knowledge)Plugin\b/g, 'AgentHarness$1Plugin');
}

/** ¿Queda algo del layout viejo en este proyecto? Barato: solo mira lo que delata una 1.3.x. */
export function hasLegacyLayout(cwd = process.cwd()) {
  return legacyStateDir(cwd) || existsSync(join(cwd, LEGACY_MANIFEST))
    || existsSync(join(cwd, ...LEGACY_BOOTSTRAP.split('/')));
}

// `.rsc/` con esta marca dentro no es estado viejo: son los reenvíos que deja la propia migración.
const FORWARDERS_MARK = '.agent-harness-forwarders';
const legacyStateDir = (cwd) => existsSync(join(cwd, LEGACY_DIR)) && !existsSync(join(cwd, LEGACY_DIR, FORWARDERS_MARK));

const git = (cwd, args) => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { return null; }
};

const stamp = (now) => now.toISOString().replace(/[:.]/g, '-');

// Mueve un fichero o carpeta. Si el destino ya existe, fusiona sin pisar: lo que solo está en el viejo
// pasa al nuevo, y lo que choca se guarda aparte en `keep` (si se da) para que nada se pierda.
function moveInto(from, to, keep, report) {
  if (!existsSync(to)) {
    mkdirSync(dirname(to), { recursive: true });
    try {
      renameSync(from, to);
    } catch {
      // Windows no deja renombrar una carpeta con un fichero abierto (EPERM/EBUSY): copiar y borrar.
      cpSync(from, to, { recursive: true, verbatimSymlinks: true });
      rmSync(from, { recursive: true, force: true });
    }
    return;
  }
  const fromIsDir = lstatSync(from).isDirectory();
  const toIsDir = lstatSync(to).isDirectory();
  if (fromIsDir && toIsDir) {
    for (const name of readdirSync(from)) moveInto(join(from, name), join(to, name), keep && join(keep, name), report);
    rmSync(from, { recursive: true, force: true });
    return;
  }
  // Las dos existen y son ficheros (o de distinto tipo): se queda la nueva.
  let same = false;
  try { same = !fromIsDir && !toIsDir && readFileSync(from).equals(readFileSync(to)); } catch { /* distintos */ }
  if (!same && keep) {
    mkdirSync(dirname(keep), { recursive: true });
    cpSync(from, keep, { recursive: true, verbatimSymlinks: true });
    report.conflicts.push(from);
  }
  rmSync(from, { recursive: true, force: true });
}

function rewriteFile(file, report, cwd) {
  if (!existsSync(file)) return;
  let stat;
  try { stat = lstatSync(file); } catch { return; }
  if (!stat.isFile()) return;
  const before = readFileSync(file, 'utf8');
  const after = legacyToCurrent(before);
  if (after === before) return;
  writeFileSync(file, after);
  report.rewritten.push(relativeTo(cwd, file));
}

const relativeTo = (cwd, file) => (file.startsWith(cwd) ? file.slice(cwd.length + 1).split('\\').join('/') : file);

// Los enlaces de skill de macOS/Linux son relativos y apuntaban a `.rsc/skills/<id>`: se rehacen.
function relinkDir(dir, report, cwd) {
  if (!existsSync(dir)) return;
  let names = [];
  try { names = readdirSync(dir); } catch { return; }
  for (const name of names) {
    const path = join(dir, name);
    let stat;
    try { stat = lstatSync(path); } catch { continue; }
    if (!stat.isSymbolicLink()) continue;
    const link = readlinkSync(path);
    const next = legacyToCurrent(link);
    if (next === link) continue;
    unlinkSync(path);
    symlinkSync(next, path, process.platform === 'win32' ? 'junction' : 'dir');
    report.relinked.push(relativeTo(cwd, path));
  }
}

function gitPath(cwd, name) {
  const value = git(cwd, ['rev-parse', '--git-path', name]);
  if (!value) return null;
  return isAbsolute(value) ? value : resolve(cwd, value);
}

/**
 * Lleva un proyecto del layout de la 1.3.x al de la 1.4.0. Devuelve qué hizo; `migrated` es false
 * cuando no había nada viejo. Con `dryRun` solo dice si haría algo.
 */
export function migrateLegacyLayout(cwd = process.cwd(), { dryRun = false, now = new Date() } = {}) {
  const report = { migrated: false, moved: [], rewritten: [], relinked: [], conflicts: [], warnings: [], removed: [] };
  const legacyDir = join(cwd, LEGACY_DIR);
  const newDir = join(cwd, '.agent-harness');
  const legacyBootstrap = join(cwd, ...LEGACY_BOOTSTRAP.split('/'));
  const newBootstrap = join(cwd, ...NEW_BOOTSTRAP.split('/'));

  retireBootstrapShim(cwd, now, report, dryRun);
  retireForwarders(cwd, now, report, dryRun);
  if (!legacyStateDir(cwd) && !existsSync(join(cwd, LEGACY_MANIFEST))
    && !(existsSync(legacyBootstrap) && !isShim(legacyBootstrap))) {
    return report;
  }
  report.migrated = true;
  if (dryRun) return report;

  const keep = join(newDir, 'backups', `rsc-${stamp(now)}`);

  // Los scripts a los que un hook llama directamente por `.rsc/…` (memoria y conocimiento, sin pasar por
  // el bootstrap): se apuntan ahora, antes de reescribir nada.
  const direct = new Set();
  for (const file of REWRITTEN_FILES.filter((f) => f.endsWith('.json'))) {
    try {
      const text = readFileSync(join(cwd, ...file.split('/')), 'utf8');
      for (const m of text.matchAll(/(?<!rsc-bootstrap\.mjs[^\n]{0,200})[/\\"'\s]\.rsc[/\\]+([\w.-]+\.mjs)/g)) direct.add(m[1]);
    } catch { /* no existe */ }
  }

  // 1. La carpeta de estado.
  if (legacyStateDir(cwd)) {
    const both = existsSync(newDir);
    moveInto(legacyDir, newDir, join(keep, LEGACY_DIR), report);
    report.moved.push(both ? '.rsc → .agent-harness (fusionadas)' : '.rsc → .agent-harness');
  }

  // 2. La decisión del equipo. Si ya hay una nueva, manda la nueva.
  const legacyManifest = join(cwd, LEGACY_MANIFEST);
  const newManifest = join(cwd, '.agent-harness.json');
  if (existsSync(legacyManifest)) {
    if (!existsSync(newManifest)) {
      renameSync(legacyManifest, newManifest);
      report.moved.push('.rsc.json → .agent-harness.json');
    } else {
      const same = readFileSync(legacyManifest).equals(readFileSync(newManifest));
      if (!same) {
        mkdirSync(keep, { recursive: true });
        cpSync(legacyManifest, join(keep, LEGACY_MANIFEST));
        report.conflicts.push(LEGACY_MANIFEST);
        report.warnings.push(`Había .rsc.json y .agent-harness.json a la vez: manda .agent-harness.json; el viejo queda en ${relativeTo(cwd, keep)}.`);
      }
      rmSync(legacyManifest, { force: true });
    }
  }

  // 3. Las carpetas de skills por asistente (`.codex/rsc` → `.codex/agent-harness`, …).
  for (const base of LEGACY_TARGET_ROOTS) {
    const from = join(cwd, base, 'rsc');
    if (!existsSync(from)) continue;
    moveInto(from, join(cwd, base, 'agent-harness'), join(keep, base, 'rsc'), report);
    report.moved.push(`${base}/rsc → ${base}/agent-harness`);
  }

  // 4. El inventario de cada asistente: nombre nuevo y rutas nuevas dentro.
  for (const dir of STATE_DIRS) {
    const from = join(cwd, ...dir.split('/'), '.rsc-state.json');
    const to = join(cwd, ...dir.split('/'), '.agent-harness-state.json');
    if (existsSync(from)) moveInto(from, to, null, report);
    rewriteFile(to, report, cwd);
    relinkDir(join(cwd, ...dir.split('/')), report, cwd);
  }

  // 5. Ficheros con «rsc» en el nombre.
  for (const [from, to] of RENAMED_FILES) {
    const src = join(cwd, ...from.split('/'));
    if (!existsSync(src)) continue;
    moveInto(src, join(cwd, ...to.split('/')), join(keep, ...from.split('/')), report);
    report.moved.push(`${from} → ${to}`);
    rewriteFile(join(cwd, ...to.split('/')), report, cwd);
  }

  // 6. Hooks, marcas y .gitignore.
  for (const file of REWRITTEN_FILES) rewriteFile(join(cwd, ...file.split('/')), report, cwd);

  // 7. Los scripts que ya estaban instalados: se quedan coherentes con la carpeta nueva hasta que el
  //    siguiente install/sync los sustituya por los de esta versión.
  if (existsSync(newDir)) {
    for (const name of readdirSync(newDir)) {
      if (/\.(mjs|js|json|md)$/.test(name)) rewriteFile(join(newDir, name), report, cwd);
    }
  }

  // 8. El bootstrap de los hooks. El viejo se queda unas horas como copia del nuevo: una sesión de
  //    Claude Code abierta antes de migrar guarda los hooks viejos y los sigue llamando por ese nombre.
  if (existsSync(legacyBootstrap) || existsSync(newBootstrap)) {
    mkdirSync(dirname(newBootstrap), { recursive: true });
    cpSync(BOOTSTRAP_SOURCE, newBootstrap);
    if (existsSync(legacyBootstrap)) {
      cpSync(BOOTSTRAP_SOURCE, legacyBootstrap);
      report.moved.push(`${LEGACY_BOOTSTRAP} → ${NEW_BOOTSTRAP}`);
    }
  }

  // 8b. Lo mismo para los hooks que llaman a `.rsc/<script>` sin bootstrap: un reenvío por script.
  writeForwarders(cwd, direct, newDir);

  // 9. Git: la memoria privada, las exclusiones locales y el hook post-merge.
  const privateMemory = gitPath(cwd, 'rsc-memory');
  if (privateMemory && existsSync(privateMemory)) {
    moveInto(privateMemory, join(dirname(privateMemory), 'agent-harness-memory'), null, report);
    report.moved.push('.git/rsc-memory → .git/agent-harness-memory');
  }
  const exclude = gitPath(cwd, 'info/exclude');
  if (exclude) rewriteFile(exclude, report, cwd);
  const hooks = gitPath(cwd, 'hooks');
  if (hooks) {
    const postMerge = join(hooks, 'post-merge');
    if (existsSync(postMerge) && readFileSync(postMerge, 'utf8').includes(LEGACY_HOOK_MARKER)) rewriteFile(postMerge, report, cwd);
    const chained = join(hooks, 'post-merge.rsc-local');
    if (existsSync(chained)) moveInto(chained, join(hooks, 'post-merge.agent-harness-local'), null, report);
  }

  if (report.conflicts.length && !report.warnings.length) {
    report.warnings.push(`Había nombres viejos y nuevos a la vez: manda lo nuevo; lo viejo que no coincidía queda en ${relativeTo(cwd, keep)}.`);
  }
  return report;
}

// El bootstrap viejo, convertido en copia del nuevo, se retira cuando ya no lo nombra ningún settings
// y ha pasado un día desde que se escribió: para entonces la sesión que lo necesitaba ya se ha cerrado.
const SHIM_GRACE_MS = 24 * 60 * 60 * 1000;
function isShim(file) {
  try {
    // El bootstrap de la 1.3.x pedía `@damiangilgonzalez/harness`; desde la 1.4.0 lleva el nombre nuevo.
    return readFileSync(file, 'utf8').includes("'@damiangilgonzalez/agent-harness'");
  } catch { return false; }
}
function retireBootstrapShim(cwd, now, report, dryRun) {
  const shim = join(cwd, ...LEGACY_BOOTSTRAP.split('/'));
  if (!existsSync(shim) || !isShim(shim) || legacyStateDir(cwd)) return;
  for (const name of ['settings.json', 'settings.local.json']) {
    const file = join(cwd, '.claude', name);
    if (existsSync(file) && readFileSync(file, 'utf8').includes('rsc-bootstrap')) return;
  }
  let age = 0;
  try { age = now.getTime() - statSync(shim).mtimeMs; } catch { return; }
  if (age < SHIM_GRACE_MS) return;
  if (!dryRun) rmSync(shim, { force: true });
  report.removed.push(LEGACY_BOOTSTRAP);
}

// Un reenvío mínimo: hace lo mismo que el bootstrap al delegar (argv[1] apunta al script real, porque los
// hooks comprueban que se ejecutan a sí mismos) y nada más.
const forwarder = (name) => `// Puesto por agent-harness al migrar .rsc → .agent-harness (ADR-003). Solo sirve a una sesión abierta
// antes de migrar, que aún llama a los hooks por la ruta vieja. Se borra solo pasado un día.
import { realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const target = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..', '.agent-harness', ${JSON.stringify(name)}));
process.argv[1] = target;
await import(pathToFileURL(target).href);
`;
function writeForwarders(cwd, names, newDir) {
  const live = [...names].filter((name) => existsSync(join(newDir, name)));
  if (!live.length) return;
  const dir = join(cwd, LEGACY_DIR);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, FORWARDERS_MARK), 'Reenvíos temporales de agent-harness. Se borran solos.\n');
  // Que git no los enseñe: la línea `.rsc/` del .gitignore ya se ha reescrito.
  writeFileSync(join(dir, '.gitignore'), '*\n');
  for (const name of live) writeFileSync(join(dir, name), forwarder(name));
}
function retireForwarders(cwd, now, report, dryRun) {
  const dir = join(cwd, LEGACY_DIR);
  const mark = join(dir, FORWARDERS_MARK);
  if (!existsSync(mark)) return;
  let age = 0;
  try { age = now.getTime() - statSync(mark).mtimeMs; } catch { return; }
  if (age < SHIM_GRACE_MS) return;
  if (!dryRun) rmSync(dir, { recursive: true, force: true });
  report.removed.push(`${LEGACY_DIR}/`);
}

/** La línea que se le enseña a la persona, o null si no hubo nada que migrar. */
export function migrationNotice(report) {
  if (!report?.migrated) return null;
  const lines = ['Migrado .rsc → .agent-harness'];
  for (const w of report.warnings) lines.push(`  ! ${w}`);
  return lines.join('\n');
}

/** Atajo para los comandos: migra si hace falta y lo dice por stderr (stdout puede ser JSON). */
export function migrateIfNeeded(cwd = process.cwd(), { dryRun = false, write = (s) => process.stderr.write(s) } = {}) {
  let report;
  try {
    report = migrateLegacyLayout(cwd, { dryRun });
  } catch (err) {
    write(`agent-harness: no he podido migrar .rsc → .agent-harness (${err.message}). Lo viejo sigue en su sitio.\n`);
    return null;
  }
  if (report.migrated) {
    write(dryRun ? 'Se migraría .rsc → .agent-harness\n' : `${migrationNotice(report)}\n`);
  }
  return report;
}
