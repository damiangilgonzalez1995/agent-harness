// PROTOTIPO — uso: node ronda2/capturar.cjs <letra>   (desde experimentos/estudio-skills-diseno)
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../prototipo-glass-ui/node_modules/playwright'));
const letra = process.argv[2] || 'A';
const base = 'file:///' + path.join(__dirname, 'variantes', letra + '.html').replace(/\\/g, '/');
const out = (n) => path.join(__dirname, 'capturas', `${letra}-${n}.png`);
const shots = [
  ['1440', '', 1440, 900], ['1440-detalle', '?abrir=detalle', 1440, 900], ['1440-nuevo', '?abrir=nuevo', 1440, 900],
  ['1440-cargando', '?estado=cargando', 1440, 900], ['1440-vacio', '?estado=vacio', 1440, 900], ['1440-error', '?estado=error', 1440, 900],
  ['390', '', 390, 844], ['390-detalle', '?abrir=detalle', 390, 844], ['390-nuevo', '?abrir=nuevo', 390, 844],
];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [n, q, w, h] of shots) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + q, { waitUntil: 'load' }); await p.waitForTimeout(1500);
    await p.screenshot({ path: out(n) });
    if (errs.length) console.log(n, 'ERRORES JS:', errs.join(' | '));
    await p.close();
  }
  await browser.close(); console.log('ok', letra);
})();
