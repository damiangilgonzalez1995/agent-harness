import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// La guía de la colección DESIGN.md (skills/design/references/design-md-collection.md) tiene tres
// listas que se pueden contradecir con el resto del repo sin que nadie lo vea: la tabla de fuentes de
// pago, la lista de marcas que no se ofrecen por defecto y la de candidatas por tipo de producto.
// Aquí se cruzan con lo que de verdad existe.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GUIDE = readFileSync(join(ROOT, 'skills', 'design', 'references', 'design-md-collection.md'), 'utf8');
const index = JSON.parse(readFileSync(join(ROOT, 'skills', 'design', 'references', 'design-md-index.json'), 'utf8'));
const google = JSON.parse(readFileSync(join(ROOT, 'tests', 'fixtures', 'google-fonts-families.json'), 'utf8'));
const GOOGLE = new Set(google.familias);

/** El texto de una sección `## <título que empieza por …>` hasta la siguiente `## `. */
function section(startsWith) {
  const lines = GUIDE.split('\n');
  const from = lines.findIndex((l) => l.startsWith('## ') && l.slice(3).replace(/^\d+\.\s*/, '').toLowerCase().startsWith(startsWith.toLowerCase()));
  assert.notEqual(from, -1, `la guía no tiene una sección «${startsWith}»`);
  const rest = lines.slice(from + 1);
  const to = rest.findIndex((l) => l.startsWith('## '));
  return (to === -1 ? rest : rest.slice(0, to)).join('\n');
}
const tableRows = (text) => text.split('\n')
  .filter((l) => l.startsWith('|') && !/^\|[\s:|-]+\|$/.test(l))
  .slice(1) // la cabecera
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

test('la lista de Google Fonts guardada en el repo es la real: miles de familias, con las conocidas dentro', () => {
  assert.ok(google.familias.length > 1500, `solo ${google.familias.length} familias`);
  for (const f of ['Inter', 'Roboto', 'Source Serif 4', 'Space Grotesk']) assert.ok(GOOGLE.has(f), f);
  assert.ok(!GOOGLE.has('Sohne') && !GOOGLE.has('Söhne'), 'Söhne no es de Google Fonts: por eso hay tabla');
  assert.match(google.descargado, /^\d{4}-\d{2}-\d{2}$/);
});

test('cada fuente sustituta de la tabla existe en Google Fonts (lista fija del repo)', () => {
  const rows = tableRows(section('Paid and proprietary fonts'));
  assert.ok(rows.length >= 15, `la tabla tiene ${rows.length} filas, se esperaban al menos 15`);
  for (const [original, sustituta] of rows) {
    const name = sustituta.replace(/`/g, '').trim();
    assert.ok(GOOGLE.has(name), `«${original}» → «${name}» no está en Google Fonts`);
    assert.ok(!GOOGLE.has(original.replace(/`/g, '').trim()) || original === name, `«${original}» ya está en Google Fonts, no necesita sustituta`);
  }
});

test('la tabla cubre las fuentes de pago que nombra el ticket', () => {
  const originals = tableRows(section('Paid and proprietary fonts')).map((r) => r[0].toLowerCase());
  for (const f of ['söhne', 'tiempos', 'styrene', 'sf pro', 'gt america', 'circular', 'graphik', 'calibre']) {
    assert.ok(originals.some((o) => o.includes(f)), `falta ${f} en la tabla`);
  }
});

test('la lista de «no se ofrecen por defecto» de la guía coincide con por_defecto: false del índice', () => {
  const body = section('Not offered by default');
  const listed = [...body.matchAll(/^- `([a-z0-9.-]+)`/gm)].map((m) => m[1]).sort();
  const excluded = index.entries.filter((e) => e.por_defecto === false).map((e) => e.slug).sort();
  assert.deepEqual(listed, excluded, 'la guía y el índice discrepan: se cambia uno, se cambia el otro (y design-md-pin.js)');
  assert.ok(listed.includes('claude') && listed.includes('anthropic'));
});

test('las marcas candidatas por tipo de producto existen en el índice y se ofrecen por defecto', () => {
  const rows = tableRows(section('Candidates by product type'));
  assert.ok(rows.length >= 6, 'una fila por tipo de producto de starting-point.md');
  const slugs = rows.flatMap((r) => [...r[1].matchAll(/`([a-z0-9.-]+)`/g)].map((m) => m[1]));
  assert.ok(slugs.length >= 18);
  for (const slug of slugs) {
    const e = index.entries.find((x) => x.slug === slug);
    assert.ok(e, `${slug} no está en el índice`);
    assert.equal(e.por_defecto, true, `${slug} está excluida por defecto y no puede ser candidata`);
  }
  // Los mismos tipos de producto que la tabla de starting-point.md, para que no se desalineen.
  const start = readFileSync(join(ROOT, 'skills', 'design', 'references', 'starting-point.md'), 'utf8');
  for (const [building] of rows) {
    assert.ok(start.toLowerCase().includes(building.toLowerCase()), `«${building}» no es un tipo de producto de starting-point.md`);
  }
});

test('la guía escribe el límite de marca y la forma de usar lo descargado', () => {
  const brand = section('Brand limit').toLowerCase();
  for (const word of ['name', 'logo', 'copy', 'illustration', 'colour', 'trademark']) {
    assert.ok(brand.includes(word), `el límite de marca no menciona «${word}»`);
  }
  const lower = GUIDE.toLowerCase();
  for (const needle of ['propuesto', '.agent-harness/design-md', 'design-md list', 'design-md get', 'design-md check', 'design-md.mjs']) {
    assert.ok(lower.includes(needle), `la guía no menciona «${needle}»`);
  }
  // El original descargado no se copia a la raíz del proyecto.
  assert.match(GUIDE, /never[^.]*(root|DESIGN\.md at the project)/i);
});

test('la guía dice qué hacer con falla, ilegible y sin red', () => {
  const lower = GUIDE.toLowerCase();
  for (const needle of ['falla', 'ilegible', 'no network', 'offline']) {
    assert.ok(lower.includes(needle), `la guía no cubre «${needle}»`);
  }
});

test('la guía respeta las reglas de las demás referencias: un solo mapa de tipo de producto, y cabe en una pantalla larga', () => {
  // starting-point.md es el único dueño del mapa «qué construyes → qué referencia» (su propio test lo exige).
  assert.ok(!GUIDE.includes('which bar'), 'la guía no debe repetir el mapa de starting-point.md');
  assert.ok(GUIDE.split('\n').length <= 140, `la guía tiene ${GUIDE.split('\n').length} líneas, el tope son 140`);
  assert.match(GUIDE, /^# Reference/);
  assert.match(GUIDE, /## See Also/);
});
