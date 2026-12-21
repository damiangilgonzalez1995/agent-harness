import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseFrontmatter } from '../scripts/lib/frontmatter.js';
import { DOMAINS } from '../scripts/lib/domains.js';
import { main, findKey, MODEL, ENDPOINT, API_REVISION, inferAspect } from '../skills/nano-banana/scripts/nb3.mjs';

// Issue #66, ticket 11. `nano-banana` llega de las clases como skill propia: genera imagenes, las
// separa en capas y recolorea con Nano Banana 3 desde `scripts/nb3.mjs`. Ninguna prueba de aqui llama
// a la API de Gemini: `main` recibe un `fetch` falso y el entorno entero por parametro. Lo que se
// vigila es lo que no puede fallar nunca: que la clave no salga del entorno ni del `.env`, que la
// peticion lleve el modelo y la cabecera correctos y que una entrada mala no gaste dinero.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'skills', 'nano-banana');
const SCRIPT = join(DIR, 'scripts', 'nb3.mjs');
const KEY = 'AIzaSyFAKE-test-key-0123456789abcdefghij';

const tmp = () => mkdtempSync(join(tmpdir(), 'nb3-'));

/** Cabecera PNG con las dimensiones dadas: lo unico que el script lee de una imagen de entrada. */
function png(w, h) {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}

const IMG = Buffer.from('imagen-falsa').toString('base64');
const answer = (n = 1) => ({
  ok: true,
  status: 200,
  json: async () => ({ steps: [{ type: 'model_output', content: Array.from({ length: n }, () => ({ type: 'image', data: IMG })) }] }),
});

/** Un fetch falso que apunta cada llamada y responde lo que se le diga. */
function fakeFetch(reply = answer()) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return typeof reply === 'function' ? reply(calls.length) : reply;
  };
  fn.calls = calls;
  return fn;
}

/** Ejecuta `main` con todo inyectado y devuelve lo que habria visto la persona. */
async function run(argv, { env = { GEMINI_API_KEY: KEY }, cwd = tmp(), fetchImpl = fakeFetch() } = {}) {
  const out = [];
  const err = [];
  const code = await main(argv, { env, cwd, fetchImpl, out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, out: out.join(''), err: err.join(''), all: out.join('') + err.join(''), fetchImpl, cwd };
}

function* ficheros(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* ficheros(p);
    else yield p;
  }
}

// ---- La skill y su alta en el catalogo -------------------------------------------------------

test('la skill existe, es propia y entra en los perfiles de interfaz', () => {
  assert.ok(existsSync(join(DIR, 'SKILL.md')), 'falta skills/nano-banana/SKILL.md');
  const fm = parseFrontmatter(readFileSync(join(DIR, 'SKILL.md'), 'utf8'));
  assert.equal(fm.name, 'nano-banana');
  assert.equal(fm.origin, 'damiangil');
  assert.deepEqual([...fm.profiles].sort(), ['full', 'ui']);
  assert.ok((fm.tags || []).length >= 1, 'sin tags');
});

test('la descripcion cabe en 350 caracteres y enruta con NOT hacia ai-media, replicate-images y fal', () => {
  const { description } = parseFrontmatter(readFileSync(join(DIR, 'SKILL.md'), 'utf8'));
  assert.ok(description.length <= 350, `descripcion de ${description.length} caracteres`);
  for (const sibling of ['ai-media', 'replicate-images', 'fal']) {
    assert.match(description, new RegExp(`NOT [^.]*\\(that is \`${sibling}\`\\)`), `sin «NOT … (that is \`${sibling}\`)»`);
  }
});

test('esta en un dominio y en el catalogo', () => {
  const dominio = DOMAINS.find((d) => d.ids.includes('nano-banana'));
  assert.ok(dominio, 'nano-banana no esta en domains.js');
  assert.ok(readFileSync(join(ROOT, 'docs', 'catalogo.md'), 'utf8').includes('(../skills/nano-banana/)'));
});

