// Capturas de verificación: node shoot.mjs [prefijo] [--formal|--bruma|--nocturna]  (con `npm run dev` arrancado)
// --formal / --bruma / --nocturna: esa variante (?estilo=...), capturas en capturas/<estilo>-*.png (sin el conmutador: bar=0).
// Sin bandera: suave, capturas en capturas/*.png.
import { chromium } from 'playwright';
const ESTILO = ['formal', 'bruma', 'nocturna'].find((e) => process.argv.includes('--' + e));
const BASE = 'http://localhost:5196/';
const Q = ESTILO ? `?estilo=${ESTILO}&bar=0` : '?bar=0';
const withQ = (h) => (h.startsWith('?') ? Q + '&' + h.slice(1) : Q + h);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const D = [1440, 900], M = [390, 844], T = [820, 1180];

async function shot(name, [w, h], hash, after, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dpr ?? 1, hasTouch: w < 768, isMobile: w < 768 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall|ReadPixels|WebGL/.test(m.text())) errors.push(`[${name}] ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${name}] pageerror: ${e.message}`));
  await page.goto(BASE + withQ(hash), { timeout: 90000 });
  await page.waitForTimeout(1600);
  const sx = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (sx > 0) errors.push(`[${name}] scroll horizontal de ${sx}px`);
  if (opts.full) { // alto de viewport = documento, para que el fondo fijo cubra toda la captura
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: w, height: H });
    await page.waitForTimeout(400);
  }
  if (after) await after(page);
  await page.screenshot({ path: `capturas/${ESTILO ? ESTILO + '-' : ''}${name}.png` });
  await ctx.close();
}

async function arrastreAMitad(page) {
  const card = page.locator('[data-card-id="p4"]');
  const b = await card.boundingBox();
  const col = await page.locator('[data-col="curso"]').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + 30);
  await page.mouse.down();
  const tx = col.x + col.width / 2, ty = col.y + 180;
  for (let i = 1; i <= 12; i++) { await page.mouse.move(b.x + b.width / 2 + ((tx - b.x - b.width / 2) * i) / 12, b.y + 30 + ((ty - b.y - 30) * i) / 12); await page.waitForTimeout(16); }
  await page.waitForTimeout(500);
}

const only = process.argv.slice(2).find((a) => !a.startsWith('--'));
const jobs = [
  ['resumen-escritorio', D, '#/resumen', null, { full: true }],
  ['resumen-movil', M, '#/resumen', null, { full: true }],
  ['resumen-tablet', T, '#/resumen', null, { full: true }],
  ['proyectos-escritorio', D, '#/proyectos'],
  ['proyectos-movil', M, '#/proyectos'],
  ['proyectos-tablet', T, '#/proyectos'],
  ['equipo-escritorio', D, '#/equipo', null, { full: true }],
  ['equipo-movil', M, '#/equipo'],
  ['equipo-tablet', T, '#/equipo'],
  ['detalle-escritorio', D, '#/proyectos', async (p) => { await p.locator('[data-card-id="p3"]').click(); await p.waitForTimeout(1200); }],
  ['detalle-tablet', T, '#/proyectos', async (p) => { await p.locator('[data-card-id="p1"] h3').click(); await p.waitForTimeout(1200); }],
  ['detalle-movil', M, '#/proyectos', async (p) => { await p.locator('[data-card-id="p4"] h3').click(); await p.waitForTimeout(1200); }],
  ['detalle-movil-scroll', M, '#/proyectos/p1', async (p) => { await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('[data-hoja] .overflow-y-auto').scrollTo(0, 9999)); await p.waitForTimeout(500); }],
  ['kanban-arrastre', D, '#/proyectos', arrastreAMitad],
  ['resumen-mes', D, '#/resumen', async (p) => { await p.getByRole('radio', { name: 'Trimestre' }).click(); await p.waitForTimeout(1200); }],
  ['resumen-sin-webgl', M, '?nogl=1#/resumen'],
];
for (const j of jobs) if (!only || j[0].startsWith(only)) await shot(...j);
await browser.close();
console.log(errors.length ? errors.join('\n') : 'Sin errores ni avisos en consola');
