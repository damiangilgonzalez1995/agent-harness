const { chromium } = require('D:/Usuario/Documents/GitHub/rsc-harness/experimentos/prototipo-glass-ui/node_modules/playwright');
const url = 'file:///D:/Usuario/Documents/GitHub/rsc-harness/experimentos/estudio-skills-diseno/variantes/C.html';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(() => { const o = requestAnimationFrame.bind(window); window.__n = 0; window.requestAnimationFrame = (cb) => { window.__n++; return o(cb); }; });
  await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  const idle = await p.evaluate(() => { window.__n = 0; return new Promise(r => setTimeout(() => r(window.__n), 1000)); });
  await p.mouse.wheel(0, 300); await p.waitForTimeout(60);
  const during = await p.evaluate(() => ({ subs: window.__ticker.size, ledger: document.querySelector('.ledger').style.transform, header: getComputedStyle(document.querySelector('.site-header__backdrop')).opacity }));
  await p.waitForTimeout(1200);
  const after = await p.evaluate(() => ({ subs: window.__ticker.size, ledger: document.querySelector('.ledger').style.transform, header: getComputedStyle(document.querySelector('.site-header__backdrop')).opacity }));
  console.log('rAF en 1 s quieta arriba:', idle, '| durante scroll:', JSON.stringify(during), '| después:', JSON.stringify(after));
  await b.close();
})();