test('el SKILL.md nombra el mismo modelo y endpoint que usa el script, y la fecha en que se comprobaron', () => {
  const body = readFileSync(join(DIR, 'SKILL.md'), 'utf8');
  assert.equal(MODEL, 'gemini-nano-banana-3');
  assert.equal(ENDPOINT, 'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.ok(body.includes(MODEL), 'el SKILL.md no nombra el modelo');
  assert.ok(body.includes('/v1beta/interactions'), 'el SKILL.md no nombra el endpoint');
  assert.match(body, /comprobad[oa]s? (el )?20\d\d-\d\d-\d\d/i, 'sin la fecha de la comprobacion contra la documentacion');
});

test('ni rastro del origen: otra skill, rutas personales, alumnos ni claves', () => {
  const malos = [
    [new RegExp(['scroll', 'craft'].join('-?'), 'i'), 'la skill de otro autor'],
    [/kie\.ai/i, 'el generador de la otra skill'],
    [/clases-comunidad|skills-para-alumnos/i, 'el repo de origen'],
    [/[A-Za-z]:[\\/]Users[\\/]/, 'ruta personal de Windows'],
    [/\/Users\/[a-z]/i, 'ruta personal de macOS'],
    [/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|r8_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}/, 'una clave'],
    [/GEMINI_API_KEY[ \t]*=[ \t]*[^\s.<]+/, 'una clave asignada'],
  ];
  const hallazgos = [];
  for (const file of ficheros(DIR)) {
    const text = readFileSync(file, 'utf8');
    const rel = relative(DIR, file).replaceAll('\\', '/');
    for (const [re, que] of malos) {
      // El SKILL.md puede enseñar la linea del .env con un valor de relleno entre <>.
      if (re.test(text)) hallazgos.push(`${rel}: ${que}`);
    }
  }
  assert.deepEqual(hallazgos, []);
});

// ---- La clave -------------------------------------------------------------------------------

test('sin GEMINI_API_KEY el script sale con codigo distinto de 0, nombra la variable y dice donde ponerla', () => {
  const cwd = tmp();
  const env = { ...process.env };
  delete env.GEMINI_API_KEY;
  const r = spawnSync(process.execPath, [SCRIPT, 'gen', 'un reloj', join(cwd, 'x.png')], { cwd, env, encoding: 'utf8' });
  assert.notEqual(r.status, 0, 'sin clave no puede salir con 0');
  assert.match(r.stderr, /GEMINI_API_KEY/);
  assert.match(r.stderr, /\.env/);
  assert.ok(!existsSync(join(cwd, 'x.png')), 'no escribe nada sin clave');
});

test('sin clave no llega a llamar a la red', async () => {
  const f = fakeFetch();
  const r = await run(['gen', 'un reloj', 'x.png'], { env: {}, fetchImpl: f });
  assert.equal(r.code, 2);
  assert.equal(f.calls.length, 0);
  assert.match(r.err, /GEMINI_API_KEY/);
});

test('findKey: entorno primero, luego .env del proyecto y de las carpetas padre hasta la raiz del repo', () => {
  const root = tmp();
  mkdirSync(join(root, '.git'));
  mkdirSync(join(root, 'web', 'src'), { recursive: true });
  writeFileSync(join(root, '.env'), '# clave\nOTRA=1\nexport GEMINI_API_KEY="de-la-raiz"\n');
  assert.equal(findKey({ env: {}, cwd: join(root, 'web', 'src') }), 'de-la-raiz');
  assert.equal(findKey({ env: { GEMINI_API_KEY: 'del-entorno' }, cwd: join(root, 'web') }), 'del-entorno');
  writeFileSync(join(root, 'web', '.env'), "GEMINI_API_KEY='mas-cerca'\n");
  assert.equal(findKey({ env: {}, cwd: join(root, 'web', 'src') }), 'mas-cerca');
});

test('findKey: no sube mas alla de la raiz del repo, ignora el relleno y las claves vacias', () => {
  const fuera = tmp();
  writeFileSync(join(fuera, '.env'), 'GEMINI_API_KEY=de-fuera-del-repo\n');
  const repo = join(fuera, 'proyecto');
  mkdirSync(join(repo, '.git'), { recursive: true });
  assert.equal(findKey({ env: {}, cwd: repo }), null, 'un .env por encima de la raiz del repo no es del proyecto');
  writeFileSync(join(repo, '.env'), 'GEMINI_API_KEY=pega-aqui-tu-clave\n');
  assert.equal(findKey({ env: {}, cwd: repo }), null, 'el relleno de una plantilla no es una clave');
  assert.equal(findKey({ env: { GEMINI_API_KEY: '   ' }, cwd: repo }), null, 'una variable vacia no es una clave');
});

