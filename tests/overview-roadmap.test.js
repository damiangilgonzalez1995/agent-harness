import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { record, render, roadmapNews, scan } from '../skills/overview/scripts/overview.mjs';
import { DAY, commit, git, put, repo, reviewsOf, zone } from './fixtures/overview-fixture.js';

// #68 ticket 06 — el motor marca como `due` (toca ahora) los hitos del roadmap cuya señal ya sabe ver,
// los cierra cuando se registra una revisión de su skill, y los enseña. Dos ejes aparte: el roadmap
// nunca toca el color ni la salud de una zona.
const OPTS = { gh: false };
const T0 = new Date('2026-12-01T10:00:00Z');
const at = (days) => new Date(T0.getTime() + days * DAY);

const row = (id, signal, skill, extra = {}) => ({
  id, milestone: `Hito ${id}`, signal, kind: 'auto', skill, state: 'pending', source: 'roadmap.md', updated: '2026-12-01', ...extra,
});
const ZONES = [
  { id: 'database', label: 'Base de datos', paths: ['supabase/**', '**/migrations/**'], reviewSkills: ['hardening', 'supabase'], cadenceDays: 30, checks: [] },
  { id: 'api-endpoints', label: 'Endpoints API', paths: ['server/**'], reviewSkills: ['security-scan'], cadenceDays: 30, checks: [] },
  { id: 'security', label: 'Seguridad', paths: ['**/auth/**'], reviewSkills: ['secure-coding'], cadenceDays: 30, checks: [] },
];
const config = (roadmap, zones = ZONES) => ({ version: 1, project: 'roadmap-fixture', zones, questions: [], ...(roadmap ? { roadmap } : {}) });
const byId = (state, id) => state.roadmap.find((r) => r.id === id);

test('tablas: sin tablas pending; con una migración due; tras record de su skill done', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files: { 'README.md': 'hola\n' } });
  assert.equal(byId(scan({ root, now: T0, ...OPTS }), 'db-hardening').state, 'pending');

  put(root, 'supabase/migrations/001.sql', 'create table orders (id int);\n');
  commit(root, 'tabla');
  const due = scan({ root, now: at(1), ...OPTS });
  assert.equal(byId(due, 'db-hardening').state, 'due');
  assert.equal(due.kpis.roadmapDue, 1);
  assert.equal(byId(due, 'db-hardening').since, at(1).toISOString());

  // Una revisión de otra skill no lo cierra.
  record({ root, skill: 'supabase', scope: 'global', now: at(2) });
  assert.equal(byId(scan({ root, now: at(2), ...OPTS }), 'db-hardening').state, 'due');

  record({ root, skill: 'hardening', scope: 'global', now: at(3) });
  const done = scan({ root, now: at(3), ...OPTS });
  assert.equal(byId(done, 'db-hardening').state, 'done');
  assert.equal(done.kpis.roadmapDue, 0);
  // Y sigue hecho en el scan siguiente: la revisión es la prueba, no el momento del scan.
  assert.equal(byId(scan({ root, now: at(9), ...OPTS }), 'db-hardening').state, 'done');
});

test('una revisión anterior a la aparición de la señal no cierra el hito', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files: { 'supabase/seed.txt': 'x\n' } });
  record({ root, skill: 'hardening', scope: 'global', now: T0 });
  scan({ root, now: T0, ...OPTS });
  put(root, 'supabase/migrations/001.sql', 'create table t (id int);\n');
  commit(root, 'tabla');
  assert.equal(byId(scan({ root, now: at(1), ...OPTS }), 'db-hardening').state, 'due');
});

test('un hito due sigue due aunque otra skill cubra el archivo y la señal desaparezca', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files: { 'README.md': 'x\n' } });
  put(root, 'supabase/migrations/001.sql', 'create table t (id int);\n');
  commit(root, 'tabla');
  assert.equal(byId(scan({ root, now: at(1), ...OPTS }), 'db-hardening').state, 'due');
  record({ root, skill: 'supabase', scope: 'global', now: at(2) }); // cubre el archivo: ya no hay "sin cubrir"
  assert.equal(zone(scan({ root, now: at(2), ...OPTS }), 'database').uncoveredWeighty.length, 0);
  assert.equal(byId(scan({ root, now: at(2), ...OPTS }), 'db-hardening').state, 'due');
});

