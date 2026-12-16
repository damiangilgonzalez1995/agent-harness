// QA capa 2 (a mano, automatizada donde se puede) para variantes/C.html
const path = require('path');
const { chromium } = require('D:/Usuario/Documents/GitHub/rsc-harness/experimentos/prototipo-glass-ui/node_modules/playwright');
const url = 'file:///D:/Usuario/Documents/GitHub/rsc-harness/experimentos/estudio-skills-diseno/variantes/C.html';
const OUT = __dirname;

const contrastFn = () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const bgOf = (el) => { const stack = []; for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } } let base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i], base); return base; };
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.textContent.trim()) continue;
    const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
    const cs = getComputedStyle(el);
    if (el.closest('.sr-only') || el.closest('[inert]') || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    let fg = parse(cs.color); const bg = bgOf(el); fg = blend(fg, bg);
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const need = large ? 3 : 4.5;
    if (ratio < need) out.push(`${el.tagName.toLowerCase()}.${el.className} "${t.textContent.trim().slice(0, 30)}" ${ratio.toFixed(2)} < ${need}`);
  }
  return out;
};

(async () => {
  const browser = await chromium.launch();
  const report = [];
  const log = (...a) => { const s = a.join(' '); report.push(s); console.log(s); };

  // 1. desbordamiento + objetivos táctiles + consola
  for (const w of [320, 360, 390, 430]) {
    const page = await browser.newPage({ viewport: { width: w, height: 760 }, hasTouch: true, isMobile: true });
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
    const r = await page.evaluate(() => {
      const sw = document.documentElement.scrollWidth, iw = innerWidth;
      const wide = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > iw + 1 && !e.closest('#mobile-menu'); }).map((e) => e.tagName + '.' + e.className).slice(0, 8);
      const small = [...document.querySelectorAll('a, button, summary')].filter((e) => !e.closest('[inert]') && !e.classList.contains('skip-link')).map((e) => [e, e.getBoundingClientRect()]).filter(([, b]) => b.width && (b.width < 44 || b.height < 44)).map(([e, b]) => `${e.tagName}.${e.className} "${e.textContent.trim().slice(0, 20)}" ${Math.round(b.width)}x${Math.round(b.height)}`);
      return { sw, iw, wide, small };
    });
    log(`[${w}px] scrollWidth=${r.sw} innerWidth=${r.iw} ${r.sw > r.iw ? 'DESBORDA' : 'ok'}`, r.wide.length ? 'fuera: ' + r.wide.join(', ') : '');
    log(`[${w}px] objetivos <44px: ${r.small.length ? r.small.join(' | ') : 'ninguno'}`);
    if (errs.length) log(`[${w}px] errores consola: ${errs.join(' | ')}`);
    await page.close();
  }

  // 2. semántica
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(url, { waitUntil: 'networkidle' });
    const s = await page.evaluate(() => {
      const hs = [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => +h.tagName[1]);
      const skips = hs.filter((l, i) => i && l - hs[i - 1] > 1).length;
      const unnamed = [...document.querySelectorAll('button, a')].filter((e) => !(e.getAttribute('aria-label') || e.textContent.trim())).length;
      const imgs = [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
      const landmarks = ['header', 'nav', 'main', 'footer'].map((t) => t + ':' + document.querySelectorAll(t).length).join(' ');
      const sections = [...document.querySelectorAll('section')].filter((s) => !s.getAttribute('aria-labelledby')).length;
      return { h1: document.querySelectorAll('h1').length, outline: hs.join(','), skips, unnamed, imgs, landmarks, sections, lang: document.documentElement.lang };
    });
    log(`[semántica] h1=${s.h1} esquema=${s.outline} saltos=${s.skips} sin-nombre=${s.unnamed} img-sin-alt=${s.imgs} landmarks ${s.landmarks} secciones-sin-nombre=${s.sections} lang=${s.lang}`);
    // teclado: primeros tabs
    const tabs = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); tabs.push(await page.evaluate(() => { const a = document.activeElement; const o = getComputedStyle(a).outlineStyle; return `${a.tagName}:${a.textContent.trim().slice(0, 18)}(${o})`; })); }
    log(`[teclado] ${tabs.join(' → ')}`);
    await page.close();
  }

  // 3. contraste AA, claro y oscuro, 1440 y 390, con todo revelado
  for (const scheme of ['light', 'dark']) for (const w of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(300);
    const fails = await page.evaluate(contrastFn);
    log(`[contraste ${scheme} ${w}] ${fails.length ? fails.length + ' fallos: ' + fails.join(' | ') : 'todo AA'}`);
    await page.close();
  }

  // 4. reduced motion: nada oculto ni a mitad
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const bad = [...document.querySelectorAll('[data-motion], .split__word')].filter((e) => { const cs = getComputedStyle(e); return e.dataset.motion !== 'spring-trigger' && (Number(cs.opacity) < 1 || (cs.transform !== 'none' && cs.transform !== 'matrix(1, 0, 0, 1, 0, 0)')); }).map((e) => e.tagName + '.' + e.className);
      const rails = [...document.querySelectorAll('.steps__rail-fill')].map((e) => e.style.transform);
      return { bad, split: !!document.querySelector('.split'), rails };
    });
    log(`[reduced-motion] elementos ocultos/a mitad: ${r.bad.length ? r.bad.join(', ') : 'ninguno'} · h1 partido=${r.split} · raíles=${r.rails.join(' / ')}`);
    await page.screenshot({ path: path.join(OUT, 'rm-1440.png'), fullPage: true });
    await page.close();
  }

  // 5. un solo bucle rAF + página quieta + pestaña oculta
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.addInitScript(() => {
      const orig = window.requestAnimationFrame.bind(window);
      window.__raf = { perFrame: [], pending: 0 };
      window.requestAnimationFrame = (cb) => { window.__raf.pending++; return orig((t) => { window.__raf.perFrame.push(window.__raf.pending); window.__raf.pending = 0; cb(t); }); };
    });
    await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
    await page.evaluate(() => { window.__raf.perFrame = []; });
    for (let y = 0; y < 3000; y += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(16); }
    await page.waitForTimeout(300);
    const scroll = await page.evaluate(() => ({ max: Math.max(0, ...window.__raf.perFrame), frames: window.__raf.perFrame.length, subs: window.__ticker.size }));
    await page.waitForTimeout(2500);
    const idle = await page.evaluate(() => { window.__raf.perFrame = []; return new Promise((r) => setTimeout(() => r({ frames: window.__raf.perFrame.length, subs: window.__ticker.size, running: window.__ticker.running }), 1000)); });
    const hidden = await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); return window.__ticker.running; });
    log(`[bucle] al hacer scroll: máx. rAF pedidos por frame=${scroll.max} en ${scroll.frames} frames, suscriptores=${scroll.subs}`);
    log(`[bucle] quieta 1 s después: frames rAF=${idle.frames} suscriptores=${idle.subs} ticker activo=${idle.running}`);
    log(`[bucle] pestaña oculta → ticker activo=${hidden}`);
    await page.close();
  }

  // 6. menú móvil, claro y oscuro
  for (const scheme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme, hasTouch: true, isMobile: true });
    await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
    await page.tap('.site-header .menu-toggle'); await page.waitForTimeout(700);
    const open = await page.evaluate(() => {
      const p = document.getElementById('mobile-menu'), b = p.getBoundingClientRect();
      return { expanded: document.querySelector('.site-header .menu-toggle').getAttribute('aria-expanded'), inert: p.inert, focusIn: p.contains(document.activeElement), focus: document.activeElement.textContent.trim().slice(0, 20), top: b.top, h: b.height, vh: innerHeight, mainInert: document.getElementById('contenido').inert, overflow: document.documentElement.style.overflow, opacity: getComputedStyle(p).opacity };
    });
    log(`[menú ${scheme}] abierto: expanded=${open.expanded} inert=${open.inert} foco-dentro=${open.focusIn}("${open.focus}") caja=${open.top}/${open.h} vh=${open.vh} main-inert=${open.mainInert} scroll-lock=${open.overflow} opacidad=${open.opacity}`);
    const cf = await page.evaluate(contrastFn);
    log(`[menú ${scheme}] contraste: ${cf.length ? cf.join(' | ') : 'todo AA'}`);
    await page.screenshot({ path: path.join(OUT, `menu-${scheme}.png`) });
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    const closed = await page.evaluate(() => ({ expanded: document.querySelector('.site-header .menu-toggle').getAttribute('aria-expanded'), inert: document.getElementById('mobile-menu').inert, focus: document.activeElement.className, vis: getComputedStyle(document.getElementById('mobile-menu')).visibility }));
    log(`[menú ${scheme}] Escape: expanded=${closed.expanded} inert=${closed.inert} visibilidad=${closed.vis} foco=${closed.focus}`);
    // enlace: cierra y desplaza
    await page.tap('.site-header .menu-toggle'); await page.waitForTimeout(600);
    await page.tap('#mobile-menu a[href="#resultados"]'); await page.waitForTimeout(1200);
    const nav = await page.evaluate(() => ({ y: Math.round(document.getElementById('resultados').getBoundingClientRect().top), focus: document.activeElement.id, open: document.querySelector('.site-header .menu-toggle').getAttribute('aria-expanded') }));
    log(`[menú ${scheme}] enlace Resultados: top sección=${nav.y}px foco=#${nav.focus} expanded=${nav.open}`);
    await page.close();
  }

  // 7. Handle (cambio de caso) y modo oscuro completo
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
    await page.click('[data-case="clinicas"]'); await page.click('[data-case="despachos"]'); await page.waitForTimeout(900);
    const t = await page.evaluate(() => { const e = document.getElementById('caso'); return { text: e.textContent.slice(0, 40), op: getComputedStyle(e).opacity }; });
    log(`[handle] dos clics seguidos → "${t.text}…" opacidad=${t.op}`);
    await page.screenshot({ path: path.join(OUT, 'dark-1440.png') });
    await page.close();
  }

  await browser.close();
  require('fs').writeFileSync(path.join(OUT, 'qa-report.txt'), report.join('\n'));
})();
