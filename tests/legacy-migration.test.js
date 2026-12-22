import './helpers/offline.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync,
  utimesSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { applyInstall } from '../scripts/install-apply.js';
import { legacyToCurrent, migrateLegacyLayout } from '../scripts/lib/legacy-layout.js';
import { otherLayout } from '../targets/clone-bootstrap.mjs';
import { exchangeBranch } from '../targets/knowledge-sync.mjs';
import { installedVersion } from '../scripts/lib/versions.js';
import { foldIgnoreBlocks } from '../scripts/install-apply.js';
import * as mdBlock from '../targets/_md-block.js';

// La 1.4.0 cambia el nombre de todo lo que el harness deja en un proyecto (ADR-003, «Migración
// automática»). Estos tests construyen un proyecto con el layout de la 1.3.x y comprueban que el primer
// comando lo migra sin perder nada, que los hooks siguen arrancando —también los que una sesión abierta
// antes de migrar tiene guardados— y que una segunda ejecución ya no hace nada.

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, '..', 'scripts', 'agent-harness.js');
const BOOTSTRAP = join(HERE, '..', 'targets', 'clone-bootstrap.mjs');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function project(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'agent-harness-mig-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-qb', 'main');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'config', 'user.email', 'test@example.com');
  writeFileSync(join(root, 'README.md'), 'fixture\n');
  git(root, 'add', 'README.md');
  git(root, 'commit', '-qm', 'fixture');
  return root;
}

// Lo que escribía la 1.3.x, sacado de lo que escribe esta versión con los nombres al revés.
const toLegacy = (text) => String(text)
  .replaceAll('agent-harness-bootstrap.mjs', 'rsc-bootstrap.mjs')
  .replaceAll('.agent-harness-state.json', '.rsc-state.json')
  .replaceAll('.agent-harness.json', '.rsc.json')
  .replaceAll('/.agent-harness/', '/.rsc/')
  .replaceAll('".agent-harness/', '".rsc/')
  .replace(/^\.agent-harness\/$/gm, '.rsc/')
  .replaceAll('.codex/agent-harness', '.codex/rsc')
  .replaceAll('agent-harness-suggest:', 'rsc-suggest:')
  .replaceAll('agent-harness-memory:managed', 'rsc-memory:managed')
  .replaceAll('agent-harness-knowledge:managed', 'rsc-knowledge:managed')
  .replaceAll('# agent-harness local state', '# rsc local state');

function rewrite(file, fn) {
  if (existsSync(file)) writeFileSync(file, fn(readFileSync(file, 'utf8')));
}

/** Un proyecto instalado con Claude Code y Codex, llevado al layout de la 1.3.x. */
async function legacyProject(t) {
  const root = project(t);
  await applyInstall({ skillIds: ['orient', 'suggest'], target: 'claude', cwd: root, home: root });
  await applyInstall({ skillIds: ['orient', 'suggest'], target: 'codex', cwd: root, home: root });
  const state = join(root, '.agent-harness');
  mkdirSync(join(state, 'memory', 'sessions'), { recursive: true });
  writeFileSync(join(state, 'memory', 'sessions', 'nota.json'), '{"lo":"que hice ayer"}\n');
  writeFileSync(join(state, '.no-gitmoji'), '');

  for (const f of ['.claude/settings.json', '.claude/settings.local.json', '.gitignore', 'AGENTS.md', '.agent-harness.json']) {
    rewrite(join(root, ...f.split('/')), toLegacy);
  }
  for (const name of readdirSync(state)) if (/\.(mjs|json)$/.test(name)) rewrite(join(state, name), toLegacy);
  renameSync(join(root, '.claude', 'skills', '.agent-harness-state.json'), join(root, '.claude', 'skills', '.rsc-state.json'));
  renameSync(join(root, '.codex', 'agent-harness', '.agent-harness-state.json'), join(root, '.codex', 'agent-harness', '.rsc-state.json'));
  renameSync(join(root, '.codex', 'agent-harness'), join(root, '.codex', 'rsc'));
  renameSync(state, join(root, '.rsc'));
  renameSync(join(root, '.agent-harness.json'), join(root, '.rsc.json'));
  // Hasta la 1.3.2x los hooks de memoria llamaban a `.rsc/<script>` directamente, sin bootstrap.
  const local = JSON.parse(readFileSync(join(root, '.claude', 'settings.local.json'), 'utf8'));
  local.hooks ||= {};
  (local.hooks.PostToolUse ||= []).push({ hooks: [{ type: 'command', command: 'node "${CLAUDE_PROJECT_DIR}/.rsc/session-memory-adapter.mjs" claude edit' }] });
  writeFileSync(join(root, '.claude', 'settings.local.json'), `${JSON.stringify(local, null, 2)}\n`);
  // El bootstrap de la 1.3.x pedía el paquete viejo.
  rmSync(join(root, '.claude', 'agent-harness-bootstrap.mjs'));
  writeFileSync(join(root, '.claude', 'rsc-bootstrap.mjs'),
    readFileSync(BOOTSTRAP, 'utf8').replace("const PACKAGE = '@damiangilgonzalez/agent-harness'", "const PACKAGE = '@damiangilgonzalez/harness'"));
  return root;
}

