#!/usr/bin/env node
// Dibuja la mascota de la web (la IA naranja de site/assets/ia/) en pixel art para la terminal
// y escribe scripts/lib/mascot-frames.js, que es lo que viaja en el paquete.
//
//   node docs/design/fuentes/mascota-terminal.mjs
//
// El sprite está dibujado a mano sobre los webp (ia_saludo, ia_contenta), no reducido de ellos:
// a 30 píxeles de ancho la textura y las sombras del render se vuelven ruido y los ojos se
// pierden. Aquí cada rasgo que la hace reconocible tiene su píxel: el cubo naranja con el canto
// claro, los ojos cuadrados, los coloretes, las correas en X, la etiqueta 429, las patas y el
// brazo de cubitos.
//
// Un carácter = un píxel, espacio = transparente. La terminal pinta dos píxeles por celda (▀ ▄),
// así que cada fotograma ocupa 30 columnas × 12 filas.
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../scripts/lib/mascot-frames.js');

// Colores sacados de los webp de la mascota.
const PALETTE = {
  T: 'f4a37a', // canto superior, la luz
  h: 'ee7a45', // naranja claro
  o: 'e0602c', // naranja del cuerpo
  s: 'b9471d', // sombra (lado derecho y base)
  d: '8c3214', // sombra honda (patas, bajo los brazos)
  k: '1c0f0b', // ojos y boca
  p: 'f08f8c', // coloretes
  b: '4f2814', // correas de cuero
  w: 'efe3d3', // etiqueta
  n: '3a2a22', // letras de la etiqueta
};

const W = 30;
const H = 24;
const BX = 6; // el cuerpo ocupa x 6..23
const BW = 18;
const BY = 4; // y 4..19
const BH = 16;

const grid = () => Array.from({ length: H }, () => Array(W).fill(' '));
const put = (g, x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
const rows = (g) => g.map((r) => r.join('').replace(/\s+$/, ''));

function body(g, { eyes = 'open', dy = 0 } = {}) {
  for (let y = 0; y < BH; y++) {
    for (let x = 0; x < BW; x++) {
      const corner = (y === 0 || y === BH - 1) && (x === 0 || x === BW - 1);
      if (corner) continue;
      let c = 'o';
      if (y === 0) c = 'T';
      else if (y === 1) c = 'h';
      if (x === BW - 1 || y >= BH - 2) c = 's';
      if (x === 0 && y > 1) c = 'h';
      put(g, BX + x, BY + y + dy, c);
    }
  }
  const at = (x, y, c) => put(g, BX + x, BY + y + dy, c);
  // ojos: cuadrados de 2×3, o una raya cuando está contenta / parpadea
  for (const ex of [3, 13]) {
    if (eyes === 'open') for (let y = 4; y <= 6; y++) { at(ex, y, 'k'); at(ex + 1, y, 'k'); }
    else for (let x = -1; x <= 2; x++) at(ex + x, 6, 'k');
  }
  // boca: rayita, o boca abierta si está contenta
  if (eyes === 'happy') { at(8, 8, 'k'); at(9, 8, 'k'); at(8, 9, 'k'); at(9, 9, 'k'); }
  else { at(8, 8, 'k'); at(9, 8, 'k'); }
  // coloretes bajo los ojos
  for (const cx of [2, 14]) { at(cx, 8, 'p'); at(cx + 1, 8, 'p'); }
  // correas en X: de los costados hacia abajo, cruzándose bajo el centro
  for (let y = 9; y <= 13; y++) {
    const step = (y - 9) * 2;
    at(step, y, 'b'); at(step + 1, y, 'b');
    at(BW - 1 - step, y, 'b'); at(BW - 2 - step, y, 'b');
  }
  // etiqueta «429» abajo a la izquierda, como en la web
  const tag = ['wwwww', 'wnwnw', 'wwwww'];
  tag.forEach((r, y) => [...r].forEach((c, x) => at(1 + x, 11 + y, c)));
  // patas
  for (const lx of [4, 11]) {
    for (let y = BH; y < BH + 4; y++) { at(lx, y, 'o'); at(lx + 1, y, 'o'); at(lx + 2, y, 's'); }
    at(lx, BH, 'd'); at(lx + 1, BH, 'd'); at(lx + 2, BH, 'd');
  }
}

// Un cubito del brazo: 2×2 con su luz y su sombra.
function cube(g, x, y) {
  put(g, x, y, 'h'); put(g, x + 1, y, 'o');
  put(g, x, y + 1, 'o'); put(g, x + 1, y + 1, 's');
}

// Brazo izquierdo (el de la pantalla) colgando junto al cuerpo.
function armDown(g, dy = 0) {
  for (const y of [9, 11, 13]) cube(g, BX - 2, y + dy);
}

// Brazo derecho levantado; `lean` inclina la cadena de cubitos (-1 izquierda, 0, 1 derecha).
const WAVE_ARMS = {
  '-1': [[BX + BW, 8], [BX + BW, 6], [BX + BW, 4], [BX + BW - 1, 2], [BX + BW - 2, 0]],
  0: [[BX + BW, 8], [BX + BW + 1, 6], [BX + BW + 1, 4], [BX + BW + 1, 2], [BX + BW + 1, 0]],
  1: [[BX + BW, 8], [BX + BW + 1, 6], [BX + BW + 2, 4], [BX + BW + 3, 2], [BX + BW + 4, 0]],
};
function armUp(g, lean, mirror = false) {
  for (const [x, y] of WAVE_ARMS[lean]) cube(g, mirror ? 2 * BX + BW - 2 - x : x, y);
}

function saludo(lean, eyes = 'open') {
  const g = grid();
  body(g, { eyes });
  armDown(g);
  armUp(g, lean);
  return rows(g);
}

function contenta() {
  const g = grid();
  body(g, { eyes: 'happy' });
  armUp(g, 1);
  armUp(g, 1, true);
  return rows(g);
}

// El saludo: el brazo va y viene; parpadea una vez antes de quedarse quieta.
const WAVE = [saludo(0), saludo(1), saludo(1), saludo(0), saludo(-1), saludo(-1), saludo(0), saludo(0, 'blink'), saludo(1)];
const HAPPY = contenta();

const CHARS = Object.keys(PALETTE).join('');
const frame = (r) => `[\n${r.map((l) => `    ${JSON.stringify(l)},`).join('\n')}\n  ]`;
writeFileSync(OUT, [
  '// GENERADO por docs/design/fuentes/mascota-terminal.mjs — no editar a mano.',
  '// La mascota de la web (site/assets/ia/) en pixel art: un carácter = un píxel,',
  '// espacio = transparente. Dos filas de píxeles por fila de terminal (▀ ▄).',
  `export const CHARS = ${JSON.stringify(CHARS)};`,
  `export const PALETTE = ${JSON.stringify(Object.values(PALETTE))};`,
  `export const WAVE = [\n${WAVE.map((f) => `  ${frame(f)},`).join('\n')}\n];`,
  `export const HAPPY = ${frame(HAPPY)};`,
  '',
].join('\n'));
console.log(`${OUT}: ${WAVE.length} fotogramas de saludo + contenta, ${W}×${H} px`);
