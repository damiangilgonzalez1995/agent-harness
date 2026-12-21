import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compararCapturas, veredictoFondo, restosDemo, contrasteSobreFondo, MARCA_FONDO } from '../skills/presentaciones-web/scripts/fondo.mjs';
import { FONDO_ALFA_MAX, TEMAS } from '../skills/presentaciones-web/scripts/temas.mjs';

// Issue #69, ticket 11. Todo deck lleva un fondo animado y diagramas con Build, y el fondo tiene
// que quedarse quieto con prefers-reduced-motion. Sin navegador en este repo, lo que se puede
// probar sin Playwright es el veredicto (las dos capturas, iguales o distintas) y la guia.
const SKILL = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'presentaciones-web');
const read = (...p) => readFileSync(join(SKILL, ...p), 'utf8');
const png = (...bytes) => Buffer.from([137, 80, 78, 71, ...bytes]);

test('compararCapturas distingue capturas iguales, distintas y de distinto tamaño', () => {
  assert.deepEqual(compararCapturas(png(1, 2, 3), png(1, 2, 3)), { iguales: true, distintos: 0 });
  const r = compararCapturas(png(1, 2, 3), png(1, 9, 3));
  assert.equal(r.iguales, false);
  assert.equal(r.distintos, 1);
  assert.equal(compararCapturas(png(1), png(1, 2)).iguales, false);
});

test('veredictoFondo: aprueba un fondo que se mueve y se queda quieto con reduced-motion', () => {
  const v = veredictoFondo({
    hay: true,
    normal: [png(1), png(2)],
    reducido: [png(7), png(7)],
  });
  assert.equal(v.ok, true);
  assert.deepEqual(v.problemas, []);
});

test('veredictoFondo: suspende si no hay fondo', () => {
  const v = veredictoFondo({ hay: false, normal: [png(1), png(2)], reducido: [png(7), png(7)] });
  assert.equal(v.ok, false);
  assert.match(v.problemas.join('\n'), new RegExp(MARCA_FONDO));
});

test('veredictoFondo: suspende si con reduced-motion el fondo sigue moviendose', () => {
  const v = veredictoFondo({ hay: true, normal: [png(1), png(2)], reducido: [png(7), png(8)] });
  assert.equal(v.ok, false);
  assert.match(v.problemas.join('\n'), /reduced-motion/);
});

test('veredictoFondo: suspende un fondo que no se mueve ni en modo normal', () => {
  const v = veredictoFondo({ hay: true, normal: [png(1), png(1)], reducido: [png(1), png(1)] });
  assert.equal(v.ok, false);
  assert.match(v.problemas.join('\n'), /no se mueve/);
});

test('veredictoFondo: sin capturas de una de las dos pruebas no aprueba en vacio', () => {
  assert.equal(veredictoFondo({ hay: true, normal: [png(1), png(2)] }).ok, false);
  assert.equal(veredictoFondo({ hay: true }).ok, false);
});

test('restosDemo encuentra lo que viene del ejemplo del motor y deja pasar un deck limpio', () => {
  assert.deepEqual(restosDemo('Northwind Traders crecio hasta $4.2M', 'Mi clase'), ['Northwind', '$4.2M']);
  assert.deepEqual(restosDemo('Webhooks en la practica', 'Replace — your deck title'), ['titulo sin poner']);
  assert.deepEqual(restosDemo('Webhooks en la practica', 'Webhooks para principiantes'), []);
});

test('contrasteSobreFondo mide el texto contra la mancha del fondo a su alfa maximo', () => {
  for (const id of ['noche', 'dia']) {
    const r = contrasteSobreFondo(TEMAS[id].tokens, FONDO_ALFA_MAX);
    assert.equal(r.ok, true, `${id}: ${JSON.stringify(r.fallos)}`);
    assert.deepEqual(r.noMedido, []);
    assert.ok(r.medidas.length >= 4);
  }
});

