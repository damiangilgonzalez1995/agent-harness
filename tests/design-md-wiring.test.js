import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Dónde engancha la colección DESIGN.md (#65): `design` (starting-point.md), `flujo-interfaz` y la
// galería de `redesign`. Son frases en prosa, pero cada una es una promesa que otra pieza espera:
// si se borra una, el agente deja de saber que la colección existe y nada más falla. Se vigilan aquí.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');
const index = JSON.parse(read('skills', 'design', 'references', 'design-md-index.json'));

test('starting-point.md ofrece la colección como fuente de candidatos dentro del mismo máximo de tres', () => {
  const t = read('skills', 'design', 'references', 'starting-point.md');
  assert.match(t, /design-md-collection\.md/);
  assert.match(t, /design-md get/);
  assert.match(t, /design-md check/);
  assert.match(t, /\bfalla\b/, 'un falla no se propone');
  assert.match(t, /At most \*\*three\*\* candidates/, 'el máximo de tres sigue ahí');
  assert.match(t, /same three|inside the three|counts? (inside|toward|within) the (same )?(three|maximum)/i, 'la colección no añade candidatos por encima del máximo');
  assert.match(t, /What the project already owns wins/, 'owned sigue mandando');
  assert.ok(t.split('\n').length <= 100, 'starting-point.md sigue bajo su tope de 100 líneas');
});

test('design/SKILL.md apunta a la guía de la colección desde el hueco de brand grounding', () => {
  assert.match(read('skills', 'design', 'SKILL.md'), /references\/design-md-collection\.md/);
});

test('inspiration-sources.md registra la colección con fecha de comprobación y commit', () => {
  const t = read('skills', 'design', 'references', 'inspiration-sources.md');
  assert.match(t, /awesome-design-md/);
  assert.match(t, /Checked \*\*2026-12-21\*\*/);
  assert.ok(t.includes(index.commit.slice(0, 7)), 'nombra el commit fijado');
});

test('flujo-interfaz tiene la fila de proyecto nuevo sin diseño y cita la colección', () => {
  const t = read('skills', 'flujo-interfaz', 'SKILL.md');
  assert.match(t, /\| Proyecto nuevo sin diseno[^|]*\|[^|]*starting-point/i);
  assert.match(t, /coleccion DESIGN\.md/i);
  assert.match(t, /design-md-collection\.md/);
});

test('la galería de redesign admite como mucho una dirección de la colección, medida, con procedencia y sin claude/anthropic', () => {
  const t = read('skills', 'redesign', 'SKILL.md');
  assert.match(t, /design-md-collection\.md/);
  assert.match(t, /como mucho \*\*una\*\* de las 3 direcciones/i);
  assert.match(t, /`check`/);
  assert.match(t, /`ok`/);
  assert.match(t, /design-md:<slug>@<commit corto>/);
  assert.match(t, /`claude`/);
  assert.match(t, /`anthropic`/);
  // La regla anterior sigue: ninguna dirección cae por defecto en crema + verde o terracota + serif.
  assert.match(t, /Ninguna dirección cae por defecto en fondo crema/);
  assert.match(t, /Inspo/);

  const informe = read('skills', 'redesign', 'informe.md');
  assert.match(informe, /design-md:<slug>@<commit corto>/, 'el formato de hallazgos admite la procedencia');
});

test('los evals de design y de redesign cubren la colección: tipo Linear, negarse a copiar Stripe, proyecto con identidad propia, una sola dirección', () => {
  const design = read('skills', 'design', 'evals', 'cases.yaml');
  assert.match(design, /algo tipo Linear/);
  assert.match(design, /igual que Stripe/);
  assert.match(design, /identidad propia/);
  assert.match(design, /design-md get/);
  assert.match(design, /propuesto/);
  const redesign = read('skills', 'redesign', 'evals', 'cases.yaml');
  assert.match(redesign, /colección DESIGN\.md/);
  assert.match(redesign, /como mucho una/i);
  const flujo = read('skills', 'flujo-interfaz', 'evals', 'cases.yaml');
  assert.match(flujo, /no se por donde empezar|sin diseno/i);
});

// ── licencia y paquete (#65 ticket 07) ──────────────────────────────────────

test('THIRD_PARTY_NOTICES.md nombra el repo, el mismo commit que el índice y el texto MIT', () => {
  const t = read('THIRD_PARTY_NOTICES.md');
  assert.ok(t.includes(index.repo), `no nombra ${index.repo}`);
  assert.ok(t.includes(index.commit), 'no nombra el commit fijado del índice (entero)');
  assert.match(t, /not distributed here|descargado bajo demanda|downloaded on demand/i);
  assert.match(t, /Copyright \(c\) 2026 VoltAgent/);
  assert.match(t, /Permission is hereby granted, free of charge/);
});

test('el paquete npm lleva el índice pero ni un solo fichero de la colección', () => {
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' });
  assert.equal(r.status, 0, r.stderr);
  const files = JSON.parse(r.stdout)[0].files.map((f) => f.path.replace(/\\/g, '/'));
  assert.ok(files.includes('skills/design/references/design-md-index.json'), 'el índice viaja con el paquete');
  assert.ok(files.includes('skills/design/scripts/design-md.mjs'));
  assert.ok(files.includes('skills/design/references/design-md-collection.md'));
  const content = files.filter((f) => /(^|\/)design-md\/[^/]+\/DESIGN\.md$/.test(f) || /(^|\/)design-md\/[^/]+\.md$/.test(f));
  assert.deepEqual(content, [], 'el paquete no puede llevar DESIGN.md de la colección');
  assert.ok(!files.some((f) => f.startsWith('tests/')), 'los tests (con la lista de Google Fonts) no viajan');
});

test('las docs de interfaz explican qué es la colección y cómo se usa', () => {
  const docs = read('docs', 'skills', '3-interfaz.md');
  assert.match(docs, /design-md list/);
  assert.match(docs, /awesome-design-md/);
  const readme = read('README.md');
  assert.match(readme, /design-md list/);
});
