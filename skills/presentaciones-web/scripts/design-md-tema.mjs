// Un tema de deck a partir de un DESIGN.md: el del proyecto o uno de la coleccion de marcas reales
// (`design-md.mjs get <slug>` lo deja en .agent-harness/design-md/<slug>.md). Puro salvo `resolverDesignMd`,
// que lee ficheros. Sin dependencias y sin red.
//
// Reglas que no se saltan:
//  - Sin bloque `colors:` (o sin alguno de los tres roles) no se genera NADA: ni un tema a medias.
//  - El texto se mide: 4.5:1 el cuerpo y 3:1 el acento, sobre el fondo y sobre el peor instante del
//    fondo animado. Lo que no llega no se rebaja ni se corrige: se dice y se para.
//  - Las fuentes de pago se sustituyen con la tabla de skills/design/references/design-md-collection.md
//    (§4); una prueba cruza las dos. La cara propia de una marca no se aproxima: cae en una neutra y avisa.
//  - El nombre de la marca de origen (el `name:` del fichero, el slug, la prosa) no sale de aqui: el
//    tema solo lleva valores.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { contraste, mezcla } from './color.mjs';
import { contrasteSobreFondo } from './fondo.mjs';
import { FONDO_ALFA_MAX, esCliche } from './temas.mjs';

// ── leer el DESIGN.md ────────────────────────────────────────────────────────

const CABECERA = /^(?:\s*<!--[\s\S]*?-->\s*)+(?=---\n)/;

function normaliza(texto) {
  return String(texto).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(CABECERA, '');
}

// Un escalar YAML: entre comillas (dobles o simples) o suelto, sin el comentario del final.
function escalar(crudo) {
  const q = /^(?:"((?:[^"\\]|\\.)*)"|'([^']*)')\s*(?:#.*)?$/.exec(crudo);
  if (q) return q[1] ?? q[2];
  return crudo.replace(/\s+#.*$/, '').trim();
}

/**
 * Lee el frontmatter: `colors:`, `typography:` (anidada) y `rounded:`. Un subconjunto de YAML con
 * sangrado: lo que traen estos ficheros. Sin frontmatter o sin bloque, el objeto sale vacio.
 */
export function parseDesignMd(texto) {
  const src = normaliza(texto);
  const vacio = { colors: {}, typography: {}, rounded: {} };
  if (!src.startsWith('---\n')) return vacio;
  const cierre = src.indexOf('\n---', 4);
  const lineas = src.slice(4, cierre === -1 ? src.length : cierre).split('\n');

  const raiz = {};
  const pila = [{ sangria: -1, obj: raiz }];
  for (const linea of lineas) {
    if (linea.trim() === '' || /^\s*#/.test(linea)) continue;
    const m = /^(\s*)([A-Za-z0-9_.-]+)\s*:\s*(.*)$/.exec(linea);
    if (!m) continue;
    const sangria = m[1].length;
    while (pila.length > 1 && sangria <= pila.at(-1).sangria) pila.pop();
    const padre = pila.at(-1).obj;
    const crudo = m[3].trim();
    if (crudo === '' || crudo.startsWith('#')) {
      const hijo = {};
      padre[m[2]] = hijo;
      pila.push({ sangria, obj: hijo });
    } else {
      padre[m[2]] = escalar(crudo);
    }
  }
  const soloTexto = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => typeof v === 'string'));
  return {
    colors: soloTexto(raiz.colors),
    typography: Object.fromEntries(Object.entries(raiz.typography || {}).filter(([, v]) => v && typeof v === 'object')),
    rounded: soloTexto(raiz.rounded),
  };
}

// ── los roles de color (la misma regla que mapRoles de skills/design/scripts/design-md.mjs) ──

function hexDe(v) {
  if (typeof v !== 'string') return null;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(v.trim());
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (h.length === 8) {
    if (h.slice(6) !== 'ff') return null; // con transparencia no hay contraste propio
    h = h.slice(0, 6);
  }
  return `#${h}`;
}

const APAGADO = /mute|subtle|faint|soft|disabled|placeholder|secondary|deep|tint/;
const LIENZO = ['canvas', 'background', 'bg', 'page'];