// ---- La peticion ----------------------------------------------------------------------------

test('gen: modelo y endpoint correctos, la clave solo va en la cabecera y nunca en la salida', async () => {
  const cwd = tmp();
  const f = fakeFetch();
  const r = await run(['gen', 'a watch over the ocean', 'assets/reloj.png', '--ar', '3:2', '--size', '1K'], { cwd, fetchImpl: f });
  assert.equal(r.code, 0, r.all);
  assert.equal(f.calls.length, 1);
  const [{ url, init, body }] = f.calls;
  assert.equal(url, ENDPOINT);
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['x-goog-api-key'], KEY);
  assert.equal(init.headers['Api-Revision'], API_REVISION);
  assert.equal(body.model, 'gemini-nano-banana-3');
  assert.deepEqual(body.input, [{ type: 'text', text: 'a watch over the ocean' }]);
  assert.deepEqual(body.response_format, { type: 'image', aspect_ratio: '3:2', image_size: '1K', mime_type: 'image/png' });
  assert.ok(!JSON.stringify(body).includes(KEY), 'la clave no va en el cuerpo');
  assert.ok(!url.includes(KEY), 'la clave no va en la URL');
  assert.ok(!r.all.includes(KEY), 'la clave no sale por pantalla');
  assert.deepEqual(readFileSync(join(cwd, 'assets', 'reloj.png')), Buffer.from('imagen-falsa'));
  assert.match(r.out, /ok/);
});

test('gen --transparent pide fondo transparente en la respuesta', async () => {
  const f = fakeFetch();
  const r = await run(['gen', 'a watch', 'reloj.png', '--transparent'], { fetchImpl: f });
  assert.equal(r.code, 0, r.all);
  assert.equal(f.calls[0].body.response_format.background, 'transparent');
});

test('antes de llamar dice el coste orientativo por pantalla (sin la clave)', async () => {
  const r = await run(['gen', 'a watch', 'reloj.png', '--size', '2K']);
  assert.match(r.err, /0[.,]05/);
  assert.match(r.err, /2K/);
});

test('layers: manda la imagen y el texto, escribe layer-0..N y toma la proporcion de la imagen', async () => {
  const cwd = tmp();
  writeFileSync(join(cwd, 'foto.png'), png(1000, 1500));
  const f = fakeFetch(answer(4));
  const r = await run(['layers', 'foto.png', 'capas', '--n', '3'], { cwd, fetchImpl: f });
  assert.equal(r.code, 0, r.all);
  const { body } = f.calls[0];
  assert.equal(body.model, MODEL);
  assert.equal(body.input[0].type, 'image');
  assert.equal(body.input[0].mime_type, 'image/png');
  assert.equal(body.input[0].data, readFileSync(join(cwd, 'foto.png')).toString('base64'));
  assert.equal(body.input[1].type, 'text');
  assert.match(body.input[1].text, /3 separate/);
  assert.equal(body.response_format.aspect_ratio, '2:3', 'una foto vertical no se estira a 16:9');
  assert.deepEqual(readdirSync(join(cwd, 'capas')).sort(), ['layer-0.png', 'layer-1.png', 'layer-2.png', 'layer-3.png']);
  assert.ok(!r.all.includes(KEY));
});

test('edit: manda la capa y el cambio, y con --transparent mantiene el recorte', async () => {
  const cwd = tmp();
  writeFileSync(join(cwd, 'capa.png'), png(1600, 900));
  const f = fakeFetch();
  const r = await run(['edit', 'capa.png', 'Recolor only the strap to red.', 'rojo.png', '--transparent'], { cwd, fetchImpl: f });
  assert.equal(r.code, 0, r.all);
  const { body } = f.calls[0];
  assert.equal(body.input[1].text, 'Recolor only the strap to red.');
  assert.equal(body.response_format.background, 'transparent');
  assert.equal(body.response_format.aspect_ratio, '16:9');
  assert.ok(existsSync(join(cwd, 'rojo.png')));
});

