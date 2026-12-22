import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { main, parseColors, mapRoles } from '../skills/design/scripts/design-md.mjs';
import { checkPairings } from '../scripts/lib/starting-point.js';

// `check <slug>`: mide el contraste de un DESIGN.md bajado ANTES de proponerlo. Reutiliza
// `checkPairings` del harness (no reescribe el cálculo) y nunca informa `ok` sin haber medido:
// la ausencia de prueba no es un verde.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT_SRC = readFileSync(join(ROOT, 'skills', 'design', 'scripts', 'design-md.mjs'), 'utf8');
const COMMIT = 'f263c872e7ca1d41581cfee762df0017ce9018cc';
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const fm = (colors) => `---\nversion: alpha\nname: Fx-Inspired\ndescription: texto\n\ncolors:\n${colors}\n\ntypography:\n  body:\n    fontFamily: "Inter"\n---\n# Fixture\n`;
const FIXTURES = {
  pasa: fm('  primary: "#533afd"\n  on-primary: "#ffffff"\n  ink: "#0d253d"\n  canvas: "#ffffff"\n  hairline: "#e3e8ee"'),
  // ink #949494 sobre #ffffff = 3.03:1, por debajo del 4.5 del texto
  falla: fm('  primary: "#533afd"\n  on-primary: "#ffffff"\n  ink: "#949494"\n  canvas: "#ffffff"'),
  // el texto del botón (blanco) sobre un amarillo claro no llega a 4.5
  botonmalo: fm('  primary: "#ffd21e"\n  on-primary: "#ffffff"\n  ink: "#111111"\n  canvas: "#ffffff"'),
  sincolores: '---\nversion: alpha\nname: Nada\n---\n# Sin colors\n',
  sinfrontmatter: '# Design System Inspired by Algo\n\n## 1. Visual Theme\nprosa\n',
  sinink: fm('  primary: "#533afd"\n  canvas: "#ffffff"'),
  sinprimary: fm('  ink: "#0d253d"\n  canvas: "#ffffff"'),
  malhex: fm('  primary: "#533afd"\n  ink: "rgb(1,2,3)"\n  canvas: "#ffffff"'),
  corto: fm('  primary: "#53f"\n  on-primary: "#fff"\n  ink: "#000"\n  canvas: "#fff"'),
  oscuro: fm("  primary: '#ff6b00'\n  on-primary: '#000000'\n  ink: '#f5f5f5'\n  canvas: '#0b0b0b'  # fondo oscuro"),
};

function setup() {
  const cwd = mkdtempSync(join(tmpdir(), 'design-md-check-'));
  const dest = join(cwd, '.agent-harness', 'design-md');
  mkdirSync(dest, { recursive: true });
  const entries = [];
  for (const [slug, body] of Object.entries(FIXTURES)) {
    const buf = Buffer.from(body);
    entries.push({ slug, categoria: 'x', descripcion: slug, path: `design-md/${slug}/DESIGN.md`, sha256: sha256(buf), bytes: buf.length, por_defecto: true });
    // Tal como lo deja `get`: cabecera de procedencia + contenido original.
    const header = `<!-- agent-harness:design-md\nrepo: VoltAgent/awesome-design-md\ncommit: ${COMMIT.slice(0, 7)}\nsha256: ${sha256(buf)}\n-->\n`;
    writeFileSync(join(dest, `${slug}.md`), Buffer.concat([Buffer.from(header), buf]));
  }
  const indexPath = join(cwd, 'indice.json');
  writeFileSync(indexPath, JSON.stringify({ repo: 'VoltAgent/awesome-design-md', commit: COMMIT, license: 'MIT', entries }));
  const logs = { out: [], err: [] };
  const io = { cwd, indexPath, fetchImpl: async () => { throw new Error('check no usa la red'); }, out: (s) => logs.out.push(s), err: (s) => logs.err.push(s) };
  const check = async (slug, ...rest) => {
    logs.out.length = 0; logs.err.length = 0;
    const code = await main(['check', slug, '--json', ...rest], io);
    return { code, json: logs.out.length ? JSON.parse(logs.out.join('')) : null, err: logs.err.join(''), dest };
  };
  return { cwd, dest, io, check, logs };
}

