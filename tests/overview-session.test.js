import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wireHook } from '../targets/claude.js';

// El aviso de overview al abrir sesión: una línea, solo si alguna zona está en rojo, y nunca a costa
// del arranque. Se prueba la copia materializada en `.agent-harness/` por wireHook, porque session-start
// importa el motor como hermano: contra la copia de targets/ un import roto pasaría desapercibido.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUGGEST = join(ROOT, 'skills', 'suggest', 'SKILL.md');

function git(root, ...args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function put(root, rel, body) {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), body);
}

const zone = (id, dir) => ({ id, label: id, paths: [`${dir}/**`], reviewSkills: ['security-scan'], cadenceDays: 30, checks: [] });
const CONFIG = { version: 1, project: 'fixture', zones: [zone('api-endpoints', 'api'), zone('database', 'db'), zone('docs', 'guide')], questions: [] };

// Proyecto con git, el harness cableado y una revisión de security-scan que cubre todo. `stale`
// cambia esas zonas después de la revisión, y así quedan en rojo (cobertura 0).
function project({ config = CONFIG, stale = [] } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-ovss-'));
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 'test@example.com');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'config', 'commit.gpgsign', 'false');
  git(root, 'config', 'core.autocrlf', 'false');
  put(root, 'api/users.js', 'export const users = 1;\n');
  put(root, 'db/schema.sql', 'create table t (id int);\n');
  put(root, 'guide/intro.md', 'hola\n');
  if (config) put(root, 'docs/overview/overview.json', JSON.stringify(config, null, 2));
  git(root, 'add', '.');
  git(root, 'commit', '-q', '-m', 'init');
  mkdirSync(join(root, '.claude'), { recursive: true });
  wireHook({ projectRoot: root, hookTarget: join(root, '.claude', 'settings.json'), skillDir: (id) => join(root, '.claude', 'skills', id) });
  if (config) {
    const r = spawnSync('node', [join(root, '.agent-harness', 'overview.mjs'), 'record', '--skill', 'security-scan', '--scope', 'global', '--root', root], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
  }
  for (const f of stale) put(root, f, 'cambiado\n');
  return root;
}

// El tope real es ~800 ms. Bajo la carga de la suite completa un scan legítimo puede pasarse, así que
// los tests que esperan la línea le dan margen; el tope tiene su propio test.
const ROOMY = { AGENT_HARNESS_OVERVIEW_BUDGET_MS: '20000' };

