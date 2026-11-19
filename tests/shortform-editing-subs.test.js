import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(here, '..', 'skills', 'shortform-editing', 'scripts', 'motor', 'subs.js');
// subs.js is a plain browser script (the package is ESM): load it as a script with a CJS-style `module`.
const sandbox = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync(FILE, 'utf8'), sandbox);
const { SUBS_POS } = sandbox.module.exports;
const H = 1920, ALTO = 140;

test('default captions sit in the lower third', () => {
  const p = SUBS_POS(H, ALTO, null);
  assert.ok(p.top >= 0.70 * H, `top ${p.top} too high`);
  assert.ok(p.top + ALTO <= 0.87 * H, 'bottom edge past 0.87H');
});

test('a bottom resource lifts captions but never into the face', () => {
  const def = SUBS_POS(H, ALTO, null).top;
  const up = SUBS_POS(H, ALTO, 'abajo').top;
  assert.ok(up >= 0.60 * H && up < def, `lifted top ${up}`);
});

test('full-screen resource hides captions', () => {
  assert.strictEqual(SUBS_POS(H, ALTO, 'pantalla'), null);
});

test('corner, top, side resources do not move captions', () => {
  const def = SUBS_POS(H, ALTO, null);
  for (const z of ['esquina', 'arriba', 'izquierda', 'derecha']) {
    assert.deepStrictEqual(SUBS_POS(H, ALTO, z), def, z);
  }
});

test('a tall box is clamped above the bottom reserve', () => {
  const p = SUBS_POS(H, 300, null);
  assert.ok(p.top + 300 <= 0.87 * H);
});

test('no Carmen palette in the engine', () => {
  const src = fs.readFileSync(FILE, 'utf8').toUpperCase();
  for (const hex of ['#B09BBA', '#8E73A0', '#3A2E39', '#FAF6F0', '#E2DACE', '#A3B19B']) {
    assert.ok(!src.includes(hex), hex);
  }
});

test('a very tall box never lifts captions above the floors', () => {
  assert.ok(SUBS_POS(H, 1000, 'abajo').top >= 0.60 * H);
  assert.ok(SUBS_POS(H, 1000, null).top >= 0.70 * H);
});
