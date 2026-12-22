import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from '../skills/design/scripts/design-md.mjs';

// `design-md.mjs list/get`: la colección se baja bajo demanda, fijada a un commit y verificada contra
// el sha256 del índice. Ninguna prueba toca la red: `fetch` va inyectado.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'skills', 'design', 'scripts', 'design-md.mjs');
const COMMIT = 'f263c872e7ca1d41581cfee762df0017ce9018cc';
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const CONTENT = {
  alfa: Buffer.from('---\nversion: alpha\nname: Alfa\ncolors:\n  ink: "#111111"\n---\n# Alfa, con acentos: ñ é\n'),
  beta: Buffer.from('# Beta sin frontmatter\n'),
  claude: Buffer.from('# Claude\n'),
};
const entry = (slug, extra = {}) => ({
  slug,
  categoria: 'Pruebas',
  descripcion: `Marca ${slug}. Descripción corta`,
  path: `design-md/${slug}/DESIGN.md`,
  sha256: sha256(CONTENT[slug]),
  bytes: CONTENT[slug].length,
  por_defecto: true,
  ...extra,
});
const INDEX = {
  repo: 'VoltAgent/awesome-design-md',
  commit: COMMIT,
  license: 'MIT',
  entries: [entry('alfa'), entry('beta'), entry('claude', { por_defecto: false, motivo: 'Cliché crema + terracota.' })],
};

function setup({ index = INDEX, respond } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'design-md-'));
  const indexPath = join(cwd, 'indice.json');
  writeFileSync(indexPath, JSON.stringify(index));
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    if (respond) return respond(String(url));
    const m = String(url).match(/\/design-md\/([^/]+)\/DESIGN\.md$/);
    const body = m && CONTENT[m[1]];
    if (!body) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    return { ok: true, status: 200, arrayBuffer: async () => Uint8Array.from(body).buffer };
  };
  const logs = { out: [], err: [] };
  const io = { cwd, indexPath, fetchImpl, out: (s) => logs.out.push(s), err: (s) => logs.err.push(s) };
  const run = (...argv) => main(argv, io);
  return { cwd, run, calls, logs, io, text: () => logs.out.join(''), errText: () => logs.err.join('') };
}
const files = (dir) => (existsSync(dir) ? readdirSync(dir) : []);

// ── list ────────────────────────────────────────────────────────────────────

test('list lee el índice sin red y enseña slug y descripción', async () => {
  const t = setup();
  assert.equal(await t.run('list'), 0, t.errText());
  assert.equal(t.calls.length, 0, 'list no necesita red');
  assert.match(t.text(), /^alfa\t.*Marca alfa/m);
  assert.match(t.text(), /^beta\t/m);
});

test('list no ofrece por defecto las marcas excluidas y lo dice; --todos las enseña marcadas', async () => {
  const t = setup();
  await t.run('list');
  assert.doesNotMatch(t.text(), /^claude\t/m, 'claude no sale en la lista por defecto');
  assert.match(t.text(), /claude/, 'pero la nota dice cuáles quedan fuera');

  const all = setup();
  await all.run('list', '--todos');
  assert.match(all.text(), /^claude\t.*\[no por defecto\]/m);
});

test('list --filtro busca en slug, categoría y descripción, sin distinguir mayúsculas', async () => {
  const t = setup();
  await t.run('list', '--filtro', 'MARCA BETA');
  assert.match(t.text(), /^beta\t/m);
  assert.doesNotMatch(t.text(), /^alfa\t/m);

  const none = setup();
  assert.equal(await none.run('list', '--filtro', 'zzz'), 0);
  assert.match(none.text(), /sin coincidencias/i);
});

test('list --json devuelve commit, entradas visibles y las ocultas', async () => {
  const t = setup();
  await t.run('list', '--json');
  const out = JSON.parse(t.text());
  assert.equal(out.commit, COMMIT);
  assert.deepEqual(out.entradas.map((e) => e.slug), ['alfa', 'beta']);
  assert.deepEqual(out.ocultas, ['claude']);
});

// ── get: el camino feliz ────────────────────────────────────────────────────

