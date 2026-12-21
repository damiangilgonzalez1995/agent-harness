import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// El índice de la colección DESIGN.md (VoltAgent/awesome-design-md, MIT): solo metadatos, fijado a un
// commit, con el sha256 de cada fichero. El contenido de los DESIGN.md nunca viaja con el paquete: se
// baja bajo demanda y se verifica contra este hash. Si el índice se corrompe, `get` baja un fichero
// que nadie ha revisado, así que su forma se vigila aquí, entrada por entrada.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INDEX_PATH = join(ROOT, 'skills', 'design', 'references', 'design-md-index.json');
const index = JSON.parse(readFileSync(INDEX_PATH, 'utf8'));

const ALLOWED_ENTRY_KEYS = new Set(['slug', 'categoria', 'descripcion', 'path', 'sha256', 'bytes', 'por_defecto', 'motivo']);

test('el índice nombra repo, licencia y un commit completo (nunca rama ni tag)', () => {
  assert.equal(index.repo, 'VoltAgent/awesome-design-md');
  assert.equal(index.license, 'MIT');
  assert.match(index.commit, /^[0-9a-f]{40}$/, `commit no es un SHA de 40: ${index.commit}`);
  assert.ok(Array.isArray(index.entries), 'entries es una lista');
});

test('134 entradas al commit fijado, con slugs únicos y seguros', () => {
  assert.equal(index.entries.length, 134);
  const slugs = index.entries.map((e) => e.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'slugs duplicados');
  for (const slug of slugs) {
    // Un slug acaba en una ruta de disco y en una URL: sin separadores, sin `..`, sin mayúsculas.
    assert.match(slug, /^[a-z0-9][a-z0-9.-]*$/, `slug inseguro: ${slug}`);
    assert.ok(!slug.includes('..'), `slug con "..": ${slug}`);
  }
});

test('cada entrada trae el sha256 (64 hex), el tamaño, la ruta del DESIGN.md y una descripción', () => {
  for (const e of index.entries) {
    assert.match(e.sha256, /^[0-9a-f]{64}$/, `${e.slug}: sha256 mal formado`);
    assert.ok(Number.isInteger(e.bytes) && e.bytes > 0, `${e.slug}: bytes`);
    assert.equal(e.path, `design-md/${e.slug}/DESIGN.md`, `${e.slug}: la ruta se deriva del slug`);
    assert.ok(typeof e.descripcion === 'string' && e.descripcion.trim().length > 0, `${e.slug}: sin descripción`);
    assert.ok(typeof e.categoria === 'string' && e.categoria.length > 0, `${e.slug}: sin categoría`);
    assert.equal(typeof e.por_defecto, 'boolean', `${e.slug}: por_defecto explícito`);
  }
});

test('el índice no contiene contenido de ningún DESIGN.md: solo campos de metadatos', () => {
  for (const e of index.entries) {
    const extra = Object.keys(e).filter((k) => !ALLOWED_ENTRY_KEYS.has(k));
    assert.deepEqual(extra, [], `${e.slug}: campos fuera de la lista de metadatos`);
    // Una descripción es una línea del README, no un trozo del fichero.
    assert.ok(e.descripcion.length <= 400, `${e.slug}: la descripción parece contenido (${e.descripcion.length} caracteres)`);
    assert.ok(!/\n/.test(e.descripcion), `${e.slug}: la descripción ocupa más de una línea`);
  }
  assert.ok(readFileSync(INDEX_PATH, 'utf8').length < 80_000, 'el índice debe ser pequeño: metadatos, no contenido');
});

test('claude y anthropic no se ofrecen por defecto, y llevan el motivo escrito', () => {
  for (const slug of ['claude', 'anthropic']) {
    const e = index.entries.find((x) => x.slug === slug);
    assert.ok(e, `${slug} está en la colección`);
    assert.equal(e.por_defecto, false, `${slug} es justo el cliché que el harness evita`);
    assert.ok(e.motivo && e.motivo.length > 10, `${slug}: sin motivo`);
  }
});

test('por_defecto: false siempre lleva motivo; por_defecto: true nunca', () => {
  for (const e of index.entries) {
    if (e.por_defecto === false) assert.ok(e.motivo, `${e.slug}: excluida sin motivo`);
    else assert.equal(e.motivo, undefined, `${e.slug}: motivo en una entrada que sí se ofrece`);
  }
});