/** Claves de `colors:` para cada rol: fondo (todos los candidatos), tinta y acento. */
export function rolesDe(colors) {
  const claves = Object.keys(colors || {});
  const usable = (k) => hexDe(colors[k]) !== null;
  const canvas = [...LIENZO.filter((k) => claves.includes(k)), ...claves.filter((k) => !LIENZO.includes(k) && k.includes('canvas'))];
  const superficies = claves.filter((k) => k.startsWith('surface'));
  const candidatos = (canvas.length ? canvas : superficies).filter(usable);
  const tinta = ['ink', 'text', 'foreground', 'fg'].find((k) => claves.includes(k))
    ?? claves.find((k) => k.startsWith('ink') && !APAGADO.test(k))
    ?? claves.find((k) => k.startsWith('text') && !APAGADO.test(k));
  const acento = ['primary', 'accent', 'brand'].find((k) => claves.includes(k));
  const faltan = [];
  if (!candidatos.length) faltan.push('ground');
  if (!(tinta && usable(tinta))) faltan.push('ink');
  if (!(acento && usable(acento))) faltan.push('accent');
  return { ground: candidatos[0], ink: tinta && usable(tinta) ? tinta : undefined, accent: acento && usable(acento) ? acento : undefined, candidatos, faltan };
}

// ── las fuentes ──────────────────────────────────────────────────────────────

// Pesos de 400 a 700 que existen de verdad (metadata publica de Google Fonts, 2026-12-21): pedir uno que
// una familia no tiene hace que Google devuelva un 400 y el deck se quede sin fuentes. Una prueba comprueba
// que cada familia existe en la lista fija del repo. tipo: s sans, f serif, m mono.
export const FUENTES_GOOGLE = {
  'Inter Tight': { pesos: '400;500;600;700', tipo: 's' },
  'Geist Mono': { pesos: '400;500;600;700', tipo: 'm' },
  'Geist': { pesos: '400;500;600;700', tipo: 's' },
  'Source Serif 4': { pesos: '400;500;600;700', tipo: 'f' },
  'Newsreader': { pesos: '400;500;600;700', tipo: 'f' },
  'Space Grotesk': { pesos: '400;500;600;700', tipo: 's' },
  'Inter': { pesos: '400;500;600;700', tipo: 's' },
  'Nunito': { pesos: '400;500;600;700', tipo: 's' },
  'JetBrains Mono': { pesos: '400;500;600;700', tipo: 'm' },
  'Hanken Grotesk': { pesos: '400;500;600;700', tipo: 's' },
  'DM Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Instrument Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Public Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Montserrat': { pesos: '400;500;600;700', tipo: 's' },
  'Figtree': { pesos: '400;500;600;700', tipo: 's' },
  'Nunito Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Jost': { pesos: '400;500;600;700', tipo: 's' },
  'Instrument Serif': { pesos: '400', tipo: 'f' },
  'Plus Jakarta Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Source Sans 3': { pesos: '400;500;600;700', tipo: 's' },
  'Roboto': { pesos: '400;500;600;700', tipo: 's' },
  'Open Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Lato': { pesos: '400;700', tipo: 's' },
  'Poppins': { pesos: '400;500;600;700', tipo: 's' },
  'Manrope': { pesos: '400;500;600;700', tipo: 's' },
  'IBM Plex Sans': { pesos: '400;500;600;700', tipo: 's' },
  'IBM Plex Mono': { pesos: '400;500;600;700', tipo: 'm' },
  'IBM Plex Serif': { pesos: '400;500;600;700', tipo: 'f' },
  'Playfair Display': { pesos: '400;500;600;700', tipo: 'f' },
  'Merriweather': { pesos: '400;500;600;700', tipo: 'f' },
  'Work Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Rubik': { pesos: '400;500;600;700', tipo: 's' },
  'Fira Code': { pesos: '400;500;600;700', tipo: 'm' },
  'Fira Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Space Mono': { pesos: '400;700', tipo: 'm' },
  'DM Mono': { pesos: '400;500', tipo: 'm' },
  'DM Serif Display': { pesos: '400', tipo: 'f' },
  'Outfit': { pesos: '400;500;600;700', tipo: 's' },
  'Sora': { pesos: '400;500;600;700', tipo: 's' },
  'Urbanist': { pesos: '400;500;600;700', tipo: 's' },
  'Lexend': { pesos: '400;500;600;700', tipo: 's' },
  'Bricolage Grotesque': { pesos: '400;500;600;700', tipo: 's' },
  'Barlow': { pesos: '400;500;600;700', tipo: 's' },
  'Cormorant Garamond': { pesos: '400;500;600;700', tipo: 'f' },
  'Libre Baskerville': { pesos: '400;500;600;700', tipo: 'f' },
  'Lora': { pesos: '400;500;600;700', tipo: 'f' },
  'Roboto Mono': { pesos: '400;500;600;700', tipo: 'm' },
  'Roboto Slab': { pesos: '400;500;600;700', tipo: 'f' },
  'Noto Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Noto Serif': { pesos: '400;500;600;700', tipo: 'f' },
  'Archivo': { pesos: '400;500;600;700', tipo: 's' },
  'Syne': { pesos: '400;500;600;700', tipo: 's' },
  'Albert Sans': { pesos: '400;500;600;700', tipo: 's' },
  'Onest': { pesos: '400;500;600;700', tipo: 's' },
  'Schibsted Grotesk': { pesos: '400;500;600;700', tipo: 's' },
  'Familjen Grotesk': { pesos: '400;500;600;700', tipo: 's' },
  'Red Hat Display': { pesos: '400;500;600;700', tipo: 's' },
  'Red Hat Text': { pesos: '400;500;600;700', tipo: 's' },
  'Epilogue': { pesos: '400;500;600;700', tipo: 's' },
  'Be Vietnam Pro': { pesos: '400;500;600;700', tipo: 's' },
  'Mulish': { pesos: '400;500;600;700', tipo: 's' },
  'Karla': { pesos: '400;500;600;700', tipo: 's' },
  'Overpass': { pesos: '400;500;600;700', tipo: 's' },
  'Raleway': { pesos: '400;500;600;700', tipo: 's' },
  'Oswald': { pesos: '400;500;600;700', tipo: 's' },
  'Anton': { pesos: '400', tipo: 's' },
  'Fraunces': { pesos: '400;500;600;700', tipo: 'f' },
  'Crimson Pro': { pesos: '400;500;600;700', tipo: 'f' },
  'EB Garamond': { pesos: '400;500;600;700', tipo: 'f' },
  'Spectral': { pesos: '400;500;600;700', tipo: 'f' },
  'Unbounded': { pesos: '400;500;600;700', tipo: 's' },
  'Chivo': { pesos: '400;500;600;700', tipo: 's' },
  'Inconsolata': { pesos: '400;500;600;700', tipo: 'm' },
  'Source Code Pro': { pesos: '400;500;600;700', tipo: 'm' },
  'Ubuntu Mono': { pesos: '400;700', tipo: 'm' },
};