const hookCommands = (root) => ['settings.json', 'settings.local.json']
  .filter((f) => existsSync(join(root, '.claude', f)))
  .flatMap((f) => Object.values(JSON.parse(readFileSync(join(root, '.claude', f), 'utf8')).hooks || {}))
  .flatMap((entries) => entries.flatMap((entry) => entry.hooks || [])).map((h) => h.command);

function runHook(command, root, input = '{}') {
  return spawnSync('sh', ['-c', command], {
    cwd: root, input, encoding: 'utf8', timeout: 20000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, AGENT_HARNESS_NO_UPDATE_CHECK: '1' },
  });
}

const cli = (root, ...args) => spawnSync(process.execPath, [CLI, ...args], {
  cwd: root, encoding: 'utf8', env: { ...process.env, AGENT_HARNESS_NO_ANIMATION: '1' },
});

test('un proyecto de la 1.3.x se migra con sync, sin perder nada, y sus hooks arrancan', async (t) => {
  const root = await legacyProject(t);
  const manifestBefore = readFileSync(join(root, '.rsc.json'), 'utf8');
  const oldCommands = hookCommands(root);
  assert.ok(oldCommands.some((c) => c.includes('.claude/rsc-bootstrap.mjs')), 'el fixture tiene los hooks de la 1.3.x');

  const r = cli(root, 'sync');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /Migrado \.rsc → \.agent-harness/);

  // De `.rsc/` solo quedan los reenvíos para los hooks que lo llamaban sin bootstrap.
  assert.deepEqual(readdirSync(join(root, '.rsc')).sort(), ['.agent-harness-forwarders', '.gitignore', 'session-memory-adapter.mjs']);
  assert.equal(git(root, 'status', '--porcelain', '--', '.rsc'), '', 'git no los enseña');
  assert.equal(existsSync(join(root, '.rsc.json')), false);
  assert.equal(existsSync(join(root, '.codex', 'rsc')), false);
  // sync actualiza luego la lista de skills; lo que el equipo decidió (asistentes) llega intacto.
  assert.deepEqual(JSON.parse(readFileSync(join(root, '.agent-harness.json'), 'utf8')).targets, JSON.parse(manifestBefore).targets);
  assert.equal(readFileSync(join(root, '.agent-harness', 'memory', 'sessions', 'nota.json'), 'utf8'), '{"lo":"que hice ayer"}\n',
    'la memoria viaja con la carpeta');
  assert.ok(existsSync(join(root, '.agent-harness', '.no-gitmoji')), 'los interruptores también');
  assert.ok(existsSync(join(root, '.codex', 'agent-harness', 'orient', 'SKILL.md')));
  assert.ok(existsSync(join(root, '.claude', 'skills', '.agent-harness-state.json')));
  assert.ok(existsSync(join(root, '.claude', 'agent-harness-bootstrap.mjs')));

  const settings = readFileSync(join(root, '.claude', 'settings.json'), 'utf8');
  assert.doesNotMatch(settings, /\.rsc\b|rsc-bootstrap/);
  assert.doesNotMatch(readFileSync(join(root, '.claude', 'settings.local.json'), 'utf8'), /\.rsc\b|rsc-bootstrap/);
  const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');
  assert.equal((agents.match(/agent-harness-suggest:start/g) || []).length, 1, 'un solo bloque, con la marca nueva');
  assert.doesNotMatch(agents, /rsc-suggest/);
  const gi = readFileSync(join(root, '.gitignore'), 'utf8');
  assert.doesNotMatch(gi, /^\.rsc\/?$|# rsc local state/m);
  assert.equal((gi.match(/# agent-harness local state/g) || []).length, 1);

  // Los hooks nuevos arrancan.
  const commands = hookCommands(root);
  assert.ok(commands.length >= 5);
  for (const command of commands) {
    const h = runHook(command, root);
    assert.equal(h.status, 0, `${command}\n${h.stderr}`);
    assert.doesNotMatch(h.stderr, /Cannot find module|hook failed/, command);
  }
  const start = runHook(commands.find((c) => c.includes('session-start.mjs')), root);
  assert.doesNotMatch(start.stdout, /WOULD INSTALL|not built/i, 'el harness está montado: no se ofrece construirlo');

  // Una sesión de Claude Code abierta antes de migrar sigue llamando a los hooks viejos.
  for (const command of oldCommands) {
    const h = runHook(command, root);
    assert.equal(h.status, 0, `${command}\n${h.stderr}`);
    assert.doesNotMatch(h.stderr, /Cannot find module|hook failed/, command);
  }
  const oldStart = runHook(oldCommands.find((c) => c.includes('session-start.mjs')), root);
  assert.equal(oldStart.stdout, start.stdout, 'el hook viejo llega al mismo session-start');
});

test('una segunda ejecución ya no migra nada', async (t) => {
  const root = await legacyProject(t);
  assert.equal(cli(root, 'sync').status, 0);
  const settings = readFileSync(join(root, '.claude', 'settings.json'), 'utf8');
  const gi = readFileSync(join(root, '.gitignore'), 'utf8');
  const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');

  const again = cli(root, 'sync');
  assert.equal(again.status, 0, again.stderr);
  assert.doesNotMatch(again.stderr, /Migrado/);
  assert.equal(migrateLegacyLayout(root).migrated, false);
  assert.equal(readFileSync(join(root, '.claude', 'settings.json'), 'utf8'), settings);
  assert.equal(readFileSync(join(root, '.gitignore'), 'utf8'), gi);
  assert.equal(readFileSync(join(root, 'AGENTS.md'), 'utf8'), agents);
});

test('doctor también migra, y --dry-run solo lo anuncia', async (t) => {
  const root = await legacyProject(t);
  const dry = cli(root, 'sync', '--dry-run');
  assert.match(dry.stderr, /Se migraría/);
  assert.ok(existsSync(join(root, '.rsc')), 'un dry-run no mueve nada');
  const doc = cli(root, 'doctor', '--json');
  assert.match(doc.stderr, /Migrado \.rsc → \.agent-harness/);
  assert.ok(existsSync(join(root, '.agent-harness', 'session-start.mjs')));
  assert.ok(existsSync(join(root, '.rsc', '.agent-harness-forwarders')), 'de .rsc/ solo quedan los reenvíos');
  assert.doesNotThrow(() => JSON.parse(doc.stdout), 'el aviso va por stderr: stdout sigue siendo JSON');
});

test('si existen .rsc y .agent-harness, manda la nueva, lo viejo que choca se guarda y se avisa', (t) => {
  const root = project(t);
  mkdirSync(join(root, '.rsc', 'memory'), { recursive: true });
  mkdirSync(join(root, '.agent-harness', 'memory'), { recursive: true });
  writeFileSync(join(root, '.rsc', 'memory', 'solo-vieja.md'), 'vieja\n');
  writeFileSync(join(root, '.rsc', 'memory', 'las-dos.md'), 'versión vieja\n');
  writeFileSync(join(root, '.agent-harness', 'memory', 'las-dos.md'), 'versión nueva\n');
  const report = migrateLegacyLayout(root, { now: new Date('2026-12-22T10:00:00Z') });
  assert.equal(report.migrated, true);
  assert.equal(existsSync(join(root, '.rsc')), false);
  assert.equal(readFileSync(join(root, '.agent-harness', 'memory', 'solo-vieja.md'), 'utf8'), 'vieja\n');
  assert.equal(readFileSync(join(root, '.agent-harness', 'memory', 'las-dos.md'), 'utf8'), 'versión nueva\n');
  const kept = join(root, '.agent-harness', 'backups', 'rsc-2026-12-22T10-00-00-000Z', '.rsc', 'memory', 'las-dos.md');
  assert.equal(readFileSync(kept, 'utf8'), 'versión vieja\n');
  assert.equal(report.warnings.length, 1);
});

test('el bootstrap nuevo delega en .rsc/ cuando el compañero aún no ha migrado', (t) => {
  const root = project(t);
  mkdirSync(join(root, '.rsc'), { recursive: true });
  writeFileSync(join(root, '.rsc', 'probe.mjs'), "process.stdout.write('legacy-ok')\n");
  const target = join(root, '.agent-harness', 'probe.mjs');
  const r = spawnSync(process.execPath, [BOOTSTRAP, 'quiet', root, target], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, 'legacy-ok');
  assert.equal(otherLayout('/p/.rsc/x.mjs'), '/p/.agent-harness/x.mjs');
  assert.equal(otherLayout('C:\\p\\.agent-harness\\x.mjs'), 'C:\\p\\.rsc\\x.mjs');
  assert.equal(otherLayout('/p/other/x.mjs'), null);
});

test('un clon con .rsc.json viejo y el bootstrap nuevo sigue leyendo lo que el equipo declaró', (t) => {
  const root = project(t);
  writeFileSync(join(root, '.rsc.json'), JSON.stringify({ skills: ['orient'], catalogVersion: '1.3.40' }));
  const target = join(root, '.agent-harness', 'session-start.mjs');
  const r = spawnSync(process.execPath, [BOOTSTRAP, 'announce', root, target], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /WOULD INSTALL: .*1 skill\(s\)/);
  assert.match(r.stdout, /@damiangilgonzalez\/harness@1\.3\.40/, 'una versión anterior a la 1.4.0 se pide con el nombre viejo');
});

test('la copia del bootstrap viejo se retira al día siguiente, cuando ya nadie la nombra', async (t) => {
  const root = await legacyProject(t);
  assert.equal(cli(root, 'sync').status, 0);
  const shim = join(root, '.claude', 'rsc-bootstrap.mjs');
  const mark = join(root, '.rsc', '.agent-harness-forwarders');
  assert.ok(existsSync(shim), 'recién migrado se queda: una sesión abierta la sigue llamando');
  assert.ok(existsSync(mark), 'y los reenvíos de .rsc/ también');
  assert.equal(migrateLegacyLayout(root).removed.length, 0);
  const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  utimesSync(shim, old, old);
  utimesSync(mark, old, old);
  const report = migrateLegacyLayout(root);
  assert.deepEqual(report.removed.sort(), ['.claude/rsc-bootstrap.mjs', '.rsc/']);
  assert.equal(report.migrated, false);
  assert.equal(existsSync(shim), false);
  assert.equal(existsSync(join(root, '.rsc')), false);
});

test('legacyToCurrent solo toca lo que escribió el harness', () => {
  assert.equal(legacyToCurrent('node "${CLAUDE_PROJECT_DIR}/.claude/rsc-bootstrap.mjs" "quiet" "${CLAUDE_PROJECT_DIR}/.rsc/ship-guard.mjs"'),
    'node "${CLAUDE_PROJECT_DIR}/.claude/agent-harness-bootstrap.mjs" "quiet" "${CLAUDE_PROJECT_DIR}/.agent-harness/ship-guard.mjs"');
  assert.equal(legacyToCurrent('.rsc/\n.codex/rsc/\n.rsc.json\n'), '.agent-harness/\n.codex/agent-harness/\n.agent-harness.json\n');
  assert.equal(legacyToCurrent('C:\\\\p\\\\.rsc\\\\x.mjs'), 'C:\\\\p\\\\.agent-harness\\\\x.mjs');
  assert.equal(legacyToCurrent('<!-- rsc-suggest:start -->x<!-- rsc-suggest:end -->'),
    '<!-- agent-harness-suggest:start -->x<!-- agent-harness-suggest:end -->');
  for (const untouched of ['cat .claude/skills/rsc/suggest/SKILL.md', 'Next.js RSC payload', 'resource.rsc', 'my-rsc-thing']) {
    assert.equal(legacyToCurrent(untouched), untouched);
  }
});

test('las marcas viejas se reconocen al detectar y se cambian al reescribir', (t) => {
  const root = project(t);
  const agents = join(root, 'AGENTS.md');
  writeFileSync(agents, '# mío\n\n<!-- rsc-suggest:start -->\nviejo\n<!-- rsc-suggest:end -->\n');
  const source = join(root, 'SKILL.md');
  writeFileSync(source, '---\nname: suggest\n---\ncuerpo nuevo\n');
  mdBlock.wireHook({ hookTarget: agents, projectRoot: root }, source);
  const doc = readFileSync(agents, 'utf8');
  assert.equal((doc.match(/agent-harness-suggest:start/g) || []).length, 1);
  assert.doesNotMatch(doc, /rsc-suggest|viejo/);
  assert.match(doc, /^# mío/);

  writeFileSync(agents, '# mío\n\n<!-- rsc-suggest:start -->\nviejo\n<!-- rsc-suggest:end -->\n');
  mdBlock.unwireHook({ hookTarget: agents, projectRoot: root });
  assert.equal(readFileSync(agents, 'utf8'), '# mío', 'se va el bloque y la costura que lo trajo, como con la marca nueva');

  const legacyHeader = '# rsc local state (hooks, seals, logs) and managed skill links — machine-local';
  const newHeader = '# agent-harness local state (hooks, seals, logs) and managed skill links — machine-local';
  assert.equal(foldIgnoreBlocks(`${legacyHeader}\n.a/\n\n${newHeader}\n.b/\n`), `${newHeader}\n.a/\n.b/\n`);
});

test('la rama de conocimiento vieja se sigue usando mientras el remoto no tenga la nueva', (t) => {
  const root = project(t);
  const head = git(root, 'rev-parse', 'HEAD');
  assert.equal(exchangeBranch(root), 'agent-harness/knowledge');
  git(root, 'update-ref', 'refs/remotes/origin/rsc/knowledge', head);
  assert.equal(exchangeBranch(root), 'rsc/knowledge');
  git(root, 'update-ref', 'refs/remotes/origin/agent-harness/knowledge', head);
  assert.equal(exchangeBranch(root), 'agent-harness/knowledge');
});

test('--version lee la versión de un proyecto aún sin migrar', (t) => {
  const root = project(t);
  mkdirSync(join(root, '.rsc'));
  writeFileSync(join(root, '.rsc', '.version'), '1.3.40\n');
  assert.equal(installedVersion(root), '1.3.40');
  assert.ok(statSync(join(root, '.rsc')).isDirectory(), 'leer no migra');
});
