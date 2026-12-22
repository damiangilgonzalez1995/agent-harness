import { test } from 'node:test';
import assert from 'node:assert/strict';
import { banner, bannerMode, celebrate } from '../scripts/lib/ui.js';
import { paint, to256, WAVE, HAPPY } from '../scripts/lib/mascot.js';
import { CHARS } from '../scripts/lib/mascot-frames.js';

const ESC = '\x1b';
const tty = (depth = 24) => {
  const out = { isTTY: true, getColorDepth: () => depth, text: '', write(s) { out.text += s; return true; } };
  return out;
};
const pipe = () => {
  const out = { isTTY: false, text: '', write(s) { out.text += s; return true; } };
  return out;
};
const visible = (s) => [...s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')].length;

test('bannerMode: sin TTY, NO_COLOR, CI o TERM=dumb cae a texto plano', () => {
  assert.equal(bannerMode({ out: pipe(), env: {}, argv: [] }), 'plain');
  assert.equal(bannerMode({ out: tty(), env: { NO_COLOR: '1' }, argv: [] }), 'plain');
  assert.equal(bannerMode({ out: tty(), env: { CI: 'true' }, argv: [] }), 'plain');
  assert.equal(bannerMode({ out: tty(), env: { TERM: 'dumb' }, argv: [] }), 'plain');
  assert.equal(bannerMode({ out: tty(4), env: {}, argv: [] }), 'plain', '16 colores no bastan para la mascota');
});

test('bannerMode: AGENT_HARNESS_NO_ANIMATION o --no-animation la dejan quieta; si no, saluda', () => {
  assert.equal(bannerMode({ out: tty(), env: { AGENT_HARNESS_NO_ANIMATION: '1' }, argv: [] }), 'static');
  assert.equal(bannerMode({ out: tty(), env: {}, argv: ['node', 'harness', '--no-animation'] }), 'static');
  assert.equal(bannerMode({ out: tty(), env: { AGENT_HARNESS_NO_ANIMATION: '0', CI: 'false' }, argv: [] }), 'animated');
  assert.equal(bannerMode({ out: tty(8), env: {}, argv: [] }), 'animated');
});

test('banner sin TTY: texto plano, sin escapes ni esperas', async () => {
  const out = pipe();
  let waited = 0;
  const mode = await banner(42, { out, env: {}, argv: [], wait: async (ms) => { waited += ms; } });
  assert.equal(mode, 'plain');
  assert.ok(!out.text.includes(ESC), 'ni un escape ANSI en una tubería');
  assert.match(out.text, /agent-harness/);
  assert.match(out.text, /42 skills · one CLI · zero bloat/);
  assert.equal(waited, 0);
});

test('banner con NO_COLOR en una terminal: el mismo texto plano', async () => {
  const out = tty();
  await banner(7, { out, env: { NO_COLOR: '1' }, argv: [], wait: async () => {} });
  assert.ok(!out.text.includes(ESC));
  assert.match(out.text, /7 skills/);
});

test('banner animado: dura menos de 1,5 s y cabe en 80 columnas', async () => {
  for (const depth of [24, 8]) {
    const out = tty(depth);
    let waited = 0;
    const mode = await banner(110, { out, env: {}, argv: [], wait: async (ms) => { waited += ms; } });
    assert.equal(mode, 'animated');
    assert.ok(waited > 0 && waited <= 1500, `espera total ${waited} ms`);
    for (const line of out.text.split('\n')) assert.ok(visible(line) <= 80, `línea de ${visible(line)} columnas`);
    assert.ok(out.text.includes('\x1b[?25l') && out.text.endsWith('\x1b[?25h\x1b[0m'), 'esconde el cursor y lo devuelve');
    assert.equal(out.text.includes('38;2;'), depth === 24, 'truecolor solo si la terminal lo anuncia');
  }
});

test('banner estático: la mascota a color, sin esperas ni cursor que sube', async () => {
  const out = tty();
  let waited = 0;
  await banner(110, { out, env: { AGENT_HARNESS_NO_ANIMATION: '1' }, argv: [], wait: async (ms) => { waited += ms; } });
  assert.equal(waited, 0);
  assert.ok(out.text.includes('▀'));
  assert.ok(!/\x1b\[\d+A/.test(out.text));
});

test('celebrate: texto plano sin TTY; mascota contenta con TTY', () => {
  const plain = pipe();
  celebrate('✅ Installed 3 skills', { out: plain, env: {}, argv: [] });
  assert.equal(plain.text, '\n✅ Installed 3 skills\n');
  const color = tty();
  celebrate('✅ Installed 3 skills', { out: color, env: {}, argv: [] });
  assert.ok(color.text.includes('▀') && color.text.includes('✅ Installed 3 skills'));
  for (const line of color.text.split('\n')) assert.ok(visible(line) <= 80);
});

test('fotogramas: alto par, solo caracteres de la paleta, todos del mismo alto', () => {
  for (const f of [...WAVE, HAPPY]) {
    assert.equal(f.length % 2, 0);
    assert.equal(f.length, WAVE[0].length);
    for (const row of f) for (const c of row) assert.ok(c === ' ' || CHARS.includes(c), `carácter ${c}`);
  }
  assert.equal(paint(WAVE[0]).length, WAVE[0].length / 2);
});

test('to256: naranja al cubo de color, negro a gris oscuro', () => {
  assert.equal(to256([224, 96, 44]), 16 + 36 * 4 + 6 * 1 + 0);
  assert.ok(to256([28, 15, 11]) >= 232 || to256([28, 15, 11]) === 16);
});