test('un DESIGN.md que mide bien devuelve ok, con todos los pares medidos y exit 0', async () => {
  const t = setup();
  const r = await t.check('pasa');
  assert.equal(r.code, 0, r.err);
  assert.equal(r.json.slug, 'pasa');
  assert.equal(r.json.estado, 'ok');
  const roles = r.json.pares.map((p) => p.rol);
  assert.ok(roles.includes('ink') && roles.includes('accent') && roles.includes('on-primary'), roles.join(','));
  for (const p of r.json.pares) {
    assert.equal(p.ok, true);
    assert.ok(p.ratio >= p.min, `${p.rol}: ${p.ratio} < ${p.min}`);
    assert.match(p.fg, /^#[0-9a-f]{6}$/);
    assert.match(p.bg, /^#[0-9a-f]{6}$/);
  }
});

test('ink sobre canvas a 3:1 devuelve falla y exit distinto de 0: ese DESIGN.md no se propone', async () => {
  const t = setup();
  const r = await t.check('falla');
  assert.equal(r.json.estado, 'falla');
  assert.notEqual(r.code, 0);
  const ink = r.json.pares.find((p) => p.rol === 'ink');
  assert.equal(ink.ok, false);
  assert.equal(ink.ratio, 3.03);
  assert.equal(ink.min, 4.5);
});

test('el texto del botón sobre el primario también se mide (on-primary sobre primary)', async () => {
  const t = setup();
  const r = await t.check('botonmalo');
  assert.equal(r.json.estado, 'falla');
  const on = r.json.pares.find((p) => p.rol === 'on-primary');
  assert.ok(on, 'se midió el par del botón');
  assert.equal(on.ok, false);
  assert.equal(on.bg, '#ffd21e');
});

test('sin bloque colors:, sin frontmatter o sin un rol: ilegible, nunca ok', async () => {
  const t = setup();
  for (const [slug, falta] of [['sincolores', null], ['sinfrontmatter', null], ['sinink', 'ink'], ['sinprimary', 'accent']]) {
    const r = await t.check(slug);
    assert.equal(r.json.estado, 'ilegible', `${slug} dio ${r.json.estado}`);
    assert.notEqual(r.code, 0, slug);
    assert.ok(r.json.motivo && r.json.motivo.length > 5, `${slug}: sin motivo`);
    if (falta) assert.ok(r.json.faltan.includes(falta), `${slug}: faltan=${r.json.faltan}`);
  }
});

test('un color que no es hex medible hace el DESIGN.md ilegible, no ok con los pares que sí se pudieron medir', async () => {
  const t = setup();
  const r = await t.check('malhex');
  assert.equal(r.json.estado, 'ilegible');
  assert.ok(r.json.faltan.includes('ink'));
});

test('hex de 3 cifras y comillas simples y comentarios al final de línea se leen bien', async () => {
  const t = setup();
  const corto = await t.check('corto');
  assert.equal(corto.json.estado, 'ok', corto.json.motivo);
  const oscuro = await t.check('oscuro');
  assert.equal(oscuro.json.estado, 'ok', oscuro.json.motivo);
  assert.equal(oscuro.json.pares.find((p) => p.rol === 'ink').bg, '#0b0b0b');
});

test('check de un slug que no se ha bajado dice que falta get, y no es ok', async () => {
  const t = setup();
  mkdirSync(join(t.cwd, 'vacio'), { recursive: true });
  const r = await t.check('pasa', '--dest', 'vacio');
  assert.equal(r.json.estado, 'ilegible');
  assert.match(r.json.motivo, /get/);
});

test('check de un slug fuera del índice o con ../ es un error de uso, sin tocar disco', async () => {
  const t = setup();
  for (const evil of ['no-existe', '../pasa', 'pasa/..']) {
    const r = await t.check(evil);
    assert.notEqual(r.code, 0, evil);
    assert.equal(r.json, null, evil);
  }
});

test('un fichero bajado que ya no cuadra con el hash del índice no se mide: ilegible', async () => {
  const t = setup();
  const f = join(t.dest, 'pasa.md');
  writeFileSync(f, `${readFileSync(f, 'utf8')}\n# añadido a mano\n`);
  const r = await t.check('pasa');
  assert.equal(r.json.estado, 'ilegible');
  assert.match(r.json.motivo, /hash|sha256/i);
});

test('sin --json imprime una línea legible por par y el veredicto', async () => {
  const t = setup();
  const code = await main(['check', 'falla'], t.io);
  assert.notEqual(code, 0);
  const text = t.logs.out.join('');
  assert.match(text, /falla/i);
  assert.match(text, /ink/);
  assert.match(text, /3\.03/);
});

// ── reutiliza checkPairings; no lo reescribe ────────────────────────────────

test('el módulo importa checkPairings del harness en vez de duplicar el cálculo de contraste', () => {
  assert.match(SCRIPT_SRC, /starting-point\.js/, 'no apunta a scripts/lib/starting-point.js');
  assert.match(SCRIPT_SRC, /checkPairings/);
  // Nada de la fórmula WCAG a mano: ni luminancia, ni la potencia 2.4 del sRGB, ni su propio ratio.
  assert.doesNotMatch(SCRIPT_SRC, /\*\*\s*2\.4|Math\.pow\([^)]*2\.4|0\.2126|0\.7152|function\s+(contrastRatio|luminance)/);
});

test('los números salen de checkPairings: el mismo par da el mismo ratio que la función del harness', async () => {
  const t = setup();
  const r = await t.check('falla');
  const direct = checkPairings([
    { role: 'ground', hex: '#ffffff' },
    { role: 'ink', hex: '#949494' },
  ]);
  assert.equal(r.json.pares.find((p) => p.rol === 'ink').ratio, direct.pairs[0].ratio);
});

// ── el parser de colors y el reparto de roles ───────────────────────────────

test('parseColors solo lee el bloque colors: y se para al salir de él', () => {
  const colors = parseColors(FIXTURES.pasa);
  assert.deepEqual(Object.keys(colors).sort(), ['canvas', 'hairline', 'ink', 'on-primary', 'primary']);
  assert.equal(colors.ink, '#0d253d');
  assert.equal(parseColors(FIXTURES.sinfrontmatter), null);
  assert.equal(parseColors(FIXTURES.sincolores), null);
});

test('mapRoles: canvas*/surface* → ground, ink*/text* → ink, primary → accent', () => {
  assert.deepEqual(mapRoles({ canvas: '#ffffff', ink: '#000000', primary: '#ff0000' }).roles, { ground: 'canvas', ink: 'ink', accent: 'primary' });
  const alt = mapRoles({ 'canvas-light': '#ffffff', 'ink-strong': '#000000', surface: '#eeeeee', primary: '#ff0000' });
  assert.equal(alt.roles.ground, 'canvas-light', 'canvas* gana a surface*');
  assert.equal(alt.roles.ink, 'ink-strong');
  const surfaceOnly = mapRoles({ surface: '#ffffff', text: '#000000', primary: '#ff0000' });
  assert.deepEqual(surfaceOnly.roles, { ground: 'surface', ink: 'text', accent: 'primary' });
  assert.deepEqual(mapRoles({ primary: '#ff0000' }).faltan.sort(), ['ground', 'ink']);
});

// ── nunca ok sin medir ──────────────────────────────────────────────────────

test('si la función de contraste no llega a medir nada (ok:false sin fallos), el veredicto es ilegible, no ok', async () => {
  const t = setup();
  const sinMedir = () => ({ ok: false, pairs: [], failures: [], skipped: [], unparsed: [], reason: 'no hay nada que medir' });
  const code = await main(['check', 'pasa', '--json'], { ...t.io, checkPairings: sinMedir });
  const json = JSON.parse(t.logs.out.join(''));
  assert.equal(json.estado, 'ilegible');
  assert.notEqual(code, 0);
});

test('una copia instalada fuera del paquete no encuentra el contraste: lo dice y no da ok; con AGENT_HARNESS_DIR sí mide', async () => {
  const t = setup();
  // Una copia del script en una carpeta sin `scripts/lib/starting-point.js` a tres niveles, como queda
  // dentro de .agent-harness/skills/design de un proyecto.
  const lone = join(t.cwd, 'instalada', 'skills', 'design', 'scripts');
  mkdirSync(lone, { recursive: true });
  writeFileSync(join(lone, 'design-md.mjs'), SCRIPT_SRC);
  const { main: installed } = await import(pathToFileURL(join(lone, 'design-md.mjs')).href);
  const prev = process.env.AGENT_HARNESS_DIR;
  try {
    delete process.env.AGENT_HARNESS_DIR;
    const code = await installed(['check', 'pasa', '--json'], t.io);
    const json = JSON.parse(t.logs.out.join(''));
    assert.equal(json.estado, 'ilegible', 'sin poder medir, nunca ok');
    assert.notEqual(code, 0);
    assert.match(json.motivo, /contraste/i);
    assert.match(json.motivo, /npx @damiangilgonzalez\/agent-harness design-md/, 'dice cómo medirlo');

    t.logs.out.length = 0;
    process.env.AGENT_HARNESS_DIR = ROOT;
    assert.equal(await installed(['check', 'pasa', '--json'], t.io), 0);
    assert.equal(JSON.parse(t.logs.out.join('')).estado, 'ok');
  } finally {
    if (prev === undefined) delete process.env.AGENT_HARNESS_DIR; else process.env.AGENT_HARNESS_DIR = prev;
  }
});

// ── marcas con un lienzo de noche y otro de día ─────────────────────────────

test('si la marca trae un lienzo oscuro y otro claro, la tinta se mide sobre el que lleva su texto', async () => {
  const t = setup();
  const noche = fm('  primary: "#000000"\n  on-primary: "#ffffff"\n  ink: "#000000"\n  canvas-night: "#000000"\n  canvas-light: "#ffffff"');
  const buf = Buffer.from(noche);
  const hash = sha256(buf);
  writeFileSync(join(t.dest, 'noche.md'), Buffer.concat([Buffer.from(`<!-- agent-harness:design-md\nsha256: ${hash}\n-->\n`), buf]));
  const index = JSON.parse(readFileSync(join(t.cwd, 'indice.json'), 'utf8'));
  index.entries.push({ slug: 'noche', categoria: 'x', descripcion: 'x', path: 'design-md/noche/DESIGN.md', sha256: hash, bytes: buf.length, por_defecto: true });
  writeFileSync(join(t.cwd, 'indice.json'), JSON.stringify(index));

  const r = await t.check('noche');
  assert.equal(r.json.estado, 'ok', r.json.motivo);
  assert.equal(r.json.pares.find((p) => p.rol === 'ink').bg, '#ffffff', 'ink negro medido sobre el lienzo claro, no sobre el negro');
});

test('si ningún lienzo da contraste a la tinta, sigue siendo falla', async () => {
  const t = setup();
  const malo = fm('  primary: "#533afd"\n  ink: "#777777"\n  canvas-a: "#888888"\n  canvas-b: "#999999"');
  const buf = Buffer.from(malo);
  const hash = sha256(buf);
  writeFileSync(join(t.dest, 'malo.md'), Buffer.concat([Buffer.from(`<!-- agent-harness:design-md\nsha256: ${hash}\n-->\n`), buf]));
  const index = JSON.parse(readFileSync(join(t.cwd, 'indice.json'), 'utf8'));
  index.entries.push({ slug: 'malo', categoria: 'x', descripcion: 'x', path: 'design-md/malo/DESIGN.md', sha256: hash, bytes: buf.length, por_defecto: true });
  writeFileSync(join(t.cwd, 'indice.json'), JSON.stringify(index));
  const r = await t.check('malo');
  assert.equal(r.json.estado, 'falla');
});

test('mapRoles lista todos los lienzos candidatos, con canvas* por delante de surface*', () => {
  const m = mapRoles({ 'canvas-night': '#000000', 'canvas-light': '#ffffff', surface: '#eeeeee', ink: '#000000', primary: '#ff0000' });
  assert.deepEqual(m.groundCandidates, ['canvas-night', 'canvas-light']);
  assert.equal(mapRoles({ surface: '#ffffff', 'surface-soft': '#eeeeee', ink: '#000000', primary: '#ff0000' }).groundCandidates.length, 2);
});