test('inferAspect elige la proporcion admitida mas cercana y sirve 16:9 si no sabe', () => {
  assert.equal(inferAspect(png(1920, 1080)), '16:9');
  assert.equal(inferAspect(png(1024, 1024)), '1:1');
  assert.equal(inferAspect(png(900, 1600)), '9:16');
  assert.equal(inferAspect(png(2100, 900)), '21:9');
  assert.equal(inferAspect(Buffer.from('no es un png')), '16:9');
});

// ---- Una entrada mala no gasta dinero ----------------------------------------------------------

test('tamaño, proporcion, numero de capas, extension y ficheros inexistentes se rechazan antes de llamar a la red', async () => {
  const cwd = tmp();
  writeFileSync(join(cwd, 'foto.png'), png(100, 100));
  const casos = [
    [['gen', 'x', 'a.png', '--size', '16K'], /--size/],
    [['gen', 'x', 'a.png', '--ar', '7:5'], /--ar/],
    [['gen', 'x', 'a.jpg'], /\.png/],
    [['gen', 'x'], /uso|Uso/],
    [['gen', '', 'a.png'], /prompt/i],
    [['layers', 'foto.png', 'capas', '--n', '1'], /--n/],
    [['layers', 'foto.png', 'capas', '--n', '12'], /--n/],
    [['layers', 'no-existe.png', 'capas'], /no-existe\.png/],
    [['edit', 'no-existe.png', 'cambia', 'o.png'], /no-existe\.png/],
    [['frobnicar'], /uso|Uso/],
  ];
  for (const [argv, patron] of casos) {
    const f = fakeFetch();
    const r = await run(argv, { cwd, fetchImpl: f });
    assert.equal(r.code, 1, `${argv.join(' ')} → ${r.code}`);
    assert.match(r.err, patron, argv.join(' '));
    assert.equal(f.calls.length, 0, `${argv.join(' ')} no debia llamar a la red`);
  }
});

// ---- Errores de la API ------------------------------------------------------------------------

test('un error de la API que repite la clave sale sin ella y con la pista del codigo', async () => {
  const f = fakeFetch({ ok: false, status: 400, json: async () => ({ error: { message: `API key not valid: ${KEY}` } }) });
  const r = await run(['gen', 'x', 'a.png'], { fetchImpl: f });
  assert.equal(r.code, 3);
  assert.ok(!r.all.includes(KEY), 'la clave se filtro en el mensaje de error');
  assert.match(r.err, /HTTP 400/);
  assert.match(r.err, /GEMINI_API_KEY/, 'una clave invalida manda a revisar el .env');
});

test('HTTP 402 dice que falta saldo de prepago y no reintenta', async () => {
  const f = fakeFetch({ ok: false, status: 402, json: async () => ({ error: { message: 'billing' } }) });
  const r = await run(['gen', 'x', 'a.png'], { fetchImpl: f });
  assert.equal(r.code, 3);
  assert.match(r.err, /saldo/i);
  assert.equal(f.calls.length, 1, 'no se reintenta una peticion sin saldo');
});

test('una respuesta sin imagen no escribe nada y sale con codigo distinto de 0', async () => {
  const cwd = tmp();
  const f = fakeFetch({ ok: true, status: 200, json: async () => ({ steps: [] }) });
  const r = await run(['gen', 'x', 'a.png'], { cwd, fetchImpl: f });
  assert.equal(r.code, 4);
  assert.ok(!existsSync(join(cwd, 'a.png')));
  assert.ok(!r.all.includes(KEY));
});

test('un fallo de red sale con codigo distinto de 0 y sin la clave', async () => {
  const f = async () => { throw new Error(`connect ECONNREFUSED while sending ${KEY}`); };
  f.calls = [];
  const r = await run(['gen', 'x', 'a.png'], { fetchImpl: f });
  assert.equal(r.code, 3);
  assert.ok(!r.all.includes(KEY));
});

test('el script no escribe la clave en ningun fichero', async () => {
  const cwd = tmp();
  await run(['gen', 'x', 'assets/a.png'], { cwd });
  for (const file of ficheros(cwd)) {
    assert.ok(!readFileSync(file).includes(KEY), `${relative(cwd, file)} contiene la clave`);
  }
});