test('contrasteSobreFondo suspende cuando la mancha se come el texto', () => {
  // Texto gris claro sobre un fondo claro con una mancha oscura: ilegible en el peor instante.
  const malo = { bg: '#F4F6FA', primary: '#0A0C12', fg: '#0E1322', 'fg-muted': '#9AA3B6', 'fg-faint': '#B5BCCB' };
  const r = contrasteSobreFondo(malo, 0.5);
  assert.equal(r.ok, false);
  assert.ok(r.fallos.some((f) => f.rol === 'fg-muted'));
});

test('contrasteSobreFondo no da por bueno lo que no pudo medir', () => {
  const raro = { ...TEMAS.noche.tokens, bg: 'oklch(0.2 0.01 270)' };
  const r = contrasteSobreFondo(raro, FONDO_ALFA_MAX);
  assert.equal(r.ok, false, 'sin medir no hay aprobado');
  assert.ok(r.noMedido.includes('bg'));
});

test('capturas.mjs usa el veredicto y emula reduced-motion', () => {
  const src = read('scripts', 'capturas.mjs');
  assert.match(src, /from ["']\.\/fondo\.mjs["']/);
  assert.match(src, /reducedMotion:\s*["']reduce["']/);
  assert.match(src, /--sin-fondo/);
  assert.match(src, /restosDemo/);
});

// ---- La guia -------------------------------------------------------------------------------

const guia = () => read('references', 'fondos-y-diagramas.md');
const secciones = (md, prefijo) => md.split(/^### /m).slice(1).filter((s) => s.startsWith(prefijo));

test('la guia ofrece de 4 a 6 fondos, cada uno con codigo, marca, coste y cuando no', () => {
  const fondos = secciones(guia(), 'Fondo');
  assert.ok(fondos.length >= 4 && fondos.length <= 6, `hay ${fondos.length} fondos`);
  for (const f of fondos) {
    const nombre = f.split('\n')[0];
    assert.match(f, /```tsx|```css/, `${nombre}: sin codigo`);
    assert.match(f, new RegExp(MARCA_FONDO), `${nombre}: sin ${MARCA_FONDO}`);
    assert.match(f, /prefers-reduced-motion|useReducedMotion/, `${nombre}: no respeta reduced-motion`);
    assert.match(f, /\*\*Coste/, `${nombre}: sin coste`);
    assert.match(f, /\*\*Cuándo no/, `${nombre}: sin "cuando no"`);
  }
});

test('la guia ofrece al menos cuatro diagramas con Build', () => {
  const diagramas = secciones(guia(), 'Diagrama');
  assert.ok(diagramas.length >= 4, `hay ${diagramas.length} diagramas`);
  const nombres = diagramas.map((d) => d.split('\n')[0].toLowerCase()).join(' | ');
  for (const clave of ['ilumina', 'viaja', 'capas', 'antes']) {
    assert.ok(nombres.includes(clave), `falta el diagrama "${clave}": ${nombres}`);
  }
  for (const d of diagramas) {
    assert.match(d, /Build|registerMax/, `${d.split('\n')[0]}: no usa Build`);
    assert.match(d, /```tsx/);
  }
});

test('la guia fija las reglas obligatorias de movimiento', () => {
  const g = guia();
  assert.match(g, /prefers-reduced-motion/);
  assert.match(g, /data-fondo/);
  assert.ok(g.includes(String(FONDO_ALFA_MAX)), `la guia debe fijar el alfa maximo ${FONDO_ALFA_MAX}`);
  assert.match(g, /hilo principal|requestAnimationFrame/);
  assert.match(g, /capturas\.mjs/);
});

test('ningun fondo de la guia pinta manchas por encima del alfa maximo', () => {
  for (const f of secciones(guia(), 'Fondo')) {
    const nombre = f.split('\n')[0];
    for (const [, alfa] of f.matchAll(/data-alfa-max="([\d.]+)"/g)) {
      assert.ok(Number(alfa) <= FONDO_ALFA_MAX, `${nombre}: alfa ${alfa} > ${FONDO_ALFA_MAX}`);
    }
    assert.match(f, /data-alfa-max="/, `${nombre}: declara su alfa maximo`);
  }
});