test('get baja del commit fijado, verifica el hash y escribe .agent-harness/design-md/<slug>.md con la procedencia', async () => {
  const t = setup();
  assert.equal(await t.run('get', 'alfa'), 0, t.errText());

  assert.deepEqual(t.calls, [`https://raw.githubusercontent.com/VoltAgent/awesome-design-md/${COMMIT}/design-md/alfa/DESIGN.md`]);
  assert.match(t.text(), /^ok → \.agent-harness\/design-md\/alfa\.md$/m);

  const written = readFileSync(join(t.cwd, '.agent-harness', 'design-md', 'alfa.md'));
  const text = written.toString('utf8');
  assert.ok(text.startsWith('<!-- agent-harness:design-md'), 'la cabecera va primero');
  assert.match(text, /VoltAgent\/awesome-design-md/);
  assert.match(text, new RegExp(COMMIT.slice(0, 7)));
  assert.match(text, /MIT/);
  assert.match(text, /lenguaje visual, no marca/i);
  assert.match(text, /no copies el nombre, el logo ni los textos/i);
  // El contenido original viaja entero y byte a byte detrás de la cabecera.
  assert.ok(written.includes(CONTENT.alfa), 'el contenido original no se toca');
  assert.deepEqual(files(join(t.cwd, '.agent-harness', 'design-md')), ['alfa.md'], 'ni un temporal de sobra');
});

test('get --dest escribe en otra carpeta', async () => {
  const t = setup();
  assert.equal(await t.run('get', 'alfa', '--dest', 'otro/sitio'), 0, t.errText());
  assert.ok(existsSync(join(t.cwd, 'otro', 'sitio', 'alfa.md')));
  assert.match(t.text(), /ok → otro\/sitio\/alfa\.md/);
});

test('una segunda llamada con el mismo hash no vuelve a bajar nada', async () => {
  const t = setup();
  await t.run('get', 'alfa');
  assert.equal(t.calls.length, 1);
  assert.equal(await t.run('get', 'alfa'), 0, t.errText());
  assert.equal(t.calls.length, 1, 'ya estaba verificado: cero peticiones más');
  assert.match(t.text(), /ya estaba/i);
});

test('si el fichero local se ha tocado, se vuelve a bajar y se restaura', async () => {
  const t = setup();
  await t.run('get', 'alfa');
  const file = join(t.cwd, '.agent-harness', 'design-md', 'alfa.md');
  writeFileSync(file, `${readFileSync(file, 'utf8')}\nmanipulado`);
  assert.equal(await t.run('get', 'alfa'), 0, t.errText());
  assert.equal(t.calls.length, 2);
  assert.ok(readFileSync(file).includes(CONTENT.alfa));
  assert.ok(!readFileSync(file, 'utf8').includes('manipulado'));
});

test('una marca excluida por defecto se puede bajar si se pide por nombre, pero avisa', async () => {
  const t = setup();
  assert.equal(await t.run('get', 'claude'), 0, t.errText());
  assert.match(t.errText(), /no se ofrece por defecto/i);
  assert.match(t.errText(), /Cliché crema/);
});

// ── get: lo que NO debe pasar ───────────────────────────────────────────────

test('un slug que no está en el índice es un error y no escribe ni pide nada', async () => {
  const t = setup();
  assert.equal(await t.run('get', 'no-existe'), 2);
  assert.match(t.errText(), /no está en el índice/i);
  assert.equal(t.calls.length, 0);
  assert.deepEqual(files(join(t.cwd, '.agent-harness')), []);
});

test('un slug con ../ o separadores nunca llega a una ruta ni a una URL', async () => {
  for (const evil of ['../../etc/passwd', '..', 'alfa/../beta', 'alfa/', '/alfa', 'C:\\x', 'alfa\\..\\beta', '.', '', 'ALFA', 'alfa%2f', '__proto__', 'constructor', 'toString']) {
    const t = setup();
    const code = await t.run('get', evil);
    assert.notEqual(code, 0, `aceptó ${JSON.stringify(evil)}`);
    assert.equal(t.calls.length, 0, `${JSON.stringify(evil)} llegó a la red`);
    assert.deepEqual(files(join(t.cwd, '.agent-harness')), [], `${JSON.stringify(evil)} escribió algo`);
  }
});

test('un hash que no cuadra no escribe nada, ni siquiera un fichero a medias', async () => {
  const t = setup({
    respond: async () => ({ ok: true, status: 200, arrayBuffer: async () => Uint8Array.from(Buffer.from('# otro contenido\n')).buffer }),
  });
  assert.equal(await t.run('get', 'alfa'), 4);
  assert.match(t.errText(), /hash|sha256/i);
  assert.deepEqual(files(join(t.cwd, '.agent-harness', 'design-md')), [], 'ni destino ni temporal');
});

