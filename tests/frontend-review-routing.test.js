import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { record, scan } from '../skills/overview/scripts/overview.mjs';
import { put, repo, reviewsOf, zone } from './fixtures/overview-fixture.js';

// #67 ticket 03 — que el alumno llegue al revisor. Tres punteros, ninguna regla nueva: el paso de
// revisión de `flujo-interfaz`, la zona `frontend` de `overview` y la línea del catálogo.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');

// Las zonas por defecto salen de la tabla de zones.md: es lo que `start` siembra en overview.json.
function zonesFromDoc() {
  const out = {};
  for (const line of read('skills', 'overview', 'zones.md').split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 8 || !/^`[\w-]+`$/.test(cells[1])) continue;
    const ticks = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    out[cells[1].slice(1, -1)] = { label: cells[2], paths: ticks(cells[3]), reviewSkills: ticks(cells[4]), cadenceDays: Number(cells[5]) };
  }
  return out;
}

test('la zona frontend de zones.md lleva revision-interfaz detrás de ui-engineering', () => {
  const { frontend } = zonesFromDoc();
  assert.ok(frontend, 'zones.md define la zona frontend');
  assert.equal(frontend.reviewSkills[0], 'ui-engineering', 'ui-engineering sigue siendo la primera');
  assert.ok(frontend.reviewSkills.includes('revision-interfaz'));
  assert.ok(frontend.reviewSkills.indexOf('revision-interfaz') > 0);
  assert.ok(frontend.reviewSkills.includes('code-review'), 'no se quita lo que ya había');
});

test('con la zona sembrada, record --skill revision-interfaz escribe una revisión en frontend', () => {
  const { frontend } = zonesFromDoc();
  const config = { version: 1, project: 'f', zones: [{ id: 'frontend', ...frontend, checks: [] }], questions: [] };
  const root = repo({ config, files: { 'src/App.tsx': 'export const App = () => null;\n' } });
  const out = record({ root, skill: 'revision-interfaz', scope: 'global' });
  assert.ok(out, 'revision-interfaz revisa alguna zona');
  assert.deepEqual(out.review.zones, ['frontend']);
  assert.deepEqual(Object.keys(out.review.files), ['src/App.tsx']);
  assert.equal(reviewsOf(root).length, 1);
});

test('scan sigue recomendando ui-engineering como primera skill si nunca se lanzó', () => {
  const { frontend } = zonesFromDoc();
  const config = { version: 1, project: 'f', zones: [{ id: 'frontend', ...frontend, checks: [] }], questions: [] };
  const root = repo({ config, files: { 'src/App.tsx': 'export const App = () => null;\n' } });
  assert.equal(zone(scan({ root, gh: false }), 'frontend').recommendedSkill, 'ui-engineering');
  // Una vez revisada con ui-engineering, la siguiente que nunca se lanzó es revision-interfaz.
  record({ root, skill: 'ui-engineering', scope: 'global' });
  put(root, 'src/App.tsx', 'export const App = () => 1;\n');
  assert.equal(zone(scan({ root, gh: false }), 'frontend').recommendedSkill, 'revision-interfaz');
});

test('el paso de revisión de flujo-interfaz apunta a frontend-reviewer, con revision-interfaz de respaldo', () => {
  const body = read('skills', 'flujo-interfaz', 'SKILL.md');
  assert.match(body, /frontend-reviewer/);
  // Donde el destino no tiene agentes, la skill sigue valiendo.
  assert.match(body, /sin agentes|no (?:tiene|admite) agentes/i);
  // Solo punteros: las reglas siguen siendo de revision-interfaz.
  assert.doesNotMatch(body, /prefers-reduced-motion/);
});

test('flujo-interfaz: una pantalla ya construida se enruta a la revisión, no a una skill de construcción', () => {
  const cases = read('skills', 'flujo-interfaz', 'evals', 'cases.yaml');
  const notTrigger = cases.slice(cases.indexOf('should_not_trigger:'), cases.indexOf('capability:'));
  assert.match(notTrigger, /ya est[aá] construida/i);
  assert.match(notTrigger, /route_to: "revision-interfaz"/);
  const capability = cases.slice(cases.indexOf('capability:'));
  assert.match(capability, /frontend-reviewer/);
});

test('el catálogo dice cuál lanzar para revisar el frontend y cuándo usar otra', () => {
  const doc = read('docs', 'catalogo.md');
  assert.match(doc, /frontend-reviewer/);
  const line = doc.split('\n').find((l) => l.includes('frontend-reviewer'));
  for (const alt of ['accessibility', 'performance', 'e2e-testing', 'break-ui']) assert.match(line, new RegExp(alt), alt);
});

test('ninguna skill copia las reglas de otra: el agente y la skill solo se apuntan', () => {
  // flujo-interfaz y el catálogo no llevan los disparadores de escalado de revision-interfaz.
  for (const file of [['skills', 'flujo-interfaz', 'SKILL.md'], ['docs', 'catalogo.md']]) {
    assert.doesNotMatch(read(...file), /Disparadores de escalado|nombre accesible/i, file.join('/'));
  }
  assert.ok(readdirSync(join(ROOT, 'skills', 'revision-interfaz')).includes('SKILL.md'));
});