test('pantallas: 4 páginas pending, 5 due; pages/api, _app y los tests no cuentan; threshold manda', () => {
  const root = repo({ config: config([row('redesign', 'pages', 'redesign')]), files: { 'README.md': 'x\n' } });
  for (const n of [1, 2, 3, 4]) put(root, `app/seccion-${n}/page.tsx`, 'export default () => null;\n');
  put(root, 'pages/api/hello.ts', 'export default () => 1;\n');
  put(root, 'pages/_app.tsx', 'export default () => null;\n');
  put(root, 'pages/about.test.tsx', 'test\n');
  put(root, 'app/lib/helpers.ts', 'export {};\n');
  commit(root, 'cuatro');
  assert.equal(byId(scan({ root, now: T0, ...OPTS }), 'redesign').state, 'pending');
  put(root, 'src/routes/ajustes/+page.svelte', '<h1>x</h1>\n');
  commit(root, 'cinco');
  assert.equal(byId(scan({ root, now: at(1), ...OPTS }), 'redesign').state, 'due');

  const custom = repo({ config: config([row('redesign', 'pages', 'redesign', { threshold: 2 })]), files: { 'pages/index.tsx': 'x\n', 'pages/blog.tsx': 'x\n' } });
  assert.equal(byId(scan({ root: custom, now: T0, ...OPTS }), 'redesign').state, 'due');
});

test('endpoints y auth: salen due cuando hay algo sin cubrir y no antes', () => {
  const roadmap = [row('api-security', 'endpoints', 'security-scan'), row('auth-secure', 'auth', 'secure-coding')];
  const root = repo({ config: config(roadmap), files: { 'server/index.js': "const app = require('express')();\napp.get('/health', (q, r) => r.send('ok'));\n" } });
  record({ root, skill: 'security-scan', scope: 'global', now: T0 });
  commit(root, 'review');
  let state = scan({ root, now: T0, ...OPTS });
  assert.deepEqual([byId(state, 'api-security').state, byId(state, 'auth-secure').state], ['pending', 'pending']);

  put(root, 'server/orders.js', "const router = require('express').Router();\nrouter.post('/orders', h);\n");
  put(root, 'src/auth/login.js', 'export const login = 1;\n');
  commit(root, 'nuevas');
  state = scan({ root, now: at(1), ...OPTS });
  assert.equal(byId(state, 'api-security').state, 'due');
  assert.equal(byId(state, 'auth-secure').state, 'due');
});

test('un hito manual nunca cambia de estado por scan', () => {
  const roadmap = [
    row('launch-review', 'launch', 'frontend-reviewer', { kind: 'manual' }),
    row('first-deploy', 'deploy', 'deployment', { kind: 'manual', state: 'due' }),
    row('ai-eval', 'ai', 'agent-eval', { kind: 'manual', state: 'done', source: 'no aplica: sin IA' }),
  ];
  const root = repo({ config: config(roadmap), files: { 'supabase/migrations/001.sql': 'create table t (id int);\n' } });
  for (let day = 0; day < 3; day += 1) {
    const state = scan({ root, now: at(day), ...OPTS });
    assert.deepEqual(state.roadmap.map((r) => [r.id, r.state]), [['launch-review', 'pending'], ['first-deploy', 'due'], ['ai-eval', 'done']]);
    assert.equal(state.kpis.roadmapDue, 1, 'un due puesto a mano cuenta');
  }
});

test('un auto marcado done en overview.json (no aplica) sigue done aunque la señal exista', () => {
  const root = repo({ config: config([row('db-schema', 'tables', 'db-migrations', { state: 'done', source: 'no aplica: sin base de datos' })]), files: { 'supabase/migrations/001.sql': 'create table t (id int);\n' } });
  const state = scan({ root, now: T0, ...OPTS });
  assert.equal(byId(state, 'db-schema').state, 'done');
  assert.equal(byId(state, 'db-schema').source, 'no aplica: sin base de datos');
});

