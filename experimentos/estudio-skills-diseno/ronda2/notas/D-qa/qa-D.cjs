const path = require('path');
const { chromium } = require('D:/Usuario/Documents/GitHub/rsc-harness/experimentos/prototipo-glass-ui/node_modules/playwright');
const base = 'file:///D:/Usuario/Documents/GitHub/rsc-harness/experimentos/estudio-skills-diseno/ronda2/variantes/D.html';
const shotDir = process.argv[2];

// contraste: color del texto contra el fondo compuesto (pila de fondos semitransparentes sobre #F5F8FA)
const contrasteFn = () => {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const mezcla = (top, bot) => [0, 1, 2].map(i => top[i] * top[3] + bot[i] * (1 - top[3]));
  const fondoDe = el => {
    const capas = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n); const bg = parse(cs.backgroundColor);
      if (bg && bg[3] > 0) capas.push(bg);
      if (n.tagName === 'DIALOG') break;
    }
    let c = [245, 248, 250];
    for (let i = capas.length - 1; i >= 0; i--) c = mezcla(capas[i], c);
    return c;
  };
  const out = [];
  const els = [...document.querySelectorAll('body *')].filter(e => {
    if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return false;
    return [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  });
  for (const e of els) {
    const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    if (e.closest('.sr-only,[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(e); const fg = parse(cs.color); if (!fg) continue;
    const bg = fondoDe(e); const f = mezcla(fg, bg);
    const L1 = lum(f), L2 = lum(bg); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    const req = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (ratio < req) out.push(`${ratio.toFixed(2)} < ${req} «${e.textContent.trim().slice(0, 40)}» ${cs.color} sobre rgb(${bg.map(Math.round)})`);
  }
  return [...new Set(out)];
};
const objetivosFn = (min) => {
  const out = [];
  for (const e of document.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (e.closest('.sr-only') || getComputedStyle(e).visibility === 'hidden') continue;
    if (e.matches('.saltar')) continue;
    let w = r.width, h = r.height;
    const af = getComputedStyle(e, '::after'); // área extendida
    if (af.content !== 'none' && af.position === 'absolute') { h += 16; }
    if (e.matches('input[type=radio]')) { const l = e.closest('label').getBoundingClientRect(); w = l.width; h = l.height; }
    if (w < min - .5 || h < min - .5) out.push(`${Math.round(w)}x${Math.round(h)} ${e.tagName.toLowerCase()} «${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30)}»`);
  }
  return out;
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const log = (...a) => console.log(...a);
  for (const [w, h, min] of [[1440, 900, 24], [390, 844, 44]]) {
    for (const q of ['', '?abrir=detalle', '?abrir=nuevo', '?estado=vacio', '?estado=error']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) errs.push(m.type() + ' ' + m.text()); });
      await p.goto(base + q); await p.waitForTimeout(1200);
      const scrollX = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const c = await p.evaluate(contrasteFn);
      const t = await p.evaluate(objetivosFn, min);
      log(`\n== ${w} ${q || '(base)'} · scrollX=${scrollX} · errores=${errs.length}`);
      errs.forEach(e => log('  ERR', e));
      c.forEach(x => log('  CONTRASTE', x));
      t.forEach(x => log('  OBJETIVO', x));
      await ctx.close();
    }
  }
  // teclado + flujo
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base); await p.waitForTimeout(900);
    const foco = () => p.evaluate(() => { const a = document.activeElement; return a.tagName + ' ' + (a.getAttribute('aria-label') || a.textContent).trim().slice(0, 40) + ' outline=' + getComputedStyle(a).outlineStyle; });
    await p.keyboard.press('Tab'); log('\nTab1:', await foco());
    await p.keyboard.press('/'); log('/ ->', await foco());
    await p.keyboard.type('stripe'); await p.waitForTimeout(300);
    log('recuento:', await p.textContent('#recuento'), '· URL:', new URL(p.url()).search);
    await p.click('[data-quitar="q"]'); await p.waitForTimeout(200);
    log('tras quitar filtro:', await p.textContent('#recuento'));
    await p.focus('[data-orden="prioridad"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    log('orden:', await p.getAttribute('th[aria-sort]', 'aria-sort'), await p.textContent('th[aria-sort]'), '· foco:', await foco());
    await p.focus('[data-abrir]'); const id = await p.getAttribute('[data-abrir]', 'data-abrir'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    log('detalle abierto:', await p.evaluate(() => document.querySelector('#detalle').open), '· URL:', new URL(p.url()).search, '· foco:', await foco());
    await p.selectOption('#d-est', 'resuelto'); await p.waitForTimeout(200);
    log('aviso:', await p.textContent('#avisos'));
    await p.click('#d-enviar'); log('error respuesta vacía:', await p.textContent('#d-texto-err'));
    await p.fill('#d-texto', 'Ya está corregido, ¿lo podéis comprobar?'); await p.click('#d-enviar'); await p.waitForTimeout(800);
    log('mensajes en hilo:', await p.$$eval('#hilo li', l => l.length), '· aviso:', await p.textContent('#avisos'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    log('tras Esc abierto:', await p.evaluate(() => document.querySelector('#detalle').open), '· foco vuelve a:', await foco(), '(esperado asunto', id + ')');
    await p.keyboard.press('n'); await p.waitForTimeout(300);
    await p.selectOption('#n-cliente', 'Bodegas Iturri'); await p.fill('#n-asunto', 'El TPV no envía los cierres de caja');
    await p.check('input[name=prioridad][value=alta]'); await p.fill('#n-desc', 'Desde ayer los cierres no llegan al correo de administración.');
    await p.click('#n-enviar'); await p.waitForTimeout(800);
    log('nuevo ->', await p.textContent('#avisos'), '· recuento', await p.textContent('#recuento'));
    log('errores JS flujo:', errs.length, errs.join(' | '));
    await ctx.close();
  }
  // movimiento reducido + transparencia reducida + sin WebGL
  for (const [nombre, opts, q] of [['reduced-motion', { reducedMotion: 'reduce' }, ''], ['nogl', {}, '?nogl=1']]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + q); await p.waitForTimeout(1500);
    const anim = await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || a.constructor.name));
    log(`\n${nombre}: animaciones corriendo=${JSON.stringify(anim)} · con-gl=${await p.evaluate(() => document.documentElement.classList.contains('con-gl'))} · errores=${errs.length}`);
    if (shotDir) await p.screenshot({ path: path.join(shotDir, `D-${nombre}.png`) });
    await ctx.close();
  }
  await browser.close();
})();
