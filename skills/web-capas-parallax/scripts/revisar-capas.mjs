#!/usr/bin/env node
/**
 * revisar-capas.mjs: revisor estático de una web por capas con parallax. Sin red ni dependencias.
 *
 *   node <skill>/scripts/revisar-capas.mjs <carpeta|fichero>...
 *
 * Lee CSS, HTML, JS y TSX/JSX/Vue/Svelte/Astro y comprueba lo que se puede comprobar sin abrir un
 * navegador (el resto, en el SKILL.md, se mira con capturas):
 *
 *   ERROR  animar propiedades de layout (top, left, width, height, margin, padding, inset,
 *          background-position…) en @keyframes o transition, o `transition: all`
 *   ERROR  background-attachment: fixed (iOS lo ignora, en Android va a tirones)
 *   ERROR  movimiento ligado al scroll sin ningún prefers-reduced-motion en lo revisado
 *   ERROR  addEventListener de scroll, wheel o touchmove sin { passive: true }
 *   ERROR  mover con JS propiedades de layout (style.top…) en un fichero que escucha el scroll
 *   ERROR  --prof fuera de 0 a 2: la capa deja ver su borde
 *   AVISO  imagen local de más de 300 KB (WebP o AVIF); <img class="capa"> sin alt ni width/height;
 *          más de cinco will-change; 100vh (en móvil usa 100svh)
 *
 * Salida: 0 sin errores (puede haber avisos) · 1 con errores · 2 no hay nada que revisar.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXTENSIONES = new Set(['.css', '.html', '.htm', '.js', '.mjs', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro']);
const IGNORAR = new Set(['node_modules', '.git', 'dist', 'dist-single', 'build', '.next', '.agent-harness']);
const MAX_KB = 300;
const MAX_BYTES = 2 * 1024 * 1024;

// Lo que obliga al navegador a recalcular el layout o a repintar en cada fotograma.
const LAYOUT = /^(top|right|bottom|left|inset(-[a-z-]+)?|width|height|min-width|max-width|min-height|max-height|margin(-[a-z-]+)?|padding(-[a-z-]+)?|border(-[a-z]+)*-width|background-position(-[xy])?|flex-basis|font-size|line-height|letter-spacing|gap|row-gap|column-gap)$/;
const LAYOUT_JS = /^(top|right|bottom|left|width|height|margin[A-Za-z]*|padding[A-Za-z]*|backgroundPosition[XY]?|inset[A-Za-z]*|fontSize|lineHeight|letterSpacing)$/;

/** Cambia los comentarios por espacios para conservar la posición de cada línea. */
function sinComentarios(texto, ext) {
  const blanco = (m) => m.replace(/[^\n]/g, ' ');
  let t = texto.replace(/\/\*[\s\S]*?\*\//g, blanco);
  if (ext !== '.css') t = t.replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => a + blanco(m.slice(a.length)));
  if (['.html', '.htm', '.vue', '.svelte', '.astro'].includes(ext)) t = t.replace(/<!--[\s\S]*?-->/g, blanco);
  return t;
}

const linea = (texto, i) => texto.slice(0, i).split('\n').length;

/** Desde la `(` o `{` que abre en `i`, el índice del par que la cierra (o -1). */
function cierre(texto, i) {
  const abre = texto[i];
  const par = abre === '(' ? ')' : '}';
  let n = 0;
  for (let k = i; k < texto.length; k += 1) {
    if (texto[k] === abre) n += 1;
    else if (texto[k] === par) { n -= 1; if (n === 0) return k; }
  }
  return -1;
}

function* ficheros(ruta) {
  const abs = resolve(ruta);
  if (!existsSync(abs)) return;
  const st = statSync(abs);
  if (st.isFile()) {
    if (EXTENSIONES.has(extname(abs).toLowerCase())) yield abs;
    return;
  }
  for (const nombre of readdirSync(abs)) {
    if (IGNORAR.has(nombre)) continue;
    yield* ficheros(join(abs, nombre));
  }
}