test('el roadmap no toca los ejes de las zonas: salud, color y KPIs de cobertura son los mismos', () => {
  const files = { 'supabase/migrations/001.sql': 'create table t (id int);\n', 'server/a.js': 'x\n' };
  const withRoad = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files });
  const without = repo({ config: config(null), files });
  const a = scan({ root: withRoad, now: T0, ...OPTS });
  const b = scan({ root: without, now: T0, ...OPTS });
  assert.deepEqual(a.zones.map((z) => [z.id, z.color, z.health]), b.zones.map((z) => [z.id, z.color, z.health]));
  const { roadmapDue, ...kpis } = a.kpis;
  const { roadmapDue: none, ...kpisWithout } = b.kpis;
  assert.deepEqual(kpis, kpisWithout);
  assert.equal(roadmapDue, 1);
  assert.equal(none, 0);
});

test('un overview.json sin roadmap[] funciona igual que antes', () => {
  const root = repo({ config: config(null), files: { 'server/a.js': 'x\n' } });
  const state = scan({ root, now: T0, ...OPTS });
  assert.deepEqual(state.roadmap, []);
  assert.deepEqual(state.roadmapErrors, []);
  assert.equal(state.kpis.roadmapDue, 0);
  assert.equal(zone(state, 'api-endpoints').color, 'never');
});

test('un hito roto se avisa en roadmapErrors y no se calcula; los demás siguen', () => {
  const roadmap = [row('bueno', 'tables', 'hardening'), row('malo', 'tables', 'hardening', { state: 'listo' }), 'basura'];
  const root = repo({ config: config(roadmap), files: { 'README.md': 'x\n' } });
  const state = scan({ root, now: T0, ...OPTS });
  assert.deepEqual(state.roadmap.map((r) => r.id), ['bueno']);
  assert.equal(state.roadmapErrors.length, 2);
  assert.match(state.roadmapErrors[0], /malo/);
  assert.match(state.roadmapErrors[0], /pending, due o done/);
});

test('--fast calcula el roadmap pero no escribe nada, y recuerda el due del último scan completo', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files: { 'README.md': 'x\n' } });
  put(root, 'supabase/migrations/001.sql', 'create table t (id int);\n');
  commit(root, 'tabla');
  const fast = scan({ root, fast: true, now: at(1), ...OPTS });
  assert.equal(byId(fast, 'db-hardening').state, 'due');
  assert.equal(existsSync(join(root, '.agent-harness', 'overview', 'state.json')), false, 'el rápido no escribe state.json');

  scan({ root, now: at(1), ...OPTS }); // el completo guarda desde cuándo toca
  record({ root, skill: 'hardening', scope: 'global', now: at(2) });
  assert.equal(byId(scan({ root, fast: true, now: at(3), ...OPTS }), 'db-hardening').state, 'done');
});

test('si el usuario reabre un hito en overview.json (updated posterior), se calcula de nuevo', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files: { 'README.md': 'x\n' } });
  put(root, 'supabase/migrations/001.sql', 'create table t (id int);\n');
  commit(root, 'tabla');
  scan({ root, now: at(1), ...OPTS });
  record({ root, skill: 'hardening', scope: 'global', now: at(2) });
  assert.equal(byId(scan({ root, now: at(3), ...OPTS }), 'db-hardening').state, 'done');
  // Reabierto el día 10: sin señal vigente, vuelve a pending.
  const reopened = config([row('db-hardening', 'tables', 'hardening', { updated: '2026-12-10' })]);
  writeFileSync(join(root, 'docs', 'overview', 'overview.json'), JSON.stringify(reopened));
  assert.equal(byId(scan({ root, now: at(10), ...OPTS }), 'db-hardening').state, 'pending');
});

test('record no escribe nada para una skill que ninguna zona revisa, la nombre o no un hito auto (#82)', () => {
  const root = repo({ config: config([row('redesign', 'pages', 'redesign')]), files: { 'README.md': 'x\n' } });
  assert.equal(record({ root, skill: 'redesign', scope: 'global', now: T0 }), null, 'una revisión sin zonas ni archivos no prueba nada');
  assert.equal(record({ root, skill: 'bro', scope: 'global' }), null);
  assert.deepEqual(reviewsOf(root), []);
});

