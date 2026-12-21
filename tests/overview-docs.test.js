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