// Fuentes de pago -> Google Fonts: la tabla de skills/design/references/design-md-collection.md §4,
// con el nombre normalizado (minusculas, sin tildes ni "-var"). Una prueba la cruza con la guia.
export const SUSTITUTAS = [
  ['sohne mono', 'Geist Mono', 'técnica, de color uniforme'],
  ['sohne', 'Inter Tight', 'mismo esqueleto neogrotesco y espaciado ajustado en los titulares'],
  ['tiempos', 'Source Serif 4', 'serif de transición robusta con tamaños ópticos'],
  ['copernicus', 'Newsreader', 'serif de texto cálida de la misma familia'],
  ['styrene', 'Space Grotesk', 'híbrido geométrico-grotesco con las mismas rarezas'],
  ['sf pro rounded', 'Nunito', 'terminaciones redondeadas'],
  ['sf pro', 'Inter', 'métricas más cercanas y tono neutro'],
  ['sf mono', 'JetBrains Mono', 'código que se lee a tamaños pequeños'],
  ['gt america', 'Hanken Grotesk', 'grotesca neutra con una postura algo ancha'],
  ['circular', 'DM Sans', 'geométrica de aperturas abiertas'],
  ['graphik', 'Instrument Sans', 'grotesca neutra algo condensada'],
  ['calibre', 'Public Sans', 'humanista de ancho parecido'],
  ['gotham', 'Montserrat', 'mayúsculas geométricas anchas'],
  ['proxima nova', 'Figtree', 'geométrica amable para texto'],
  ['avenir', 'Nunito Sans', 'geométrica humanista'],
  ['helvetica now', 'Inter', 'grotesca neutra'],
  ['neue haas', 'Inter', 'grotesca neutra'],
  ['futura', 'Jost', 'misma construcción geométrica'],
  ['editorial new', 'Instrument Serif', 'serif de display de alto contraste'],
  ['pp mori', 'DM Sans', 'geométrica tranquila'],
  ['gt walsheim', 'Plus Jakarta Sans', 'geométrica de formas redondas'],
  ['berkeley mono', 'JetBrains Mono', 'mono de desarrollo con x alta'],
  ['source sans pro', 'Source Sans 3', 'la misma familia con otro nombre'],
];

