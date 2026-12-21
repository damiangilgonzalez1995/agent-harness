// Medidas de color sin dependencias, para que los scripts de la skill (y sus pruebas) no
// dependan de nada del harness: contraste WCAG, OKLCH y mezcla con alfa. Solo hex #rrggbb.

const rgb = (hex) => {
  const m = /^#([0-9a-fA-F]{6})$/.exec(String(hex).trim());
  if (!m) throw new TypeError(`no es un color #rrggbb: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const lineal = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const luminancia = (hex) => {
  const [r, g, b] = rgb(hex).map(lineal);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contraste WCAG 2.x entre dos colores, de 1 a 21. Simétrico. */
export function contraste(a, b) {
  const [alto, bajo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (alto + 0.05) / (bajo + 0.05);
}

/** Color en OKLCH: L de 0 a 1, C croma, H tono en grados (sin significado si C es casi 0). */
export function hexToOklch(hex) {
  const [r, g, b] = rgb(hex).map(lineal);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const H = (Math.atan2(bb, a) * 180) / Math.PI;
  return { L, C: Math.hypot(a, bb), H: H < 0 ? H + 360 : H };
}

/** `fg` pintado con opacidad `alfa` sobre `bg`: el color que ve el ojo, en hex. */
export function mezcla(fg, bg, alfa) {
  const f = rgb(fg);
  const b = rgb(bg);
  return `#${f.map((v, i) => Math.round(v * alfa + b[i] * (1 - alfa)).toString(16).padStart(2, '0')).join('')}`;
}