function sessionStart(root, { markers = mkdtempSync(join(tmpdir(), 'agent-harness-ovss-mark-')), session = `s-${Math.random()}`, source = 'startup', extra = ROOMY } = {}) {
  const home = mkdtempSync(join(tmpdir(), 'agent-harness-ovss-home-'));
  const r = spawnSync('node', [join(root, '.agent-harness', 'session-start.mjs'), SUGGEST, root], {
    cwd: root, encoding: 'utf8', windowsHide: true,
    input: JSON.stringify({ session_id: session, source }),
    env: { ...process.env, AGENT_HARNESS_NO_UPDATE_CHECK: '1', AGENT_HARNESS_HOOK_MARKER_DIR: markers, HOME: home, USERPROFILE: home, ...extra },
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

const LINE = /overview: \d+ zonas? en rojo/g;

test('con zonas en rojo sale una línea que las nombra y da el comando', () => {
  const out = sessionStart(project({ stale: ['api/users.js', 'db/schema.sql'] }));
  assert.match(out, /overview: 2 zonas en rojo \(api-endpoints, database\) — `\/overview scan`/);
  assert.equal(out.match(LINE).length, 1);
});

test('una sola zona en rojo usa el singular', () => {
  const out = sessionStart(project({ stale: ['db/schema.sql'] }));
  assert.match(out, /overview: 1 zona en rojo \(database\) — `\/overview scan`/);
});

test('sin overview.json no sale nada', () => {
  assert.doesNotMatch(sessionStart(project({ config: null })), /overview:/);
});

test('con todo en verde no sale nada', () => {
  assert.doesNotMatch(sessionStart(project()), /overview:/);
});

test('si el scan se pasa del tope, se calla', () => {
  const root = project({ stale: ['api/users.js'] });
  assert.doesNotMatch(sessionStart(root, { extra: { AGENT_HARNESS_OVERVIEW_BUDGET_MS: '1' } }), /overview:/);
});

test('con dos scopes cableados la línea sale una sola vez por sesión', () => {
  const root = project({ stale: ['api/users.js'] });
  const markers = mkdtempSync(join(tmpdir(), 'agent-harness-ovss-mark-'));
  const outs = [sessionStart(root, { markers, session: 's-dos' }), sessionStart(root, { markers, session: 's-dos' })];
  assert.equal(outs.join('').match(LINE).length, 1);
});

test('tras compact, resume o clear en la misma sesión la línea no vuelve a salir', () => {
  // El cuerpo de suggest sí se reinyecta tras compactar (su clave lleva `source`); el aviso, no.
  const root = project({ stale: ['api/users.js'] });
  const markers = mkdtempSync(join(tmpdir(), 'agent-harness-ovss-mark-'));
  const session = 's-compact';
  assert.equal(sessionStart(root, { markers, session }).match(LINE).length, 1);
  for (const source of ['compact', 'resume', 'clear']) {
    assert.doesNotMatch(sessionStart(root, { markers, session, source }), LINE, `source=${source}`);
  }
});

test('una zona cubierta entera pero con un check en fail también cuenta como en rojo (ticket 08)', () => {
  const failing = { ...zone('database', 'db'), checks: [{ id: 'rls', label: 'RLS', status: 'fail', note: 'solo una tabla' }] };
  const config = { ...CONFIG, zones: [zone('api-endpoints', 'api'), failing, zone('docs', 'guide')] };
  const out = sessionStart(project({ config }));
  assert.match(out, /overview: 1 zona en rojo \(database\) — `\/overview scan`/);
});

// ─── roadmap (#68, ticket 06) ──────────────────────────────────────────────────────────────────────
// Una línea más, solo cuando un hito pasa a `due` desde la última sesión. Se recuerda en
// .agent-harness/overview/roadmap-seen.json, así que la sesión siguiente no la repite.
const ROADMAP = [
  { id: 'db-hardening', milestone: 'Tablas con datos de verdad', signal: 'tables', kind: 'auto', skill: 'hardening', state: 'pending', source: 'roadmap.md', updated: '2026-12-01' },
  { id: 'launch-review', milestone: 'Antes de lanzar: la interfaz', signal: 'launch', kind: 'manual', skill: 'frontend-reviewer', state: 'pending', source: 'roadmap.md', updated: '2026-12-01' },
];
const WITH_ROADMAP = { ...CONFIG, roadmap: ROADMAP };
// Una tabla nueva sin revisar: es la señal `tables` (un archivo cambiado sin más no lo es).
const withTable = (root) => { put(root, 'db/schema.sql', 'create table t (id int, nombre text);\n'); return root; };
const ROAD_LINE = /overview: toca ahora en el roadmap[^\n]*/g;

test('un hito que pasa a due da una línea con el hito, la skill y el comando', () => {
  const out = sessionStart(withTable(project({ config: WITH_ROADMAP })));
  const lines = out.match(ROAD_LINE);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /«Tablas con datos de verdad»/);
  assert.match(lines[0], /hardening/);
  assert.match(lines[0], /`\/overview show`/);
  assert.ok(lines[0].length <= 220, `la línea es corta (${lines[0].length})`);
  // Las zonas en rojo siguen contándose aparte.
  assert.match(out, /overview: 1 zona en rojo \(database\)/);
});

test('la sesión siguiente no repite el aviso del mismo hito', () => {
  const root = withTable(project({ config: WITH_ROADMAP }));
  assert.equal(sessionStart(root).match(ROAD_LINE).length, 1);
  assert.doesNotMatch(sessionStart(root), ROAD_LINE);
  assert.doesNotMatch(sessionStart(root), ROAD_LINE);
});

test('un hito manual que el usuario pone en due avisa una vez, y otro nuevo avisa solo el nuevo', () => {
  const root = withTable(project({ config: WITH_ROADMAP }));
  sessionStart(root);
  const due = { ...WITH_ROADMAP, roadmap: [ROADMAP[0], { ...ROADMAP[1], state: 'due' }] };
  put(root, 'docs/overview/overview.json', JSON.stringify(due));
  const line = sessionStart(root).match(ROAD_LINE);
  assert.equal(line.length, 1);
  assert.match(line[0], /Antes de lanzar: la interfaz/);
  assert.doesNotMatch(line[0], /Tablas con datos de verdad/, 'el que ya se avisó no vuelve');
});

test('sin hitos due, o con un overview.json sin roadmap, no sale la línea del roadmap', () => {
  assert.doesNotMatch(sessionStart(project({ config: WITH_ROADMAP })), ROAD_LINE);
  assert.doesNotMatch(sessionStart(withTable(project())), ROAD_LINE);
});

test('tras compact, resume o clear en la misma sesión el aviso del roadmap no vuelve a salir', () => {
  const root = withTable(project({ config: WITH_ROADMAP }));
  const markers = mkdtempSync(join(tmpdir(), 'agent-harness-ovss-mark-'));
  const session = 's-road-compact';
  assert.equal(sessionStart(root, { markers, session }).match(ROAD_LINE).length, 1);
  for (const source of ['compact', 'resume', 'clear']) assert.doesNotMatch(sessionStart(root, { markers, session, source }), ROAD_LINE, source);
});

test('si el scan se pasa del tope, el aviso del roadmap se calla y no se da por visto', () => {
  const root = withTable(project({ config: WITH_ROADMAP }));
  assert.doesNotMatch(sessionStart(root, { extra: { AGENT_HARNESS_OVERVIEW_BUDGET_MS: '1' } }), ROAD_LINE);
  assert.equal(sessionStart(root).match(ROAD_LINE).length, 1, 'la sesión siguiente sí avisa');
});
