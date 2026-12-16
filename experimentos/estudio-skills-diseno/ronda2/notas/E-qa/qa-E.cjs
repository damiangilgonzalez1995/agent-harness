// QA variante E: contraste contra el PÍXEL REAL de la captura, presupuesto de cristal, shader, fallbacks.
const { chromium } = require('D:/Usuario/Documents/GitHub/rsc-harness/experimentos/prototipo-glass-ui/node_modules/playwright');
const base = 'file:///D:/Usuario/Documents/GitHub/rsc-harness/experimentos/estudio-skills-diseno/ronda2/variantes/E.html';
const outDir = 'D:/Usuario/Documents/GitHub/rsc-harness/experimentos/estudio-skills-diseno/ronda2/capturas/';

const textos = () => {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; };
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    if (!n.textContent.trim()) continue;
    const e = n.parentElement;
    if (e.closest('.sr-only,[aria-hidden="true"],script,style,option,svg')) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const fg = parse(cs.color); if (!fg || fg[3] === 0) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    for (const r of rg.getClientRects()) {
      if (r.width < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
      if (!hit || !(hit === e || e.contains(hit) || hit.contains(e))) continue; // tapado (capa abierta, barra inferior)
      const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
      out.push({ t: n.textContent.trim().slice(0, 34), fg, x: r.left, y: r.top, w: r.width, h: r.height, req: size >= 24 || (bold && size >= 18.66) ? 3 : 4.5 });
    }
  }
  // placeholders
  for (const i of document.querySelectorAll('input[placeholder],textarea[placeholder]')) {
    if (i.value) continue; const r = i.getBoundingClientRect(); if (!r.width || r.top > innerHeight) continue;
    const c = parse(getComputedStyle(i, '::placeholder').color); const cs = getComputedStyle(i);
    out.push({ t: 'placeholder: ' + i.placeholder.slice(0, 24), fg: c, x: r.left + parseFloat(cs.paddingLeft), y: r.top + r.height / 2 - 8, w: Math.min(160, r.width - 40), h: 16, req: 4.5 });
  }
  return out;
};

async function medir(page, helper, items) {
  await page.addStyleTag({ content: '*{color:transparent!important;text-shadow:none!important;caret-color:transparent!important}::placeholder{color:transparent!important}' });
  await page.waitForTimeout(60);
  const png = (await page.screenshot()).toString('base64');
  return helper.evaluate(async ({ png, items }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lum = ([r, gg, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(gg) + .0722 * f(b); };
    const res = [];
    for (const it of items) {
      const x = Math.max(0, Math.round(it.x)), y = Math.max(0, Math.round(it.y));
      const w = Math.min(c.width - x, Math.round(it.w)), h = Math.min(c.height - y, Math.round(it.h));
      if (w < 1 || h < 1) continue;
      const d = g.getImageData(x, y, w, h).data; const rs = [];
      for (let i = 0; i < d.length; i += 4 * 3) {
        const bg = [d[i], d[i + 1], d[i + 2]]; const a = it.fg[3];
        const f = [0, 1, 2].map(k => it.fg[k] * a + bg[k] * (1 - a));
        const L1 = lum(f), L2 = lum(bg); rs.push((Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05));
      }
      rs.sort((a, b) => a - b);
      const p5 = rs[Math.floor(rs.length * .05)], med = rs[Math.floor(rs.length / 2)];
      // píxel de fondo más claro de la caja (el peor para texto claro)
      res.push({ t: it.t, req: it.req, p5: +p5.toFixed(2), med: +med.toFixed(2), fg: it.fg.slice(0, 3).join(',') });
    }
    return res;
  }, { png, items });
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const helper = await (await browser.newContext()).newPage();
  const log = (...a) => console.log(...a);
  let peor = [];
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const q of ['', '?abrir=detalle', '?abrir=nuevo', '?estado=vacio', '?estado=error', '?nogl=1']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
      const p = await ctx.newPage(); const errs = [];
      p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) errs.push(m.type() + ': ' + m.text()); });
      p.on('pageerror', e => errs.push('pageerror: ' + e.message));
      await p.goto(base + q); await p.waitForTimeout(1800);
      const info = await p.evaluate(() => {
        const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width && r.height && r.bottom > 0 && r.top < innerHeight && cs.display !== 'none' && cs.visibility !== 'hidden'; };
        const blur = [...document.querySelectorAll('*')].filter(e => { const cs = getComputedStyle(e); return (cs.backdropFilter && cs.backdropFilter !== 'none') && vis(e); }).map(e => e.className || e.id || e.tagName);
        return { gl: document.documentElement.classList.contains('con-gl'), lens: document.documentElement.classList.contains('has-lens'), blur, hscroll: document.documentElement.scrollWidth > innerWidth };
      });
      const items = await p.evaluate(textos);
      const r = await medir(p, helper, items);
      const fallos = r.filter(x => x.p5 < x.req);
      const minimo = r.reduce((m, x) => (x.p5 / x.req < m.p5 / m.req ? x : m), r[0]);
      log(`${w}${q || ' (base)'} | shader:${info.gl} lente:${info.lens} | blur(${info.blur.length}): ${info.blur.join(' / ')} | hscroll:${info.hscroll} | textos:${r.length} fallos AA(p5):${fallos.length} | peor: ${minimo.p5} «${minimo.t}» | errores:${errs.length}`);
      fallos.slice(0, 12).forEach(f => log('   FALLA', f.p5, '(med', f.med + ')', '<', f.req, '«' + f.t + '»', f.fg));
      errs.forEach(e => log('   ', e));
      await ctx.close();
    }
  }
  // reduced motion: animaciones en marcha
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); await p.goto(base); await p.waitForTimeout(1800);
    const n = await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
    await p.screenshot({ path: outDir + 'E-reduced-motion.png' });
    log('reduced-motion: animaciones en marcha =', n); await ctx.close();
  }
  // reduced transparency (CDP)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); const s = await ctx.newCDPSession(p);
    await s.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
    await p.goto(base); await p.waitForTimeout(1500);
    const bf = await p.evaluate(() => [matchMedia('(prefers-reduced-transparency: reduce)').matches, [...document.querySelectorAll('.glass')].map(e => getComputedStyle(e).backdropFilter).join(',')]);
    await p.screenshot({ path: outDir + 'E-reduced-transparency.png' });
    log('reduced-transparency: media=', bf[0], 'backdrop:', bf[1]); await ctx.close();
  }
  // nogl
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); await p.goto(base + '?nogl=1'); await p.waitForTimeout(1800);
    await p.screenshot({ path: outDir + 'E-nogl.png' }); await ctx.close();
  }
  await browser.close();
})();
