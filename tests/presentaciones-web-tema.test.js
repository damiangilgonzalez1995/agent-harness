import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio, checkPairings } from '../scripts/lib/starting-point.js';
import { contraste, hexToOklch } from '../skills/presentaciones-web/scripts/color.mjs';
import { contrasteSobreFondo } from '../skills/presentaciones-web/scripts/fondo.mjs';
import {
  TEMAS, TEMA_POR_DEFECTO, FONDO_ALFA_MAX, VARIABLES_DEL_MOTOR,
  esCliche, resolverTema, tokensCss,
} from '../skills/presentaciones-web/scripts/temas.mjs';

// Issue #69, ticket 12. El tema por defecto de la skill era literalmente el cliche de la IA:
// crema + verde + serif con cursiva de color. Estas pruebas lo vigilan con medidas, no con
// opiniones: el color se mide en OKLCH, el contraste en WCAG y la fuente se lee del propio tema.
// El tema `clasico` sigue existiendo, pero solo si el usuario lo pide con palabras.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'skills', 'presentaciones-web');
const read = (...p) => readFileSync(join(SKILL, ...p), 'utf8');
const NUEVOS = Object.keys(TEMAS).filter((id) => id !== 'clasico');
const hexes = (txt) => txt.match(/#[0-9a-fA-F]{6}\b/g) || [];

test('color.mjs mide igual que el medidor de contraste del harness', () => {
  const pares = [['#F9F7F3', '#050609'], ['#507255', '#F9F7F3'], ['#0A0C12', '#EEF1F7'], ['#FFFFFF', '#000000']];
  for (const [a, b] of pares) {
    assert.ok(Math.abs(contraste(a, b) - contrastRatio(a, b)) < 1e-9, `${a} / ${b}`);
  }
  assert.equal(Math.round(contraste('#FFFFFF', '#000000')), 21);
});

test('OKLCH: la crema cae en el rango calido, el blanco frio y el azul no', () => {
  const crema = hexToOklch('#F9F7F3');
  assert.ok(crema.L > 0.95 && crema.H > 70 && crema.H < 100, JSON.stringify(crema));
  assert.ok(hexToOklch('#FFFFFF').C < 0.001, 'el blanco no tiene croma');
  const verde = hexToOklch('#507255');
  assert.ok(verde.H > 130 && verde.H < 170, JSON.stringify(verde));
  const frio = hexToOklch('#F4F6FA');
  assert.ok(frio.H > 240 && frio.H < 290, JSON.stringify(frio));
});

test('el detector de cliche funciona: marca el tema clasico y marca cada senal por separado', () => {
  const c = esCliche(TEMAS.clasico);
  assert.deepEqual(
    { calido: c.fondoCalidoClaro, tierra: c.acentoTierra, serif: c.titularSerif },
    { calido: true, tierra: true, serif: true },
    'si el detector no marca el clasico, no vigila nada',
  );
  assert.equal(c.cliche, true);

  const base = TEMAS.noche;
  const crema = { ...base, tokens: { ...base.tokens, bg: '#F9F7F3' } };
  assert.equal(esCliche(crema).fondoCalidoClaro, true, 'un fondo crema se marca aunque el resto este bien');
  const verde = { ...base, tokens: { ...base.tokens, primary: '#507255' } };
  assert.equal(esCliche(verde).acentoTierra, true, 'un acento verde se marca');
  const terracota = { ...base, tokens: { ...base.tokens, primary: '#C2603A' } };
  assert.equal(esCliche(terracota).acentoTierra, true, 'un acento terracota se marca');
  const dorado = { ...base, tokens: { ...base.tokens, primary: '#D4A72C' } };
  assert.equal(esCliche(dorado).acentoTierra, true, 'un acento dorado se marca');
  const serif = { ...base, fuentes: { ...base.fuentes, titular: "'Cormorant Garamond', Georgia, serif" } };
  assert.equal(esCliche(serif).titularSerif, true, 'un titular serif se marca');
  const georgia = { ...base, fuentes: { ...base.fuentes, titular: 'Georgia, serif' } };
  assert.equal(esCliche(georgia).titularSerif, true);
  assert.equal(esCliche(base).cliche, false, 'el tema limpio no se marca');
});

test('ningun tema nuevo cae en el cliche, ni en una sola de sus tres senales', () => {
  assert.ok(NUEVOS.length >= 2, 'faltan los dos temas propios');
  for (const id of NUEVOS) {
    const c = esCliche(TEMAS[id]);
    assert.deepEqual(
      { calido: c.fondoCalidoClaro, tierra: c.acentoTierra, serif: c.titularSerif },
      { calido: false, tierra: false, serif: false },
      `el tema "${id}" repite una senal del cliche: ${JSON.stringify(c)}`,
    );
  }
});

test('hay exactamente un tema propio oscuro y uno claro', () => {
  const esquemas = NUEVOS.map((id) => TEMAS[id].esquema).sort();
  assert.deepEqual(esquemas, ['dark', 'light']);
});

test('sin --tema nunca se cae en clasico', () => {
  assert.notEqual(TEMA_POR_DEFECTO, 'clasico');
  assert.equal(esCliche(TEMAS[TEMA_POR_DEFECTO]).cliche, false);
  const r = resolverTema([]);
  assert.notEqual(r.id, 'clasico');
  assert.equal(r.porDefecto, true, 'debe avisar de que eligio por defecto, el agente tenia que preguntar');
  for (const args of [['deck-x'], ['deck-x', '--oscuro'], ['--claro']]) {
    assert.notEqual(resolverTema(args).id, 'clasico', args.join(' '));
  }
});

test('clasico solo sale si se pide con palabras', () => {
  assert.equal(resolverTema(['--tema', 'clasico']).id, 'clasico');
  assert.equal(resolverTema(['--tema=clasico']).id, 'clasico');
  assert.equal(resolverTema(['--oscuro']).id, TEMAS.noche.esquema === 'dark' ? 'noche' : 'dia');
  assert.throws(() => resolverTema(['--tema', 'inventado']), /noche|dia|clasico/);
  assert.throws(() => resolverTema(['--tema']), /--tema/);
});

test('contraste de texto >= 4.5:1 en los temas nuevos, medido con checkPairings', () => {
  for (const id of NUEVOS) {
    const t = TEMAS[id].tokens;
    const medida = checkPairings([
      { role: 'ground', hex: t.bg },
      { role: 'ink', hex: t.fg },
      { role: 'secondary', hex: t['fg-muted'] },
      { role: 'accent', hex: t.primary },
    ]);
    assert.ok(medida.ok, `${id}: ${medida.reason}`);
    for (const [nombre, fg, fondo] of [
      ['fg-faint', t['fg-faint'], t.bg],
      ['fg / surface-2', t.fg, t['surface-2']],
      ['fg-muted / surface-2', t['fg-muted'], t['surface-2']],
      ['fg-faint / surface-2', t['fg-faint'], t['surface-2']],
      ['primary', t.primary, t.bg],
      ['accent-ink / primary', t['accent-ink'], t.primary],
      ...hexes(t.accent).map((h) => [`degradado ${h}`, h, t.bg]),
    ]) {
      const r = contraste(fg, fondo);
      assert.ok(r >= 4.5, `${id}: ${nombre} da ${r.toFixed(2)}:1 (< 4.5)`);
    }
  }
});

test('el texto sigue legible sobre el fondo animado en su punto mas claro', () => {
  // Peor instante: la mancha de --primary a FONDO_ALFA_MAX (el mismo numero que fija
  // references/fondos-y-diagramas.md) y, encima, una de las manchas que el motor pinta siempre.
  for (const id of NUEVOS) {
    const r = contrasteSobreFondo(TEMAS[id].tokens, FONDO_ALFA_MAX);
    assert.deepEqual(r.noMedido, [], `${id}: algo no se pudo medir`);
    assert.deepEqual(r.fallos, [], `${id}: ${JSON.stringify(r.fallos)}`);
    assert.ok(r.ok);
  }
});

test('cada tema define todas las variables que usa el motor', () => {
  for (const id of Object.keys(TEMAS)) {
    const css = tokensCss(TEMAS[id]);
    for (const v of VARIABLES_DEL_MOTOR) {
      assert.match(css, new RegExp(`--${v}:\\s*\\S`), `${id}: falta --${v}`);
    }
    assert.match(css, /^:root \{/);
  }
});

test('crear-deck.mjs no lleva colores ni fuentes del cliche cableados', () => {
  const src = read('scripts', 'crear-deck.mjs');
  assert.doesNotMatch(src, /#F9F7F3|#507255|Cormorant/i, 'el cliche vive solo en temas.mjs, como tema clasico');
  assert.match(src, /from "\.\/temas\.mjs"|from '\.\/temas\.mjs'/);
  const temas = read('scripts', 'temas.mjs');
  const antesDeClasico = temas.split(/clasico\s*:/)[0];
  assert.doesNotMatch(antesDeClasico, /Cormorant|#F9F7F3|#507255/, 'ningun tema nuevo toca el cliche');
});

test('la CLI lista los temas sin red y avisa de que clasico es opt-in', () => {
  const r = spawnSync(process.execPath, [join(SKILL, 'scripts', 'crear-deck.mjs'), '--temas'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  for (const id of Object.keys(TEMAS)) assert.match(r.stdout, new RegExp(`\\b${id}\\b`));
  assert.match(r.stdout, /clasico[^\n]*(solo|only)[^\n]*(pide|ask)/i);
});

test('la CLI sin carpeta da el uso y falla, aunque se pida clasico', () => {
  const r = spawnSync(process.execPath, [join(SKILL, 'scripts', 'crear-deck.mjs'), '--tema', 'clasico'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /Uso:/);
});

test('el SKILL.md ya no ensena la paleta crema + verde ni el estilo de titulares atado a ella', () => {
  const body = read('SKILL.md');
  assert.doesNotMatch(body, /#F9F7F3|#507255|#F1ECE3|#BAAB94/i, 'sin paleta de referencia con la crema');
  assert.doesNotMatch(body, /Paleta de referencia/i);
  assert.doesNotMatch(body, /Cormorant/i);
  assert.doesNotMatch(body, /cursiva marr[oó]n|--fg-faint\)' \}\}>/i, 'sin la cursiva de color');
  assert.match(body, /--tema/);
  assert.match(body, /clasico[^\n]*(pid|solo)/i, 'clasico solo si el usuario lo pide');
});