test('un hash erróneo no pisa una copia buena que ya estaba', async () => {
  const t = setup();
  await t.run('get', 'alfa');
  const file = join(t.cwd, '.agent-harness', 'design-md', 'alfa.md');
  const before = readFileSync(file);
  writeFileSync(file, Buffer.concat([before, Buffer.from('x')])); // fuerza una nueva descarga
  const bad = { ...t.io, fetchImpl: async () => ({ ok: true, status: 200, arrayBuffer: async () => Uint8Array.from(Buffer.from('basura')).buffer }) };
  assert.equal(await main(['get', 'alfa'], bad), 4);
  assert.ok(readFileSync(file).equals(Buffer.concat([before, Buffer.from('x')])), 'el fichero que había sigue igual');
  assert.deepEqual(files(join(t.cwd, '.agent-harness', 'design-md')), ['alfa.md']);
});

test('sin red: mensaje claro, salida distinta de 0 y nunca un fichero vacío', async () => {
  const t = setup({ respond: async () => { throw new TypeError('fetch failed'); } });
  assert.equal(await t.run('get', 'alfa'), 3);
  assert.match(t.errText(), /sin red|no se pudo/i);
  assert.match(t.errText(), /otras fuentes|sigue/i, 'dice que el flujo sigue sin esta fuente');
  assert.deepEqual(files(join(t.cwd, '.agent-harness', 'design-md')), []);
});

test('GitHub responde 404 o 500: mismo trato que sin red', async () => {
  for (const status of [404, 500]) {
    const t = setup({ respond: async () => ({ ok: false, status, arrayBuffer: async () => new ArrayBuffer(0) }) });
    assert.equal(await t.run('get', 'alfa'), 3);
    assert.match(t.errText(), new RegExp(String(status)));
    assert.deepEqual(files(join(t.cwd, '.agent-harness', 'design-md')), []);
  }
});

test('una respuesta vacía con 200 se rechaza por hash, no se guarda como fichero vacío', async () => {
  const t = setup({ respond: async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(0) }) });
  assert.notEqual(await t.run('get', 'alfa'), 0);
  assert.deepEqual(files(join(t.cwd, '.agent-harness', 'design-md')), []);
});

// ── el índice mismo ─────────────────────────────────────────────────────────

test('un índice corrupto (commit que es una rama, hash corto, slug inseguro) se rechaza antes de pedir nada', async () => {
  const bads = [
    { ...INDEX, commit: 'main' },
    { ...INDEX, entries: [{ ...entry('alfa'), sha256: 'abc' }] },
    { ...INDEX, entries: [{ ...entry('alfa'), slug: '../alfa', path: 'design-md/../alfa/DESIGN.md' }] },
    { ...INDEX, entries: [{ ...entry('alfa'), path: 'otra/ruta/DESIGN.md' }] },
    { ...INDEX, repo: 'no es un repo' },
    { ...INDEX, entries: 'no es una lista' },
  ];
  for (const index of bads) {
    const t = setup({ index });
    assert.equal(await t.run('get', 'alfa'), 5, JSON.stringify(index).slice(0, 80));
    assert.equal(t.calls.length, 0);
    assert.match(t.errText(), /índice/i);
  }
});

test('comando desconocido o sin argumentos: uso y código 1', async () => {
  const t = setup();
  assert.equal(await t.run('borrar'), 1);
  assert.match(t.errText(), /list|get|check/);
  assert.equal(await setup().run(), 1);
  assert.equal(await setup().run('get'), 1, 'get sin slug');
});

// ── la pieza real, de punta a punta, sin red ────────────────────────────────

test('el script real arranca desde la línea de comandos y lee el índice empaquetado', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'design-md-cli-'));
  const r = spawnSync(process.execPath, [SCRIPT, 'list', '--filtro', 'stripe'], { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^stripe\t/m);

  const evil = spawnSync(process.execPath, [SCRIPT, 'get', '../../x'], { cwd, encoding: 'utf8' });
  assert.equal(evil.status, 2, evil.stderr);
  assert.equal(existsSync(join(cwd, '.agent-harness')), false, 'un slug inválido no crea ni la carpeta');
});

test('el índice empaquetado y el script casan: toda marca ofrecida es descargable por get (URL fijada al commit del índice)', async () => {
  const index = JSON.parse(readFileSync(join(ROOT, 'skills', 'design', 'references', 'design-md-index.json'), 'utf8'));
  const cwd = mkdtempSync(join(tmpdir(), 'design-md-real-'));
  mkdirSync(cwd, { recursive: true });
  const urls = [];
  const code = await main(['get', 'stripe'], {
    cwd,
    fetchImpl: async (u) => { urls.push(String(u)); return { ok: false, status: 503, arrayBuffer: async () => new ArrayBuffer(0) }; },
    out: () => {},
    err: () => {},
  });
  assert.equal(code, 3);
  assert.deepEqual(urls, [`https://raw.githubusercontent.com/${index.repo}/${index.commit}/design-md/stripe/DESIGN.md`]);
});