// Fuentes que ya trae el sistema: no necesitan sustituta ni importacion.
const SISTEMA_CRUDO = [
  'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded', '-apple-system', 'blinkmacsystemfont',
  'sans-serif', 'serif', 'monospace', 'cursive', 'fantasy', 'helvetica', 'helvetica neue', 'arial', 'segoe ui',
  'georgia', 'times', 'times new roman', 'courier', 'courier new', 'menlo', 'monaco', 'consolas', 'verdana', 'tahoma',
];

const POR_MINUSCULAS = new Map(Object.keys(FUENTES_GOOGLE).map((f) => [f.toLowerCase(), f]));
const DEFECTO = { titular: 'Inter Tight', cuerpo: 'Inter', mono: 'JetBrains Mono' };
const RESERVA = {
  s: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  f: 'Georgia, serif',
  m: 'ui-monospace, monospace',
};

function limpiaNombre(nombre) {
  return String(nombre)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/^['"]|['"]$/g, '').replace(/[-_]+/g, ' ')
    .replace(/\s+(var|variable|vf)$/, '').replace(/\s+/g, ' ').trim();
}

const SISTEMA = new Set(SISTEMA_CRUDO.map(limpiaNombre));

/**
 * Qué fuente de Google usar para el nombre de una familia. `origen`: tabla (de pago, sustituida),
 * google (ya es de Google), sistema (no se importa) o desconocida (de una marca: no se aproxima).
 */
export function sustituirFuente(nombre) {
  const n = limpiaNombre(nombre);
  let mejor = null;
  for (const [clave, familia, motivo] of SUSTITUTAS) {
    if ((n === clave || n.startsWith(`${clave} `)) && (!mejor || clave.length > mejor.clave.length)) mejor = { clave, familia, motivo };
  }
  if (mejor) return { familia: mejor.familia, origen: 'tabla', clave: mejor.clave, motivo: mejor.motivo };
  if (POR_MINUSCULAS.has(n)) return { familia: POR_MINUSCULAS.get(n), origen: 'google' };
  if (SISTEMA.has(n)) return { familia: null, origen: 'sistema' };
  return { familia: null, origen: 'desconocida' };
}

/** La primera familia de una pila `font-family`, respetando las comillas. */
function primeraFamilia(pila) {
  let comilla = null;
  let actual = '';
  for (const c of String(pila)) {
    if (comilla) { if (c === comilla) comilla = null; else actual += c; continue; }
    if (c === '"' || c === "'") { comilla = c; continue; }
    if (c === ',') break;
    actual += c;
  }
  return actual.trim();
}

function pilaCss(familia, tipo) {
  return `'${familia}', ${RESERVA[tipo]}`;
}

function elegirFuentes(typography, avisos) {
  const claves = Object.keys(typography);
  const de = (re) => {
    const k = claves.find((x) => re.test(x));
    return k ? typography[k].fontFamily : undefined;
  };
  const stacks = {
    titular: de(/^(display|headline|hero|h1|heading|title)/) ?? (claves[0] && typography[claves[0]].fontFamily),
    cuerpo: de(/^(body|paragraph|text|copy)/) ?? (claves[0] && typography[claves[0]].fontFamily),
    mono: de(/mono|code/),
  };
  const fuentes = {};
  const usadas = [];
  for (const rol of ['titular', 'cuerpo', 'mono']) {
    const stack = stacks[rol];
    let familia = DEFECTO[rol];
    if (stack) {
      const original = primeraFamilia(stack);
      const r = sustituirFuente(original);
      if (r.origen === 'tabla') {
        familia = r.familia;
        avisos.push(`«${original}» es una fuente de pago: se usa «${r.familia}» de Google Fonts (${r.motivo}).`);
      } else if (r.origen === 'google') {
        familia = r.familia;
      } else if (r.origen === 'sistema') {
        fuentes[rol] = stack.replace(/^["']|["']$/g, '');
        continue;
      } else {
        avisos.push(`La fuente «${original}» no está en la tabla de sustitutas ni entre las de Google conocidas: se usa «${familia}». Si no encaja, elige otra de Google Fonts con métricas parecidas (design-md-collection.md §4) y di cuál.`);
      }
    }
    fuentes[rol] = pilaCss(familia, FUENTES_GOOGLE[familia].tipo);
    if (!usadas.includes(familia)) usadas.push(familia);
  }
  const partes = usadas.map((f) => `family=${f.replace(/ /g, '+')}:wght@${FUENTES_GOOGLE[f].pesos}`);
  fuentes.importUrl = partes.length ? `https://fonts.googleapis.com/css2?${partes.join('&')}&display=swap` : '';
  return fuentes;
}

// ── el tema ──────────────────────────────────────────────────────────────────

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const px = (v, defecto) => {
  const m = /^(\d+(?:\.\d+)?)px$/.exec(String(v ?? '').trim());
  return m ? `${Math.min(28, Math.max(2, Number(m[1])))}px` : defecto;
};

const ROL = { ground: 'canvas (el fondo)', ink: 'ink (la tinta del texto)', accent: 'primary (el acento)' };

/**
 * El tema de un deck a partir del texto de un DESIGN.md. Devuelve { tema, avisos } o lanza un Error con
 * el motivo: nunca un tema a medias.
 */
export function temaDesdeDesignMd(texto) {
  const d = parseDesignMd(texto);
  if (!Object.keys(d.colors).length) {
    throw new Error('Este DESIGN.md no trae un bloque `colors:` en su frontmatter: no hay valores de los que sacar un tema y no se genera ningún tema a medias. Usa otro DESIGN.md o elige `noche` o `dia`.');
  }
  const r = rolesDe(d.colors);
  if (r.faltan.length) {
    throw new Error(`Al DESIGN.md le faltan colores (con valor #rrggbb): ${r.faltan.map((k) => ROL[k]).join(', ')}. No se genera un tema a medias.`);
  }
  const fg = hexDe(d.colors[r.ink]);
  const primary = hexDe(d.colors[r.accent]);
  // Con varios lienzos (de dia y de noche), la tinta se mide sobre el que mejor la sostiene.
  const bg = r.candidatos.map((k) => hexDe(d.colors[k])).sort((a, b) => contraste(fg, b) - contraste(fg, a))[0];

  if (contraste(fg, bg) < 4.5) {
    throw new Error(`La tinta ${fg} sobre el fondo ${bg} da ${contraste(fg, bg).toFixed(2)}:1 de contraste; el mínimo del texto es 4.5:1. No se genera el tema: usa otro DESIGN.md.`);
  }
  if (contraste(primary, bg) < 3) {
    throw new Error(`El acento ${primary} sobre el fondo ${bg} da ${contraste(primary, bg).toFixed(2)}:1 de contraste; el mínimo del texto grande es 3:1. No se genera el tema: usa otro DESIGN.md.`);
  }

  const claro = contraste(bg, '#ffffff') < contraste(bg, '#000000');
  const enPrimario = hexDe(d.colors['on-primary']);
  const tinta = enPrimario && contraste(enPrimario, primary) >= 4.5
    ? enPrimario
    : (contraste('#ffffff', primary) >= contraste('#000000', primary) ? '#ffffff' : '#000000');

  const tokens = {
    bg,
    'bg-grad-1': rgba(primary, claro ? 0.07 : 0.16),
    'bg-grad-2': rgba(primary, claro ? 0.04 : 0.08),
    surface: rgba(fg, claro ? 0.04 : 0.045),
    'surface-2': mezcla(fg, bg, 0.07),
    fg,
    'fg-muted': mezcla(fg, bg, 0.72),
    'fg-faint': mezcla(fg, bg, 0.62),
    hair: rgba(fg, 0.14),
    'hair-2': rgba(fg, 0.07),
    primary,
    accent: primary,
    'accent-ink': tinta,
    shadow: claro ? `0 30px 70px -45px ${rgba(fg, 0.35)}` : '0 30px 80px -40px rgba(0, 0, 0, 0.9)',
    glow: `0 20px 60px -40px ${rgba(primary, 0.4)}`,
    grain: claro ? '0.02' : '0.04',
    vignette: claro ? rgba(fg, 0.04) : 'rgba(0, 0, 0, 0.5)',
    radius: px(d.rounded.md ?? d.rounded.base ?? d.rounded.m, '12px'),
    'radius-sm': px(d.rounded.sm ?? d.rounded.xs ?? d.rounded.s, '6px'),
    'radius-lg': px(d.rounded.lg ?? d.rounded.xl ?? d.rounded.l, '18px'),
  };

  // Lo apagado y lo tenue se derivan de la tinta; suben hacia ella hasta leerse sobre el fondo, sobre
  // surface-2 y sobre el peor instante del fondo animado.
  for (const [rol, desde] of [['fg-muted', 0.72], ['fg-faint', 0.62]]) {
    let ok = false;
    for (let a = desde; a < 1 && !ok; a += 0.04) {
      tokens[rol] = mezcla(fg, bg, Math.min(a, 1));
      const m = contrasteSobreFondo(tokens, FONDO_ALFA_MAX).medidas.find((x) => x.rol === rol);
      ok = Boolean(m) && m.ratio >= 4.5 && contraste(tokens[rol], tokens['surface-2']) >= 4.5;
    }
    if (!ok) tokens[rol] = fg;
  }
  const fondo = contrasteSobreFondo(tokens, FONDO_ALFA_MAX);
  const fallos = [...fondo.fallos, ...(contraste(fg, tokens['surface-2']) < 4.5 ? [{ rol: 'fg / surface-2', min: 4.5, ratio: contraste(fg, tokens['surface-2']) }] : [])];
  if (fondo.noMedido.length || fallos.length) {
    const que = fallos.map((f) => `${f.rol} ${f.ratio.toFixed(2)}:1 (mínimo ${f.min})`).join(', ') || fondo.noMedido.join(', ');
    throw new Error(`El texto no se lee sobre el fondo animado en su punto más claro: ${que}. No se genera el tema: usa otro DESIGN.md.`);
  }

  const avisos = [];
  const fuentes = elegirFuentes(d.typography, avisos);
  const tema = {
    nombre: 'design-md',
    descripcion: 'tema calculado a partir de un DESIGN.md',
    esquema: claro ? 'light' : 'dark',
    tokens,
    fuentes,
  };
  if (esCliche(tema).cliche) {
    avisos.push('Este DESIGN.md da la receta del cliché de la IA (fondo crema, acento verde o terracota y titular serif): úsalo solo si la persona lo ha pedido con palabras.');
  }
  return { tema, avisos: [...new Set(avisos)] };
}

// ── de dónde sale el fichero ────────────────────────────────────────────────

const SLUG = /^[a-z0-9][a-z0-9.-]*$/;

/** El valor de `--design-md <ruta|slug>` (o `--design-md=<…>`). `undefined` si no se pidió. */
export function valorDesignMd(args) {
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--design-md') {
      const v = args[i + 1];
      if (!v || v.startsWith('--')) throw new Error('--design-md necesita una ruta a un DESIGN.md o el slug de uno de la colección (design-md get <slug>)');
      return v;
    }
    if (a.startsWith('--design-md=')) {
      const v = a.slice('--design-md='.length);
      if (!v) throw new Error('--design-md necesita una ruta a un DESIGN.md o el slug de uno de la colección (design-md get <slug>)');
      return v;
    }
  }
  return undefined;
}

/**
 * El texto de un DESIGN.md: una ruta que existe, o el slug de uno ya bajado a .agent-harness/design-md/ (en la
 * carpeta actual o en las de arriba). No descarga nada: eso lo hace `design-md get`, con su hash.
 */
export function resolverDesignMd(valor, { cwd = process.cwd() } = {}) {
  if (!valor) throw new Error('--design-md necesita una ruta a un DESIGN.md o el slug de uno de la colección (design-md get <slug>)');
  const ruta = isAbsolute(valor) ? valor : resolve(cwd, valor);
  if (existsSync(ruta) && statSync(ruta).isFile()) return { texto: readFileSync(ruta, 'utf8'), ruta };
  if (!SLUG.test(valor)) throw new Error(`no existe el fichero ${valor}, y tampoco es un slug de la colección`);
  for (let d = resolve(cwd); ; d = dirname(d)) {
    const f = join(d, '.agent-harness', 'design-md', `${valor}.md`);
    if (existsSync(f)) return { texto: readFileSync(f, 'utf8'), ruta: f };
    if (dirname(d) === d) break;
  }
  throw new Error(`no existe ${valor} como fichero ni en .agent-harness/design-md/${valor}.md. Si es de la colección, bájalo primero (verifica su hash) y mídelo: npx @damiangilgonzalez/agent-harness design-md get ${valor}  y  design-md check ${valor}`);
}