/** Revisa rutas (ficheros o carpetas). Devuelve { errores, avisos, archivos }. */
export function revisar(rutas) {
  const errores = [];
  const avisos = [];
  const lista = [...new Set(rutas.flatMap((r) => [...ficheros(r)]))].filter((f) => statSync(f).size <= MAX_BYTES);
  const datos = lista.map((file) => {
    const ext = extname(file).toLowerCase();
    return { file, ext, rel: relative(process.cwd(), file) || file, texto: sinComentarios(readFileSync(file, 'utf8'), ext) };
  });

  const error = (d, i, msg) => errores.push(`${d.rel}:${linea(d.texto, i)}: ${msg}`);
  const aviso = (d, i, msg) => avisos.push(`${d.rel}:${linea(d.texto, i)}: ${msg}`);
  let willChange = 0;
  let hayMovimiento = false;

  for (const d of datos) {
    const { texto, ext } = d;
    const esCss = ext === '.css' || /<style[\s>]/i.test(texto) || ['.vue', '.svelte', '.astro'].includes(ext);
    const esJs = ext !== '.css';

    if (esCss) {
      // @keyframes: solo transform y opacity.
      for (const m of texto.matchAll(/@keyframes\s+[\w-]+\s*\{/g)) {
        const abre = m.index + m[0].length - 1;
        const fin = cierre(texto, abre);
        const cuerpo = texto.slice(abre, fin === -1 ? texto.length : fin);
        for (const p of cuerpo.matchAll(/([a-z-]+)\s*:/g)) {
          if (LAYOUT.test(p[1])) error(d, abre + p.index, `@keyframes anima «${p[1]}»: obliga a recalcular el layout en cada fotograma; anima solo transform y opacity`);
        }
      }
      // transition: lo mismo, y `all` las anima todas.
      for (const m of texto.matchAll(/(?:^|[;{\s])(transition(?:-property)?)\s*:\s*([^;}]+)/g)) {
        for (const parte of m[2].split(',')) {
          const prop = parte.trim().split(/\s+/)[0].toLowerCase();
          if (prop === 'all') error(d, m.index, '«transition: all» anima también propiedades de layout; nombra transform y opacity');
          else if (LAYOUT.test(prop)) error(d, m.index, `transition de «${prop}»: obliga a recalcular el layout; usa transform y opacity`);
        }
      }
      for (const m of texto.matchAll(/background-attachment\s*:\s*[^;}]*\bfixed\b/g)) {
        error(d, m.index, 'background-attachment: fixed: iOS lo ignora y en Android va a tirones; usa una capa con transform');
      }
      willChange += [...texto.matchAll(/will-change\s*:/g)].length;
      for (const m of texto.matchAll(/\b100vh\b/g)) aviso(d, m.index, '100vh en móvil queda por debajo de la barra del navegador: usa 100svh');
      if (/animation-timeline|view-timeline|scroll-timeline/.test(texto)) hayMovimiento = true;
    }

    if (esJs) {
      // addEventListener de scroll, wheel y touchmove: passive.
      for (const m of texto.matchAll(/addEventListener\s*\(\s*['"](scroll|wheel|touchmove|touchstart)['"]/g)) {
        hayMovimiento = hayMovimiento || m[1] === 'scroll';
        const abre = texto.indexOf('(', m.index);
        const fin = cierre(texto, abre);
        const llamada = texto.slice(abre, fin === -1 ? texto.length : fin);
        if (!/passive\s*:\s*true/.test(llamada)) error(d, m.index, `addEventListener('${m[1]}') sin { passive: true }: bloquea el scroll hasta que el manejador acaba`);
      }
      if (/ScrollTrigger|scroll-timeline|animation-timeline/.test(texto)) hayMovimiento = true;
      // Mover layout con JS mientras se escucha el scroll.
      if (/addEventListener\s*\(\s*['"]scroll['"]|requestAnimationFrame|ScrollTrigger/.test(texto)) {
        for (const m of texto.matchAll(/\.style\.([A-Za-z]+)\s*=(?!=)/g)) {
          if (LAYOUT_JS.test(m[1])) error(d, m.index, `style.${m[1]} dentro de un bucle de scroll fuerza el layout; mueve con style.transform`);
        }
        for (const m of texto.matchAll(/style\.setProperty\(\s*['"]([a-z-]+)['"]/g)) {
          if (LAYOUT.test(m[1])) error(d, m.index, `setProperty('${m[1]}') dentro de un bucle de scroll fuerza el layout; mueve con transform`);
        }
      }
    }

    // --prof fuera de 0 a 2 (CSS, HTML y JSX).
    for (const m of texto.matchAll(/--prof\s*:\s*(-?\d*\.?\d+)/g)) {
      const v = Number(m[1]);
      if (v < 0 || v > 2) error(d, m.index, `--prof: ${m[1]} está fuera de 0 a 2: la capa deja ver su borde al moverse`);
    }

    // Imágenes: alt, medidas y peso.
    for (const m of texto.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0];
      if (!/class(Name)?\s*=\s*["'{`][^"'`]*\bcapa\b/.test(tag)) continue;
      if (!/\balt\s*=/.test(tag)) aviso(d, m.index, '<img class="capa"> sin alt: una capa decorativa lleva alt=""');
      if (!/\bwidth\s*=/.test(tag) || !/\bheight\s*=/.test(tag)) aviso(d, m.index, '<img class="capa"> sin width y height: la página salta al cargar la imagen');
    }
    const destinos = [
      ...[...texto.matchAll(/\bsrc\s*=\s*["']([^"':]+\.(?:png|jpe?g|gif|bmp|webp|avif))["']/gi)].map((m) => [m[1], m.index]),
      ...[...texto.matchAll(/url\(\s*["']?([^"')\s:]+\.(?:png|jpe?g|gif|bmp|webp|avif))["']?\s*\)/gi)].map((m) => [m[1], m.index]),
    ];
    for (const [ref, i] of destinos) {
      const img = resolve(dirname(d.file), ref.split(/[?#]/)[0]);
      if (!existsSync(img) || !statSync(img).isFile()) continue;
      const kb = Math.round(statSync(img).size / 1024);
      if (kb > MAX_KB) aviso(d, i, `${ref} pesa ${kb} KB: sobre ${MAX_KB} KB conviértela a WebP (o AVIF) y sírvela al tamaño que se ve`);
    }
  }

  if (willChange > 5) avisos.push(`will-change aparece ${willChange} veces: cada uno reserva una capa de GPU; déjalo solo en las capas que se mueven`);
  if (hayMovimiento && !datos.some((d) => /prefers-reduced-motion/.test(d.texto))) {
    errores.push('Hay movimiento ligado al scroll y ningún prefers-reduced-motion en lo revisado: con «reducir movimiento» no debe moverse nada');
  }
  return { errores, avisos, archivos: lista.length };
}

function cli(argv) {
  const r = argv.length ? revisar(argv) : { errores: [], avisos: [], archivos: 0 };
  if (!r.archivos) {
    process.stderr.write('Uso: revisar-capas.mjs <carpeta|fichero>...\nNo hay nada que revisar: pasa una carpeta o ficheros .css, .html, .js, .tsx…\n');
    return 2;
  }
  for (const e of r.errores) process.stdout.write(`ERROR ${e}\n`);
  for (const a of r.avisos) process.stdout.write(`AVISO ${a}\n`);
  process.stdout.write(`${r.archivos} fichero(s) revisados · ${r.errores.length} error(es) · ${r.avisos.length} aviso(s)\n`);
  return r.errores.length ? 1 : 0;
}

if (process.argv[1] && existsSync(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = cli(process.argv.slice(2));
}