test('redesign: lanzar la skill no cierra el hito; solo lo cierra quien deja su resultado en overview.json (#82)', () => {
  const root = repo({ config: config([row('redesign', 'pages', 'redesign')]), files: { 'README.md': 'x\n' } });
  for (const n of [1, 2, 3, 4, 5]) put(root, `app/p${n}/page.tsx`, 'x\n');
  commit(root, 'cinco');
  assert.equal(byId(scan({ root, now: at(1), ...OPTS }), 'redesign').state, 'due');
  // El hook apunta la skill al lanzarla, antes de que haga nada: eso no es evidencia.
  record({ root, skill: 'redesign', scope: 'global', now: at(2) });
  assert.equal(byId(scan({ root, now: at(2), ...OPTS }), 'redesign').state, 'due');
  assert.equal(scan({ root, now: at(2), ...OPTS }).kpis.roadmapDue, 1);
  // La evidencia es el resultado: la skill (o el usuario) pasa el hito a done en overview.json con su fuente.
  writeFileSync(join(root, 'docs', 'overview', 'overview.json'), JSON.stringify(config([row('redesign', 'pages', 'redesign', { state: 'done', source: 'docs/redesign/2026-12-03/informe.html', updated: '2026-12-03' })])));
  const done = scan({ root, now: at(3), ...OPTS });
  assert.equal(byId(done, 'redesign').state, 'done');
  assert.equal(done.kpis.roadmapDue, 0);
});

test('una revisión sin archivos no cierra el hito, ni de una skill que sí revisa una zona (scope pr sin cambios en la zona)', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files: { 'supabase/migrations/001.sql': 'create table t (id int);\n', 'README.md': 'x\n' } });
  git(root, 'checkout', '-q', '-b', 'feat/solo-docs');
  put(root, 'README.md', 'cambio fuera de la zona\n');
  commit(root, 'docs');
  assert.equal(byId(scan({ root, now: at(1), ...OPTS }), 'db-hardening').state, 'due');
  const out = record({ root, skill: 'hardening', scope: 'pr', now: at(2) });
  assert.deepEqual(out.review.files, {}, 'la PR no toca nada de la zona database: revisión sin archivos');
  assert.equal(byId(scan({ root, now: at(2), ...OPTS }), 'db-hardening').state, 'due');
  // Una revisión con archivos sí lo cierra.
  record({ root, skill: 'hardening', scope: 'global', now: at(3) });
  assert.equal(byId(scan({ root, now: at(3), ...OPTS }), 'db-hardening').state, 'done');
});

test('installed: dice si la skill está en .agent-harness.json; sin manifiesto es null', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening'), row('redesign', 'pages', 'redesign')]), files: { 'README.md': 'x\n' } });
  assert.deepEqual(scan({ root, now: T0, ...OPTS }).roadmap.map((r) => r.installed), [null, null]);
  writeFileSync(join(root, '.agent-harness.json'), JSON.stringify({ version: 1, targets: ['claude'], skills: ['hardening', 'overview'], agents: [] }));
  assert.deepEqual(scan({ root, now: T0, ...OPTS }).roadmap.map((r) => [r.id, r.installed]), [['db-hardening', true], ['redesign', false]]);
});

// ─── dashboard ─────────────────────────────────────────────────────────────────────────────────────
const strip = (html) => /<section class="road"[\s\S]*?<\/section>/.exec(html)?.[0];

test('show: la franja «Siguiente en el roadmap» lleva el hito due y el comando add si la skill falta', () => {
  const root = repo({ config: config([row('redesign', 'pages', 'redesign', { milestone: 'Cinco o más pantallas distintas' })]), files: { 'README.md': 'x\n' } });
  for (const n of [1, 2, 3, 4, 5]) put(root, `app/p${n}/page.tsx`, 'x\n');
  commit(root, 'cinco');
  writeFileSync(join(root, '.agent-harness.json'), JSON.stringify({ version: 1, targets: ['claude'], skills: ['overview'], agents: [] }));
  const state = scan({ root, now: at(1), ...OPTS });
  const html = readFileSync(render({ root, state }).path, 'utf8');
  const box = strip(html);
  assert.ok(box, 'hay franja');
  assert.match(box, /Siguiente en el roadmap/);
  assert.match(box, /Cinco o más pantallas distintas/);
  assert.match(box, /redesign/);
  assert.match(box, /npx @damiangilgonzalez\/agent-harness@latest add redesign/);
  // Está antes que las zonas.
  assert.ok(html.indexOf('class="road"') < html.indexOf('aria-label="Zonas"'));
});

