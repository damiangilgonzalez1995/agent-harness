#!/usr/bin/env node
// Renderiza los diagramas HTML de esta carpeta a PNG con Chrome headless, sin dependencias.
//
//   node docs/design/fuentes/render.mjs              # todos
//   node docs/design/fuentes/render.mjs readme-04-metodo 00-filosofia
//
// Cada HTML declara su lienzo y su destino en <meta name="render" content="WxH ruta/relativa.png">.
// El render abre el HTML con ?render (apaga las animaciones de entrada) a escala 2x.
// Chrome: variable CHROME, o la ruta habitual de Windows / google-chrome / chromium.
import { readFileSync, readdirSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const candidates = process.platform === 'win32'
    ? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe']
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
      : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  for (const c of candidates) {
    if (c.includes('/') ? existsSync(c) : spawnSync('which', [c]).status === 0) return c;
  }
  throw new Error('No encuentro Chrome. Indica la ruta con la variable CHROME.');
}

// Copias exactas: el mismo diagrama sirve en dos sitios.
const COPIES = { 'readme-04-metodo': ['../../img/05-mapa-implementacion.png'] };

const wanted = process.argv.slice(2);
const files = readdirSync(here).filter(f => f.endsWith('.html'))
  .filter(f => !wanted.length || wanted.includes(f.replace(/\.html$/, '')));
if (!files.length) { console.error('Ningún HTML coincide.'); process.exit(1); }

const chrome = findChrome();
let failed = 0;
for (const f of files) {
  const html = readFileSync(join(here, f), 'utf8');
  const m = html.match(/<meta name="render" content="(\d+)x(\d+) ([^"]+)">/);
  if (!m) { console.warn(`· ${f}: sin <meta name="render">, lo salto`); continue; }
  const [, w, h, rel] = m;
  const out = resolve(here, rel);
  mkdirSync(dirname(out), { recursive: true });
  const url = pathToFileURL(join(here, f)).href + '?render';
  const r = spawnSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
    `--window-size=${w},${h}`, '--virtual-time-budget=4000', '--force-prefers-reduced-motion',
    `--screenshot=${out}`, url,
  ], { encoding: 'utf8' });
  if (r.status !== 0 || !existsSync(out)) { failed++; console.error(`✗ ${f}\n${r.stderr}`); continue; }
  console.log(`✓ ${f} → ${rel} (${w}×${h} @2x)`);
  const name = f.replace(/\.html$/, '');
  for (const c of COPIES[name] || []) { copyFileSync(out, resolve(here, c)); console.log(`  copia → ${c}`); }
}
process.exit(failed ? 1 : 0);
