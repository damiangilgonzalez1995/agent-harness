#!/usr/bin/env node
// Inventario del proyecto de reels: detecta qué existe y escribe la sección
// "## Reels" en CLAUDE.md entre marcadores, sin tocar nada fuera de ellos.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, resolve, parse } from 'node:path';
import { pathToFileURL } from 'node:url';

const INICIO = '<!-- reels:inicio -->';
const FIN = '<!-- reels:fin -->';
const VIDEO = /\.(mp4|mov|m4v|webm|mkv)$/i;

function listar(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort();
  } catch {
    return [];
  }
}

export function inventario(root, { home = homedir() } = {}) {
  const rutas = join(home, '.editor-video', 'rutas.json');
  const herramientas = existsSync(rutas);
  const wiki = (n) => existsSync(join(root, 'docs', 'wiki', 'reels', n));
  const marca = wiki('marca.md');
  const receta = wiki('receta.md');
  const referencias = wiki('referencias.md');
  const estilo = existsSync(join(root, 'reels', 'marca', 'estilo.json'));
  const miniaturas = listar(join(root, 'reels', 'marca', 'miniaturas')).filter((n) => /\.(png|jpe?g|webp)$/i.test(n)).length;
  const exportados = listar(join(root, 'reels', 'exportados')).filter((n) => VIDEO.test(n));
  const brutosPendientes = listar(join(root, 'reels', 'brutos'))
    .filter((n) => VIDEO.test(n))
    .filter((n) => {
      const base = parse(n).name.toLowerCase();
      return !exportados.some((e) => {
        const p = parse(e).name.toLowerCase();
        const k = p.lastIndexOf("_v");
        return k > 0 && p.slice(0, k) === base && /^[0-9]+$/.test(p.slice(k + 2)) && e.toLowerCase().endsWith(".mp4");
      });
    });
  const estado = { herramientas, marca, estilo, receta, referencias };
  const falta = ['herramientas', 'marca', 'estilo', 'receta', 'referencias'].filter((k) => !estado[k]);
  return {
    herramientas,
    rutaHerramientas: herramientas ? rutas : null,
    marca, receta, referencias, estilo,
    miniaturas, brutosPendientes, exportados, falta,
  };
}

function bloque(e, eol) {
  const si = (b) => (b ? 'hecho' : 'falta');
  const L = [
    INICIO,
    '## Reels',
    '',
    `- Herramientas: ${e.herramientas ? `hecho (${e.rutaHerramientas})` : 'falta (instalar en ~/.editor-video)'}`,
    `- Marca (docs/wiki/reels/marca.md): ${si(e.marca)}`,
    `- Receta (docs/wiki/reels/receta.md): ${si(e.receta)}`,
    `- Referencias (docs/wiki/reels/referencias.md): ${si(e.referencias)}`,
    `- Estilo (reels/marca/estilo.json): ${si(e.estilo)}`,
    `- Miniaturas (reels/marca/miniaturas/): ${e.miniaturas}`,
    `- Falta: ${e.falta.length ? e.falta.join(', ') : 'nada'}`,
    `- Vídeos pendientes en reels/brutos/: ${e.brutosPendientes.length ? e.brutosPendientes.join(', ') : 'ninguno'}`,
    FIN,
  ];
  return L.join(eol);
}

export function escribirSeccionReels(claudeMdPath, estado) {
  let actual = null;
  if (existsSync(claudeMdPath)) actual = readFileSync(claudeMdPath, 'utf8');
  if (actual === null) {
    mkdirSync(dirname(claudeMdPath), { recursive: true });
    writeFileSync(claudeMdPath, bloque(estado, '\n') + '\n', 'utf8');
    return;
  }
  const eol = actual.includes('\r\n') ? '\r\n' : '\n';
  const nuevo = bloque(estado, eol);
  const i = actual.indexOf(INICIO);
  const j = i >= 0 ? actual.indexOf(FIN, i) : -1;
  let salida;
  if (i >= 0 && j >= 0) {
    salida = actual.slice(0, i) + nuevo + actual.slice(j + FIN.length);
  } else {
    const sep = actual === '' ? '' : actual.endsWith(eol) ? eol : eol + eol;
    salida = actual + sep + nuevo + eol;
  }
  writeFileSync(claudeMdPath, salida, 'utf8');
}

function main() {
  const root = resolve(process.argv[2] ?? process.cwd());
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    console.error(`No existe la carpeta del proyecto: ${root}`);
    process.exit(1);
  }
  const e = inventario(root);
  escribirSeccionReels(join(root, 'CLAUDE.md'), e);
  console.log(JSON.stringify(e, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
