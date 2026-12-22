// La mascota del proyecto (la IA naranja de la web) pintada en la terminal.
//
// Los fotogramas son pixel art dibujado sobre site/assets/ia/ y generado por
// docs/design/fuentes/mascota-terminal.mjs; aquí solo se pintan. Cada celda de la terminal
// lleva dos píxeles con medios bloques: ▀ con el de arriba de primer plano y el de abajo de
// fondo. Color de 24 bits si la terminal lo anuncia, 256 colores si no.
//
// Cero dependencias y cero esperas por sí mismo: quien anima decide el ritmo (ui.js).
import { PALETTE, CHARS, WAVE, HAPPY } from './mascot-frames.js';

export { WAVE, HAPPY };

const RGB = PALETTE.map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
const INDEX = new Map([...CHARS].map((c, i) => [c, i]));

// Paleta xterm de 256: cubo 6×6×6 (16–231) y rampa de grises (232–255); el más cercano de los dos.
const CUBE = [0, 95, 135, 175, 215, 255];
const nearCube = (v) => CUBE.reduce((best, c, i) => (Math.abs(c - v) < Math.abs(CUBE[best] - v) ? i : best), 0);
export function to256([r, g, b]) {
  const [ri, gi, bi] = [nearCube(r), nearCube(g), nearCube(b)];
  const cube = [CUBE[ri], CUBE[gi], CUBE[bi]];
  const grayStep = Math.max(0, Math.min(23, Math.round(((r + g + b) / 3 - 8) / 10)));
  const gv = 8 + grayStep * 10;
  const d = (a) => (a[0] - r) ** 2 + (a[1] - g) ** 2 + (a[2] - b) ** 2;
  return d(cube) <= d([gv, gv, gv]) ? 16 + 36 * ri + 6 * gi + bi : 232 + grayStep;
}

const SGR = {
  24: { fg: ([r, g, b]) => `38;2;${r};${g};${b}`, bg: ([r, g, b]) => `48;2;${r};${g};${b}` },
  8: { fg: (c) => `38;5;${to256(c)}`, bg: (c) => `48;5;${to256(c)}` },
};

const px = (rows, x, y) => {
  const ch = (rows[y] || '')[x];
  return ch && ch !== ' ' ? RGB[INDEX.get(ch)] : null;
};

// Un fotograma → líneas de terminal de `width` celdas visibles (relleno con espacios).
// `depth`: 24 (truecolor) u 8 (256 colores), como devuelve stdout.getColorDepth().
export function paint(rows, depth = 24, width = frameWidth(rows)) {
  const sgr = SGR[depth >= 24 ? 24 : 8];
  const lines = [];
  for (let y = 0; y < rows.length; y += 2) {
    let out = '';
    let open = false;
    for (let x = 0; x < width; x++) {
      const top = px(rows, x, y);
      const bot = px(rows, x, y + 1);
      if (!top && !bot) {
        if (open) { out += '\x1b[0m'; open = false; }
        out += ' ';
        continue;
      }
      if (top && bot) out += `\x1b[${sgr.fg(top)};${sgr.bg(bot)}m▀`;
      else if (top) out += `\x1b[49;${sgr.fg(top)}m▀`;
      else out += `\x1b[49;${sgr.fg(bot)}m▄`;
      open = true;
    }
    lines.push(open ? `${out}\x1b[0m` : out);
  }
  return lines;
}

export function frameWidth(rows) {
  return Math.max(...rows.map((r) => r.length));
}

// Celdas de alto de un fotograma (dos píxeles por celda).
export function frameHeight(rows) {
  return Math.ceil(rows.length / 2);
}
