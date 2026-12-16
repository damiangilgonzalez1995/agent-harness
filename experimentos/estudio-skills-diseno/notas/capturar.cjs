// Uso: node notas/capturar.cjs A
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../prototipo-glass-ui/node_modules/playwright'));
const letra = process.argv[2] || 'A';
const root = path.resolve(__dirname, '..');
const url = 'file:///' + path.join(root, 'variantes', letra + '.html').replace(/\\/g, '/');
const out = (n) => path.join(root, 'capturas', n);

(async () => {
  const browser = await chromium.launch();
  const p1 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p1.goto(url, { waitUntil: 'networkidle' });
  await p1.waitForTimeout(800);
  await p1.screenshot({ path: out(`${letra}-1440.png`) });
  await p1.evaluate(() => window.scrollTo(0, (document.body.scrollHeight - innerHeight) / 2));
  await p1.waitForTimeout(1500);
  await p1.screenshot({ path: out(`${letra}-1440-scroll.png`) });
  const p2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p2.goto(url, { waitUntil: 'networkidle' });
  await p2.waitForTimeout(800);
  await p2.screenshot({ path: out(`${letra}-390.png`) });
  await browser.close();
  console.log('ok');
})();
