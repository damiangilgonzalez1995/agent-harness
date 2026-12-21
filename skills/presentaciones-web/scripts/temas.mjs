// Temas de crear-deck.mjs. Puro y sin red: lo importan el script y sus pruebas.
//
// Dos temas propios (noche y dia) y uno heredado (clasico) que solo sale si el usuario lo pide
// con palabras. Ninguno de los propios puede acercarse al cliche de la IA: fondo crema, acento
// verde o terracota y titular serif. `esCliche` lo mide y `tests/presentaciones-web-tema.test.js`
// lo vigila; el tema por defecto nunca es `clasico`.
import { hexToOklch } from './color.mjs';

const MOTION = {
  dur: '0.4s',
  ease: 'cubic-bezier(0.32, 0.72, 0, 1)',
  'ease-spring': 'cubic-bezier(0.16, 1, 0.3, 1)',
  gutter: 'clamp(28px, 6vw, 120px)',
  'gutter-y': 'clamp(40px, 8vh, 96px)',
};

// Todas las variables que el motor Bolt Slides lee de tokens.css. Un tema que olvide una deja
// el deck con un valor del motor que no es el suyo.
export const VARIABLES_DEL_MOTOR = [
  'bg', 'bg-grad-1', 'bg-grad-2', 'surface', 'surface-2', 'fg', 'fg-muted', 'fg-faint', 'hair', 'hair-2',
  'primary', 'accent', 'accent-ink', 'shadow', 'glow', 'grain', 'vignette',
  'radius', 'radius-sm', 'radius-lg', 'font-head', 'font-body', 'font-mono',
  'dur', 'ease', 'ease-spring', 'gutter', 'gutter-y',
];

// Opacidad máxima (sumada) de las manchas de color del fondo animado (references/fondos-y-diagramas.md).
// Las pruebas miden el texto contra el peor instante: la mancha a este alfa sobre --bg, con las del motor encima.
export const FONDO_ALFA_MAX = 0.15;

const MONO = "'JetBrains Mono', ui-monospace, monospace";
const CUERPO = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

export const TEMAS = {
  noche: {
    nombre: 'noche',
    descripcion: 'oscuro, azul cobalto sobre casi negro, titulares en Space Grotesk',
    esquema: 'dark',
    tokens: {
      bg: '#0A0C12',
      'bg-grad-1': 'rgba(110, 139, 255, 0.16)',
      'bg-grad-2': 'rgba(95, 208, 255, 0.08)',
      surface: 'rgba(255, 255, 255, 0.045)',
      'surface-2': '#12151E',
      fg: '#EEF1F7',
      'fg-muted': '#A9B1C2',
      'fg-faint': '#98A1B5',
      hair: 'rgba(255, 255, 255, 0.14)',
      'hair-2': 'rgba(255, 255, 255, 0.07)',
      primary: '#6E8BFF',
      accent: 'linear-gradient(110deg, #8EA2FF 0%, #5FD0FF 100%)',
      'accent-ink': '#070A1A',
      shadow: '0 30px 80px -40px rgba(0, 0, 0, 0.9)',
      glow: '0 0 60px -10px rgba(110, 139, 255, 0.45)',
      grain: '0.04',
      vignette: 'rgba(0, 0, 0, 0.5)',
      radius: '14px',
      'radius-sm': '8px',
      'radius-lg': '20px',
    },
    fuentes: {
      titular: "'Space Grotesk', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      cuerpo: CUERPO,
      mono: MONO,
      importUrl: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
    },
  },
  dia: {
    nombre: 'dia',
    descripcion: 'claro, blanco azulado con acento magenta, titulares en Bricolage Grotesque',
    esquema: 'light',
    tokens: {
      bg: '#F4F6FA',
      'bg-grad-1': 'rgba(200, 30, 120, 0.07)',
      'bg-grad-2': 'rgba(60, 90, 200, 0.08)',
      surface: 'rgba(14, 19, 34, 0.04)',
      'surface-2': '#E9EDF5',
      fg: '#0E1322',
      'fg-muted': '#3B4357',
      'fg-faint': '#4D566A',
      hair: 'rgba(14, 19, 34, 0.14)',
      'hair-2': 'rgba(14, 19, 34, 0.07)',
      primary: '#C81E78',
      accent: 'linear-gradient(115deg, #A30F56 0%, #C81E78 100%)',
      'accent-ink': '#FFFFFF',
      shadow: '0 30px 70px -45px rgba(14, 19, 34, 0.35)',
      glow: '0 20px 60px -40px rgba(200, 30, 120, 0.3)',
      grain: '0.02',
      vignette: 'rgba(14, 19, 34, 0.04)',
      radius: '12px',
      'radius-sm': '6px',
      'radius-lg': '18px',
    },
    fuentes: {
      titular: "'Bricolage Grotesque', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      cuerpo: CUERPO,
      mono: MONO,
      importUrl: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
    },
  },
  // El estilo que traía la skill de origen. Existe para quien lo pida con palabras; es justo la
  // receta que las pruebas prohíben como defecto: crema, verde y serif.
  clasico: {
    nombre: 'clasico',
    descripcion: 'crema, verde y serif; solo si el usuario lo pide con palabras',
    esquema: 'light',
    tokens: {
      bg: '#F9F7F3',
      'bg-grad-1': 'rgba(80, 114, 85, 0.10)',
      'bg-grad-2': 'rgba(186, 171, 148, 0.16)',
      surface: 'rgba(5, 6, 9, 0.035)',
      'surface-2': '#F1ECE3',
      fg: '#050609',
      'fg-muted': '#2B2C2F',
      'fg-faint': '#8E7E66',
      hair: 'rgba(5, 6, 9, 0.12)',
      'hair-2': 'rgba(5, 6, 9, 0.07)',
      primary: '#507255',
      accent: 'linear-gradient(115deg, #3A5440 0%, #507255 100%)',
      'accent-ink': '#F9F7F3',
      shadow: '0 30px 70px -45px rgba(5, 6, 9, 0.35)',
      glow: '0 20px 60px -40px rgba(80, 114, 85, 0.35)',
      grain: '0.02',
      vignette: 'rgba(0, 0, 0, 0.04)',
      radius: '10px',
      'radius-sm': '6px',
      'radius-lg': '14px',
    },
    fuentes: {
      titular: "'Cormorant Garamond', Georgia, serif",
      cuerpo: CUERPO,
      mono: MONO,
      importUrl: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
    },
  },
};

