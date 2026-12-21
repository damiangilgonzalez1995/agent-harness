import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// #68 — el modo `start` de `overview` es la puerta de «grill to start»: sin skill paralela. Estos
// tests leen los documentos que el agente sigue (banco de preguntas, pasos, esquema) y los atan a
// lo que el motor entiende, porque un documento que se contradice a sí mismo no lo caza nadie.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OV = (...p) => join(ROOT, 'skills', 'overview', ...p);
const read = (...p) => readFileSync(OV(...p), 'utf8');

// Banco de preguntas: `## \`grupo\` — título` y, debajo, `- \`id\` texto [cómo se resuelve]`.
function bank() {
  const questions = [];
  let group = null;
  for (const line of read('questions.md').split('\n')) {
    const h = /^## `([\w-]+)` — /.exec(line);
    if (h) { group = h[1]; continue; }
    if (/^## /.test(line)) { group = null; continue; }
    const q = /^- `([\w-]+)` (.*)$/.exec(line);
    if (q && group) questions.push({ id: q[1], group, text: q[2] });
  }
  return questions;
}

// Los grupos válidos son los que lista zones.md en el esquema: `questions[].zone` sale de ahí.
function schemaGroups() {
  const m = /Grupos de `questions\[\]\.zone`:\s*((?:`[\w-]+`(?:,\s*)?)+)/.exec(read('zones.md'));
  assert.ok(m, 'zones.md lista los grupos válidos de questions[].zone');
  return [...m[1].matchAll(/`([\w-]+)`/g)].map((x) => x[1]);
}

test('questions.md: cada id es único y cada grupo es uno de los que lista el esquema', () => {
  const all = bank();
  assert.ok(all.length > 80, 'el banco se lee entero');
  const ids = all.map((q) => q.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'ids repetidos');
  const valid = new Set(schemaGroups());
  assert.deepEqual([...new Set(all.map((q) => q.group))].filter((g) => !valid.has(g)), [], 'grupos fuera del esquema');
  assert.deepEqual([...valid].filter((g) => !all.some((q) => q.group === g)), [], 'grupos del esquema sin preguntas');
});

test('questions.md: cada pregunta dice cómo se resuelve', () => {
  const allowed = /\[(?:comprobar|fuentes|usuario|tercero|defecto)(?:, (?:comprobar|fuentes|usuario|tercero|defecto))*\]\s*$/;
  assert.deepEqual(bank().filter((q) => !allowed.test(q.text)).map((q) => q.id), []);
});

test('el banco gana lo que faltaba de producto, cada cosa en su grupo y sin duplicar', () => {
  const by = Object.fromEntries(bank().map((q) => [q.id, q]));
  // Preguntas nuevas.
  assert.equal(by['screens-inventory']?.group, 'frontend');
  assert.match(by['screens-inventory'].text, /\[usuario\]$/);
  assert.match(by['screens-inventory'].text, /redesign/, 'dice de dónde sale la señal del roadmap');
  assert.equal(by['flow-forms']?.group, 'flow');
  assert.match(by['flow-forms'].text, /\[usuario\]$/);
  assert.equal(by.integrations?.group, 'stack');
  assert.match(by.integrations.text, /\[usuario, comprobar\]$/);
  // Preguntas que se amplían en vez de duplicarse.
  assert.equal(by.devices.group, 'users');
  assert.match(by.devices.text, /web/i);
  assert.match(by.devices.text, /móvil/i);
  assert.match(by.devices.text, /escritorio/i);
  assert.equal(by.visibility.group, 'users');
  assert.match(by.visibility.text, /matriz/i);
  assert.match(by.visibility.text, /perfil × acción/);
  // No nacen gemelas de las que ya había.
  for (const twin of ['platforms', 'roles', 'permissions', 'screens', 'pages', 'forms', 'third-parties']) {
    assert.equal(by[twin], undefined, `no debe existir ${twin}: ampliar la existente`);
  }
});

test('start.md paso 6 empieza por alcance, perfiles y pantallas', () => {
  const step6 = /### 6\. Preguntar por rondas([\s\S]*?)\n### /.exec(read('start.md'));
  assert.ok(step6, 'start.md tiene el paso 6');
  assert.match(step6[1], /Empieza por alcance[^.]*perfiles[^.]*pantallas/);
  assert.match(step6[1], /screens-inventory/);
});

test('la descripción de overview trae los disparadores de «grill to start»', () => {
  const desc = /^description: "(.*)"$/m.exec(read('SKILL.md'))[1];
  for (const trigger of ['grill to start', 'empezar proyecto', 'qué skill uso ahora']) assert.ok(desc.includes(trigger), trigger);
  assert.match(desc, /^Use when/);
  assert.match(desc, /NOT a security audit/, 'las fronteras NOT siguen');
});

test('evals de overview: disparadores nuevos y la frontera con grilling', () => {
  const cases = read('evals', 'cases.yaml');
  const trigger = cases.slice(cases.indexOf('should_trigger:'), cases.indexOf('should_not_trigger:'));
  const notTrigger = cases.slice(cases.indexOf('should_not_trigger:'), cases.indexOf('capability:'));
  assert.match(trigger, /grill to start/i);
  assert.match(trigger, /qu[eé] skill usar en este proyecto/i);
  assert.match(notTrigger, /Interr[oó]game[^\n]*plan[\s\S]*?route_to: "grilling"/);
});

// ─── ticket 05: el roadmap ─────────────────────────────────────────────────────────────────────────
import { ROADMAP_SIGNALS, ROADMAP_STATES, validateRoadmap } from '../skills/overview/scripts/overview.mjs';

// roadmap.md: tabla `| id | hito | señal | kind | skill | por qué |`.
function roadmapTable() {
  const rows = [];
  for (const line of read('roadmap.md').split('\n')) {
    const c = line.split('|').map((x) => x.trim());
    if (c.length < 8 || !/^`[\w-]+`$/.test(c[1])) continue;
    rows.push({ id: c[1].slice(1, -1), milestone: c[2], signal: c[3].replace(/`/g, '').split(/[\s(]/)[0], kind: c[4], skill: c[5].replace(/`/g, ''), why: c[6] });
  }
  return rows;
}

test('roadmap.md: cada skill o agente que nombra existe en el catálogo', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
  const known = new Set([...manifest.skills.map((s) => s.id), ...manifest.agents.map((a) => a.id)]);
  const rows = roadmapTable();
  assert.ok(rows.length >= 9, `el roadmap se lee entero (${rows.length} filas)`);
  assert.deepEqual(rows.filter((r) => !known.has(r.skill)).map((r) => `${r.id} → ${r.skill}`), []);
});