test('show: con la skill instalada la franja no pide instalar nada, y sin hitos due no hay franja', () => {
  const root = repo({ config: config([row('redesign', 'pages', 'redesign')]), files: { 'README.md': 'x\n' } });
  assert.equal(strip(readFileSync(render({ root, state: scan({ root, now: T0, ...OPTS }) }).path, 'utf8')), undefined, 'nada due, nada que enseñar');
  for (const n of [1, 2, 3, 4, 5]) put(root, `app/p${n}/page.tsx`, 'x\n');
  commit(root, 'cinco');
  writeFileSync(join(root, '.agent-harness.json'), JSON.stringify({ version: 1, targets: ['claude'], skills: ['redesign'], agents: [] }));
  const box = strip(readFileSync(render({ root, state: scan({ root, now: at(1), ...OPTS }) }).path, 'utf8'));
  assert.ok(box);
  assert.doesNotMatch(box, /harness@latest add/);
});

test('show: el texto de un hito pasa por esc(); un hito roto se avisa sin romper el HTML', () => {
  const evil = row('xss', 'pages', 'redesign', { milestone: '<img src=x onerror=alert(1)>', threshold: 1 });
  const root = repo({ config: config([evil, row('malo', 'tables', 'hardening', { state: 'raro' })]), files: { 'pages/index.tsx': 'x\n' } });
  const html = readFileSync(render({ root, state: scan({ root, now: T0, ...OPTS }) }).path, 'utf8');
  assert.doesNotMatch(strip(html), /<img/);
  assert.match(strip(html), /&lt;img/);
  assert.match(html, /roadmapErrors|hitos? del roadmap con errores|roadmap con errores/i);
});

// ─── aviso de sesión ───────────────────────────────────────────────────────────────────────────────
test('roadmapNews: dice cada hito una sola vez al pasar a due y olvida el que deja de estarlo', () => {
  const root = repo({ config: config([row('db-hardening', 'tables', 'hardening')]), files: { 'README.md': 'x\n' } });
  assert.deepEqual(roadmapNews({ root, state: scan({ root, fast: true, now: T0, ...OPTS }) }), []);
  put(root, 'supabase/migrations/001.sql', 'create table t (id int);\n');
  commit(root, 'tabla');
  const state = scan({ root, fast: true, now: at(1), ...OPTS });
  const first = roadmapNews({ root, state });
  assert.deepEqual(first.map((n) => [n.id, n.skill]), [['db-hardening', 'hardening']]);
  assert.deepEqual(roadmapNews({ root, state }), [], 'la siguiente sesión no lo repite');
  assert.ok(existsSync(join(root, '.agent-harness', 'overview', 'roadmap-seen.json')));

  record({ root, skill: 'hardening', scope: 'global', now: at(2) });
  scan({ root, now: at(1), ...OPTS });
  assert.deepEqual(roadmapNews({ root, state: scan({ root, fast: true, now: at(3), ...OPTS }) }), []);
  // Si el mismo hito volviera a estar due más adelante, avisaría otra vez: lo visto se olvida al cerrarse.
  assert.deepEqual(JSON.parse(readFileSync(join(root, '.agent-harness', 'overview', 'roadmap-seen.json'), 'utf8')).ids, []);
});

test('roadmapNews nunca lanza: sin estado, con un estado raro o sin poder escribir', () => {
  const root = repo({ config: config(null), files: { 'README.md': 'x\n' } });
  assert.deepEqual(roadmapNews({ root, state: null }), []);
  assert.deepEqual(roadmapNews({ root, state: { roadmap: 'no' } }), []);
  assert.deepEqual(roadmapNews({ root: join(root, 'no-existe'), state: { roadmap: [{ id: 'a', state: 'due', milestone: 'a', skill: 'a' }] } }).map((n) => n.id), ['a']);
});

// ─── el documento que cuenta el resultado ──────────────────────────────────────────────────────────
test('SKILL.md cuenta primero los fallos, luego la cobertura y al final el roadmap, y documenta el estado', () => {
  const doc = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'overview', 'SKILL.md'), 'utf8');
  const a = doc.indexOf('**Fallos abiertos primero**');
  const b = doc.indexOf('Después, la cobertura');
  const c = doc.indexOf('Al final, el roadmap');
  assert.ok(a > 0 && a < b && b < c, 'orden fallos → cobertura → roadmap');
  assert.match(doc, /roadmapDue/);
  assert.match(doc, /Siguiente en el roadmap/);
  assert.match(doc, /roadmap-seen\.json/);
});
