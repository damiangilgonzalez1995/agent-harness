// Prueba de interacciones reales (no es un test suite: solo comprueba la demo).
// node probar.mjs [suave|formal|bruma|nocturna] con `npm run dev` arrancado. Sin argumento recorre las cuatro variantes.
import { chromium } from 'playwright';
const RAIZ = 'http://localhost:5196/';
let BASE = RAIZ;
let ESTILO = 'suave';
const browser = await chromium.launch();
const out = [];
const errores = [];
const ok = (n, c, extra = '') => out.push(`${c ? 'OK ' : 'FALLO'} [${ESTILO}] ${n}${extra ? ' — ' + extra : ''}`);

async function nueva(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall|ReadPixels|GL Driver/.test(m.text())) errores.push(`[${ESTILO}] ${m.text()}`); });
  page.on('pageerror', (e) => errores.push(`[${ESTILO}] ${e.message}`));
  return page;
}
async function arrastrar(page, from, to, pasos = 15) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= pasos; i++) { await page.mouse.move(from.x + ((to.x - from.x) * i) / pasos, from.y + ((to.y - from.y) * i) / pasos); await page.waitForTimeout(16); }
  await page.mouse.up();
}

async function probar() {
// 1. Kanban en escritorio: Idea → En curso
{
  const page = await nueva(1440, 900);
  await page.goto(BASE + '#/proyectos');
  await page.waitForTimeout(1200);
  const b = await page.locator('[data-card-id="p4"]').boundingBox();
  const col = await page.locator('[data-col="curso"]').boundingBox();
  await arrastrar(page, { x: b.x + b.width / 2, y: b.y + 30 }, { x: col.x + col.width / 2, y: col.y + 120 });
  // espera a que termine la salida de la tarjeta en Idea (popLayout), hasta 3 s: con render por software va más lenta
  await page.waitForFunction(() => document.querySelector('[data-col="curso"] [data-card-id="p4"]') && !document.querySelector('[data-col="idea"] [data-card-id="p4"]'), null, { timeout: 3000 }).catch(() => {});
  const enCurso = await page.locator('[data-col="curso"] [data-card-id="p4"]').count();
  const enIdea = await page.locator('[data-col="idea"] [data-card-id="p4"]').count();
  const orden = await page.locator('[data-col="curso"] [data-card-id]').evaluateAll((els) => els.map((e) => e.dataset.cardId).join(','));
  ok('Kanban escritorio: p4 pasa de Idea a En curso', enCurso === 1 && enIdea === 0, `orden En curso: ${orden}`);
  // y un clic simple sigue abriendo el detalle (el arrastre no lo rompe)
  await page.locator('[data-card-id="p2"] h3').click();
  await page.waitForTimeout(800);
  ok('Clic en tarjeta abre el detalle', (await page.locator('[role="dialog"]').count()) === 1 && page.url().endsWith('#/proyectos/p2'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1600);
  ok('Escape cierra el detalle', (await page.locator('[role="dialog"]').count()) === 0);
  await page.context().close();
}

// 2. Kanban en móvil: soltar sobre la píldora "Revisión" desde el asa
{
  const page = await nueva(390, 844);
  await page.goto(BASE + '#/proyectos');
  await page.waitForTimeout(1200);
  const asa = await page.locator('[data-card-id="p7"] .touch-none').boundingBox();
  const pill = await page.locator('[data-col-pill="revision"]').boundingBox();
  await arrastrar(page, { x: asa.x + asa.width / 2, y: asa.y + asa.height / 2 }, { x: pill.x + pill.width / 2, y: pill.y + pill.height / 2 });
  await page.waitForTimeout(900);
  ok('Kanban móvil: p7 soltada sobre la píldora Revisión', (await page.locator('[data-col="revision"] [data-card-id="p7"]').count()) === 1);
  const sx = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok('Sin scroll horizontal de página en móvil', sx <= 0, `${sx}px`);
  await page.context().close();
}

// 3. Hoja móvil: se cierra arrastrando hacia abajo; un arrastre corto la devuelve a su sitio
{
  const page = await nueva(390, 844);
  await page.goto(BASE + '#/proyectos');
  await page.waitForTimeout(1200);
  await page.locator('[data-card-id="p1"] h3').click();
  await page.waitForTimeout(900);
  ok('Hoja móvil abierta', (await page.locator('[role="dialog"]').count()) === 1);
  const asa = await page.locator('[data-asa-hoja]').boundingBox();
  const c = { x: asa.x + asa.width / 2, y: asa.y + asa.height / 2 };
  await arrastrar(page, c, { x: c.x, y: c.y + 60 }, 8);
  await page.waitForTimeout(900);
  ok('Arrastre corto (60 px, lento): la hoja vuelve', (await page.locator('[role="dialog"]').count()) === 1);
  await arrastrar(page, c, { x: c.x, y: c.y + 320 }, 12);
  await page.waitForTimeout(2000);
  ok('Arrastre largo (320 px): la hoja se cierra', (await page.locator('[role="dialog"]').count()) === 0 && page.url().endsWith('#/proyectos'));
  await page.context().close();
}

// 4. Periodo: las cifras cambian
{
  const page = await nueva(1440, 900);
  await page.goto(BASE + '#/resumen');
  await page.waitForTimeout(1200);
  const antes = await page.locator('.dot-number').nth(1).getAttribute('aria-label');
  await page.getByRole('radio', { name: 'Mes', exact: true }).click();
  await page.waitForTimeout(1600);
  const despues = await page.locator('.dot-number').nth(1).getAttribute('aria-label');
  const barras = await page.locator('[data-serie-item]').count();
  ok('Selector de periodo cambia las cifras y la gráfica', antes !== despues && barras === 4, `${antes} → ${despues}, ${barras} puntos de la serie`);
  await page.context().close();
}

// 5. Conmutador de estilo: cambia de variante sin perder la ruta
{
  const page = await nueva(1440, 900);
  await page.goto(BASE + '#/proyectos');
  await page.waitForTimeout(900);
  const orden = ['suave', 'formal', 'bruma', 'nocturna'];
  const otro = orden[(orden.indexOf(ESTILO) + 1) % orden.length]; // ciclo Suave → Formal → Bruma → Nocturna → Suave
  await page.locator('[data-conmutador] a', { hasText: otro }).click();
  await page.waitForURL((u) => u.hash === '#/proyectos' && (otro === 'suave' ? !u.search.includes('estilo=') : u.search.includes('estilo=' + otro)));
  await page.waitForTimeout(600);
  const attr = await page.evaluate(() => document.documentElement.dataset.estilo);
  ok(`Conmutador pasa a ${otro} y conserva #/proyectos`, attr === otro && (await page.locator('[data-col]').count()) === 4, `data-estilo=${attr}`);
  await page.goto(BASE + '#/resumen');
  await page.waitForTimeout(600);
  const sinBarra = await (await nueva(390, 844));
  await sinBarra.goto(RAIZ + (ESTILO === 'suave' ? '?bar=0' : `?estilo=${ESTILO}&bar=0`) + '#/resumen');
  await sinBarra.waitForTimeout(600);
  ok('?bar=0 oculta el conmutador', (await sinBarra.locator('[data-conmutador]').count()) === 0);
  await sinBarra.context().close();
  await page.context().close();
}

// 6. Propias de cada variante nueva
if (ESTILO === 'bruma') {
  const page = await nueva(1440, 900);
  await page.goto(BASE + '#/resumen');
  await page.waitForTimeout(1200);
  await page.getByRole('radio', { name: 'L: 42 h' }).click();
  await page.waitForTimeout(700);
  const marcado = await page.getByRole('radio', { name: 'L: 42 h' }).getAttribute('aria-checked');
  const etiqueta = await page.locator('svg[aria-label^="Horas"]').getAttribute('aria-label');
  ok('Selector de días: el círculo blanco y el punto pasan al lunes', marcado === 'true' && etiqueta.includes('seleccionado L, 42 h'), etiqueta);
  const lente = await page.goto(BASE + '#/proyectos').then(() => page.waitForTimeout(900)).then(() => page.locator('.lens').count());
  ok('Proyectos: el "+" es una esfera de lente', lente === 1);
  await page.context().close();
}
if (ESTILO === 'nocturna') {
  const page = await nueva(390, 844);
  await page.goto(BASE + '#/resumen');
  await page.waitForTimeout(1200);
  const iconos = await page.locator('nav[aria-label="Principal"] button').count();
  await page.getByRole('button', { name: 'Nuevo proyecto' }).click();
  await page.waitForTimeout(1200);
  ok('Barra inferior de 4 iconos; "+" crea un proyecto y lleva al tablero', iconos === 4 && page.url().endsWith('#/proyectos') && (await page.locator('[data-col="idea"] [data-card-id="n1"]').count()) === 1, `${iconos} iconos`);
  await page.context().close();

  const d = await nueva(1440, 900);
  await d.goto(BASE + '#/proyectos/p3');
  await d.waitForTimeout(1300);
  const antes = await d.locator('[role="progressbar"]').getAttribute('aria-valuenow');
  await d.getByRole('button', { name: 'Completar la siguiente tarea' }).click();
  await d.waitForTimeout(700);
  const despues = await d.locator('[role="progressbar"]').getAttribute('aria-valuenow');
  ok('Reproductor: el botón central completa la siguiente tarea y la onda avanza', antes === '75' && despues === '100', `${antes} → ${despues}`);
  await d.getByRole('button', { name: 'Desmarcar la última tarea hecha' }).click();
  await d.waitForTimeout(500);
  ok('Reproductor: deshacer devuelve la tarea', (await d.locator('[role="progressbar"]').getAttribute('aria-valuenow')) === '75');
  await d.context().close();
}
}

const pedidos = ['suave', 'formal', 'bruma', 'nocturna'].filter((e) => !process.argv[2] || process.argv[2] === e);
for (const e of pedidos) {
  ESTILO = e;
  BASE = RAIZ + (e === 'suave' ? '' : `?estilo=${e}`);
  await probar();
}

await browser.close();
console.log(out.join('\n'));
console.log(errores.length ? 'Errores de consola:\n' + errores.join('\n') : 'Consola: 0 errores, 0 avisos');