test('roadmap.md: ids únicos, kind válido y señal automática que el motor sabe ver', () => {
  const rows = roadmapTable();
  const ids = rows.map((r) => r.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  assert.deepEqual(rows.filter((r) => !['auto', 'manual'].includes(r.kind)).map((r) => r.id), []);
  assert.deepEqual(rows.filter((r) => r.kind === 'auto' && !ROADMAP_SIGNALS.includes(r.signal)).map((r) => r.id), [], 'auto sin detector en el motor');
  assert.deepEqual(rows.filter((r) => r.kind === 'manual' && ROADMAP_SIGNALS.includes(r.signal)).map((r) => r.id), [], 'manual que pisa una señal del motor');
});

test('roadmap.md: trae todas las filas pedidas, con su skill y quién ve la señal', () => {
  const by = Object.fromEntries(roadmapTable().map((r) => [r.id, r]));
  const expect = {
    redesign: ['pages', 'auto', 'redesign'],
    'db-schema': ['tables', 'auto', 'db-migrations'],
    'db-hardening': ['tables', 'auto', 'hardening'],
    'api-security': ['endpoints', 'auto', 'security-scan'],
    'auth-secure': ['auth', 'auto', 'secure-coding'],
    'ai-eval': ['ai', 'manual', 'agent-eval'],
    'listings-break': ['listings', 'manual', 'break-ui'],
    'launch-review': ['launch', 'manual', 'frontend-reviewer'],
    'launch-hardening': ['launch', 'manual', 'hardening'],
    'first-deploy': ['deploy', 'manual', 'deployment'],
  };
  for (const [id, [signal, kind, skill]] of Object.entries(expect)) {
    assert.ok(by[id], `falta la fila ${id}`);
    assert.deepEqual([by[id].signal, by[id].kind, by[id].skill], [signal, kind, skill], id);
    assert.ok(by[id].why.length > 10, `${id} dice por qué`);
  }
});

test('roadmap.md: ordena por señal, no por calendario, y dice el umbral de pantallas', () => {
  const doc = read('roadmap.md');
  assert.match(doc, /sin fechas ni estimaciones/i);
  assert.doesNotMatch(doc, /\b20\d\d-\d\d-\d\d\b/, 'ninguna fecha escrita en el roadmap');
  assert.match(doc, /umbral[^\n]*\b5\b/i);
});

test('validateRoadmap: un roadmap válido pasa y uno con state desconocido falla con mensaje claro', () => {
  const row = { id: 'db-hardening', milestone: 'Primera tabla', signal: 'tables', kind: 'auto', skill: 'hardening', state: 'pending', source: 'roadmap.md', updated: '2026-12-21' };
  assert.deepEqual(validateRoadmap([row]), []);
  assert.deepEqual(ROADMAP_STATES, ['pending', 'due', 'done']);

  const bad = validateRoadmap([{ ...row, state: 'listo' }]);
  assert.equal(bad.length, 1);
  assert.match(bad[0], /roadmap\[0\]/);
  assert.match(bad[0], /db-hardening/);
  assert.match(bad[0], /state/);
  assert.match(bad[0], /listo/);
  assert.match(bad[0], /pending, due o done/);
});

test('validateRoadmap: cada campo roto da su propio mensaje, y no es un array', () => {
  const row = { id: 'redesign', milestone: 'Cinco pantallas', signal: 'pages', kind: 'auto', skill: 'redesign', state: 'pending' };
  const msgs = (patch) => validateRoadmap([{ ...row, ...patch }]).join('\n');
  assert.match(msgs({ kind: 'semi' }), /kind/);
  assert.match(msgs({ skill: '../x' }), /skill/);
  assert.match(msgs({ milestone: '' }), /milestone/);
  assert.match(msgs({ id: 'Mala Id' }), /id/);
  assert.match(msgs({ signal: 'lunas' }), /signal.*lunas|lunas.*signal/);
  assert.match(msgs({ threshold: 0 }), /threshold/);
  assert.match(validateRoadmap([row, row]).join('\n'), /repetido|duplicado/);
  assert.match(validateRoadmap({ id: 'x' }).join('\n'), /array|lista/);
  assert.deepEqual(validateRoadmap(undefined), [], 'sin roadmap no hay nada que validar');
  assert.match(validateRoadmap(['texto']).join('\n'), /roadmap\[0\]/);
});

test('zones.md: el esquema documenta roadmap[] y su ejemplo pasa la validación del motor', () => {
  const doc = read('zones.md');
  const json = /```json\n([\s\S]*?)\n```/.exec(doc.slice(doc.indexOf('## Esquema de `overview.json`')))[1];
  const example = JSON.parse(json);
  assert.ok(Array.isArray(example.roadmap) && example.roadmap.length >= 2, 'el ejemplo lleva roadmap[]');
  assert.deepEqual(validateRoadmap(example.roadmap), []);
  for (const field of ['id', 'milestone', 'signal', 'kind', 'skill', 'state', 'source', 'updated']) {
    assert.ok(example.roadmap.every((r) => field in r), field);
    assert.ok(new RegExp(`\`${field}\``).test(doc.slice(doc.indexOf('roadmap[]'))), `${field} documentado`);
  }
});

test('start.md: «Sembrar el roadmap» va tras preguntar por rondas y antes de la puerta de construcción', () => {
  const doc = read('start.md');
  const at = (re) => doc.search(re);
  assert.ok(at(/### 6\. Preguntar por rondas/) < at(/### 7\. Sembrar el roadmap/));
  assert.ok(at(/### 7\. Sembrar el roadmap/) < at(/### 8\. Puerta de construcción/));
  const step = /### 7\. Sembrar el roadmap([\s\S]*?)\n### 8\./.exec(doc)[1];
  assert.match(step, /roadmap\.md/);
  assert.match(step, /sin pantallas|Sin pantallas/);
  assert.match(step, /base de datos/);
  assert.match(step, /no aplica: /);
  assert.match(step, /nunca desaparece|sin decirlo/);
  assert.match(step, /Hecho cuando/);
});

test('SKILL.md de overview: el roadmap está en los datos y en los pasos de start', () => {
  const doc = read('SKILL.md');
  assert.match(doc, /roadmap\[\]/);
  assert.match(doc, /\[`roadmap\.md`\]\(roadmap\.md\)/);
});

test('evals de overview: «seis pantallas y Supabase» deja redesign y hardening en el roadmap', () => {
  const cases = read('evals', 'cases.yaml');
  const capability = cases.slice(cases.indexOf('capability:'));
  const at = capability.indexOf('6 pantallas');
  assert.ok(at >= 0, 'escenario de 6 pantallas y Supabase');
  const block = capability.slice(at, at + 500);
  for (const needle of ['roadmap', 'redesign', 'hardening']) assert.match(block, new RegExp(needle));
});
