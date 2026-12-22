import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `harness design-md …` es la misma pieza que `skills/design/scripts/design-md.mjs`, pero alcanzable
// desde `npx @damiangilgonzalez/harness`: una copia instalada del skill no tiene a su lado el módulo de
// contraste del harness, y por esta puerta sí. Sin red, sin asistente y sin harness en la carpeta.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'scripts', 'agent-harness.js');
const elsewhere = () => mkdtempSync(join(tmpdir(), 'agent-harness-design-md-'));
const harness = (cwd, ...args) => spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' });

test('design-md list responde desde el índice empaquetado, en una carpeta cualquiera', () => {
  const r = harness(elsewhere(), 'design-md', 'list', '--filtro', 'stripe');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^stripe\t/m);
});

test('design-md acepta la bandera --target del resto de comandos sin pasársela al script', () => {
  const r = harness(elsewhere(), 'design-md', 'list', '--filtro', 'stripe', '--target', 'claude');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^stripe\t/m);
});

test('design-md get con un slug que no existe falla con 2 y no crea nada', () => {
  const cwd = elsewhere();
  const r = harness(cwd, 'design-md', 'get', '../../etc/passwd');
  assert.equal(r.status, 2, r.stderr);
  assert.equal(existsSync(join(cwd, '.agent-harness')), false);
});

test('design-md sin subcomando enseña el uso y falla', () => {
  const r = harness(elsewhere(), 'design-md');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /list|get|check/);
});

test('la ayuda del CLI nombra design-md', () => {
  const r = harness(elsewhere(), '--help');
  assert.match(r.stdout, /design-md <list\|get\|check>/);
});
