// Capturas de verificación: node shoot.mjs (con `npm run dev` arrancado)
import { chromium } from 'playwright';
const BASE = 'http://localhost:5191/';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
async function shot(name, w, h, query, after) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall due to ReadPixels')) errors.push(`[${name}] ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${name}] pageerror: ${e.message}`));
  await page.goto(BASE + query);
  await page.waitForTimeout(1800);
  if (after) await after(page);
  await page.screenshot({ path: `capturas/${name}.png` });
  await page.close();
}
const only = process.argv[2];
const jobs = [
  ['A-390', 390, 844, '?variant=A&bar=0'],
  ['A-390-scroll', 390, 844, '?variant=A&bar=0', async (p) => { await p.evaluate(() => document.querySelector('.scroll').scrollTo(0, 9999)); await p.waitForTimeout(500); }],
  ['B-390', 390, 844, '?variant=B&bar=0'],
  ['C-390', 390, 844, '?variant=C&bar=0'],
  ['C-390-dia', 390, 844, '?variant=C&bar=0', async (p) => { await p.getByRole('radio', { name: 'viernes' }).click(); await p.waitForTimeout(1500); }],
  ['D-390', 390, 844, '?variant=D&bar=0'],
  ['D-390-scroll', 390, 844, '?variant=D&bar=0', async (p) => { await p.evaluate(() => document.querySelector('.scroll').scrollTo(0, 9999)); await p.waitForTimeout(500); }],
  ['C-430', 430, 932, '?variant=C&bar=0'],
  ['B-430', 430, 932, '?variant=B&bar=0'],
  ['escritorio-B', 1280, 960, '?variant=B'],
  ['B-sin-webgl', 390, 844, '?variant=B&bar=0&nogl=1'],
];
for (const j of jobs) if (!only || j[0].startsWith(only)) await shot(...j);
await browser.close();
console.log(errors.length ? errors.join('\n') : 'Sin errores ni avisos en consola');