// Sin --tema el script usa este, y avisa. El agente tenía que haber preguntado antes (SKILL.md).
export const TEMA_POR_DEFECTO = 'noche';

const SERIFS = /garamond|playfair|fraunces|lora|merriweather|newsreader|baskerville|georgia|times|cormorant|crimson|didot|bodoni|tiempos|canela|sectra|literata|libre caslon|dm serif|instrument serif|source serif|spectral/i;

const hexes = (txt) => String(txt).match(/#[0-9a-fA-F]{6}\b/g) || [];

/**
 * Las tres señales del cliche de la IA, medidas. `cliche` es la receta: dos o más a la vez.
 * Los temas propios tienen que dar las tres en falso, una por una.
 */
export function esCliche(tema) {
  const bg = hexToOklch(tema.tokens.bg);
  // Crema, marfil y piedra: claro (L alto), un resto de croma y tono entre naranja y amarillo.
  const fondoCalidoClaro = bg.L >= 0.9 && bg.C >= 0.004 && bg.H >= 40 && bg.H <= 110;

  // Verde (salvia, oliva, botella), terracota, óxido y dorado: tonos 25-175 con croma de verdad.
  const acentos = [tema.tokens.primary, ...hexes(tema.tokens.accent)];
  const acentoTierra = acentos.some((hex) => {
    const c = hexToOklch(hex);
    return c.C >= 0.04 && c.H >= 25 && c.H <= 175;
  });

  const familias = String(tema.fuentes.titular).split(',').map((f) => f.trim().replace(/^['"]|['"]$/g, ''));
  // Serif por nombre (la primera de la lista) o porque la familia genérica de reserva es `serif`.
  const titularSerif = SERIFS.test(familias[0]) || familias.at(-1).toLowerCase() === 'serif';

  const senales = [fondoCalidoClaro, acentoTierra, titularSerif].filter(Boolean).length;
  return { fondoCalidoClaro, acentoTierra, titularSerif, cliche: senales >= 2 };
}

const ALIAS = { '--oscuro': 'noche', '--claro': 'dia' };

/**
 * Elige el tema a partir de los argumentos. Sin `--tema` devuelve el de por defecto con
 * `porDefecto: true`; `clasico` solo sale si se pide por su nombre.
 */
export function resolverTema(args) {
  let id = null;
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--tema') {
      id = args[i + 1];
      if (!id || id.startsWith('--')) throw new Error('--tema necesita un nombre: ' + Object.keys(TEMAS).join(', '));
    } else if (a.startsWith('--tema=')) {
      id = a.slice('--tema='.length);
    } else if (ALIAS[a] && id === null) {
      id = ALIAS[a];
    }
  }
  if (id === null) return { id: TEMA_POR_DEFECTO, tema: TEMAS[TEMA_POR_DEFECTO], porDefecto: true };
  if (!Object.hasOwn(TEMAS, id)) throw new Error(`tema desconocido "${id}": usa ${Object.keys(TEMAS).join(', ')}`);
  return { id, tema: TEMAS[id], porDefecto: false };
}

/** La carpeta del deck: el primer argumento que no es una opción ni el valor de `--tema` o `--design-md`. */
export function carpetaDe(args) {
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--tema' || args[i] === '--design-md') { i += 1; continue; }
    if (!args[i].startsWith('--')) return args[i];
  }
  return undefined;
}

/** El bloque `:root` de `src/styles/tokens.css` para un tema. */
export function tokensCss(tema) {
  const t = tema.tokens;
  const filas = [
    ...Object.entries(t),
    ['font-head', tema.fuentes.titular],
    ['font-body', tema.fuentes.cuerpo],
    ['font-mono', tema.fuentes.mono],
    ...Object.entries(MOTION),
  ];
  return `:root {\n${filas.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}`;
}

/** Texto de `--temas`: qué hay y cuál es el de por defecto. */
export function listarTemas() {
  const filas = Object.values(TEMAS).map((t) => `  ${t.nombre.padEnd(8)} ${t.descripcion}${t.nombre === TEMA_POR_DEFECTO ? ' (por defecto)' : ''}`);
  return `Temas de crear-deck.mjs (--tema <nombre>):\n${filas.join('\n')}\n\nO el de un DESIGN.md (--design-md <ruta|slug>): el DESIGN.md del proyecto, o uno de la colección ya bajado con design-md get <slug>.\nNo se combina con --tema. Colores, radios y fuentes salen del fichero; las fuentes de pago se sustituyen por las de Google Fonts.\n`;
}
