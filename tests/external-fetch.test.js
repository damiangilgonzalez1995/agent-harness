import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchExternalSkill, externalFileUrl } from '../scripts/lib/external.js';

// Ningún test de este fichero toca la red: `fetchImpl` es siempre un doble. Lo que se prueba es el
// contrato del descargador, que es la única barrera entre texto de terceros y el agente que lo obedece.

const SHA = '0123456789abcdef0123456789abcdef01234567';
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

const FILES = {
  'SKILL.md': '---\nname: ejemplo\ndescription: skill de prueba\n---\n# Ejemplo\n',
  'references/guia.md': '# Guía\nSegundo fichero, en una subcarpeta.\n',
};

const entryFor = (files = FILES, over = {}) => ({
  id: 'ejemplo',
  repo: 'acme/skills',
  commit: SHA,
  path: 'skills/ejemplo',
  license: 'MIT',
  description: 'Skill de prueba solo para los tests del descargador.',
  files: Object.entries(files).map(([path, body]) => ({ path, sha256: sha256(body) })),
  ...over,
});

const urlOf = (file, entry = entryFor()) => `https://raw.githubusercontent.com/${entry.repo}/${entry.commit}/${entry.path}/${file}`;

// Servidor de mentira: url → cuerpo (string), { status } o una función. Apunta cada llamada.
function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const route = routes[url];
    if (route === undefined) return new Response('not found', { status: 404 });
    if (typeof route === 'function') return route(url, init);
    if (typeof route === 'object' && !(route instanceof Uint8Array)) return new Response(route.body ?? '', { status: route.status, headers: route.headers });
    return new Response(route, { status: 200 });
  };
  impl.calls = calls;
  return impl;
}

const okRoutes = (files = FILES, entry = entryFor(files)) => Object.fromEntries(Object.entries(files).map(([f, body]) => [urlOf(f, entry), body]));

function sandbox() {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-external-fetch-'));
  return { root, dest: join(root, '.agent-harness', 'skills', 'ejemplo') };
}

const leftovers = (root) => {
  // Cualquier cosa en .agent-harness/skills que no sea la propia skill es una carpeta temporal que se quedó.
  const dir = join(root, '.agent-harness', 'skills');
  return existsSync(dir) ? readdirSync(dir).filter((n) => n !== 'ejemplo') : [];
};

test('con todos los hashes bien se escriben los ficheros con el contenido exacto', async () => {
  const { root, dest } = sandbox();
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: fakeFetch(okRoutes()) });
  assert.equal(r.ok, true, r.reason);
  assert.equal(readFileSync(join(dest, 'SKILL.md'), 'utf8'), FILES['SKILL.md']);
  assert.equal(readFileSync(join(dest, 'references', 'guia.md'), 'utf8'), FILES['references/guia.md']);
  assert.deepEqual(readdirSync(dest).sort(), ['SKILL.md', 'references']);
  assert.deepEqual(leftovers(root), [], 'no se queda ninguna carpeta temporal');
});

test('un solo hash que no cuadra: nada escrito, ok false y el motivo nombra el fichero', async () => {
  const { root, dest } = sandbox();
  const routes = okRoutes();
  routes[urlOf('references/guia.md')] = '# Guía ALTERADA en tránsito\n';
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: fakeFetch(routes) });
  assert.equal(r.ok, false);
  assert.match(r.reason, /references\/guia\.md/);
  assert.match(r.reason, /sha256|hash/i);
  assert.equal(existsSync(dest), false, 'dest no existe: ni siquiera el SKILL.md que sí cuadraba');
  assert.deepEqual(leftovers(root), []);
});

test('un solo byte de diferencia en el contenido basta para rechazarlo', async () => {
  const { dest } = sandbox();
  const entry = entryFor();
  const routes = okRoutes();
  routes[urlOf('SKILL.md')] = `${FILES['SKILL.md']} `; // un espacio de más
  const r = await fetchExternalSkill({ entry, dest, fetchImpl: fakeFetch(routes) });
  assert.equal(r.ok, false);
  assert.equal(existsSync(dest), false);
});

test('un 404 en un fichero: nada escrito y el motivo lleva el código', async () => {
  const { root, dest } = sandbox();
  const routes = okRoutes();
  delete routes[urlOf('references/guia.md')];
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: fakeFetch(routes) });
  assert.equal(r.ok, false);
  assert.match(r.reason, /404/);
  assert.match(r.reason, /references\/guia\.md/);
  assert.equal(existsSync(dest), false);
  assert.deepEqual(leftovers(root), []);
});

test('cualquier HTTP que no sea 200 es un fallo, también un 304 o un 500', async () => {
  for (const status of [301, 304, 403, 429, 500, 503]) {
    const { dest } = sandbox();
    const routes = okRoutes();
    routes[urlOf('SKILL.md')] = { status, body: FILES['SKILL.md'] };
    const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: fakeFetch(routes) });
    assert.equal(r.ok, false, `HTTP ${status} no puede dar por buena la descarga`);
    assert.equal(existsSync(dest), false);
  }
});

test('un fetchImpl que lanza no produce una excepción: ok false con un motivo legible', async () => {
  const { dest } = sandbox();
  const boom = async () => { throw new TypeError('fetch failed'); };
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: boom });
  assert.equal(r.ok, false);
  assert.match(r.reason, /fetch failed|red|network/i);
  assert.equal(existsSync(dest), false);
});

test('la URL lleva el SHA fijado y nunca una rama', async () => {
  const { dest } = sandbox();
  const fetchImpl = fakeFetch(okRoutes());
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(fetchImpl.calls.map((c) => c.url).sort(), [urlOf('SKILL.md'), urlOf('references/guia.md')].sort());
  for (const { url } of fetchImpl.calls) {
    assert.match(url, new RegExp(`^https://raw\\.githubusercontent\\.com/acme/skills/${SHA}/skills/ejemplo/`));
    assert.doesNotMatch(url, /\/(main|master|HEAD)\//);
  }
});

test('una skill en la raíz del repo no deja una barra doble en la URL', () => {
  const entry = entryFor({ 'SKILL.md': 'x' }, { path: '' });
  assert.equal(externalFileUrl(entry, 'SKILL.md'), `https://raw.githubusercontent.com/acme/skills/${SHA}/SKILL.md`);
});

test('los segmentos de la ruta se codifican: un nombre con caracteres raros no cambia la URL', () => {
  const entry = entryFor({ 'a b.md': 'x' });
  assert.equal(externalFileUrl(entry, 'a b.md'), `https://raw.githubusercontent.com/acme/skills/${SHA}/skills/ejemplo/a%20b.md`);
});

test('un fichero por encima del límite de tamaño se rechaza, por cuerpo y por cabecera', async () => {
  const big = 'x'.repeat(2048);
  const files = { 'SKILL.md': big };
  const entry = entryFor(files);
  // Por cuerpo
  {
    const { dest } = sandbox();
    const r = await fetchExternalSkill({ entry, dest, fetchImpl: fakeFetch(okRoutes(files, entry)), maxBytes: 1024 });
    assert.equal(r.ok, false);
    assert.match(r.reason, /grande|tamaño|límite|size/i);
    assert.equal(existsSync(dest), false);
  }
  // Por Content-Length: ni siquiera se lee el cuerpo
  {
    const { dest } = sandbox();
    const small = entryFor({ 'SKILL.md': 'pequeño' });
    let bodyRead = false;
    const route = () => {
      const res = new Response('pequeño', { status: 200, headers: { 'content-length': '999999999' } });
      const read = res.arrayBuffer.bind(res);
      res.arrayBuffer = () => { bodyRead = true; return read(); };
      Object.defineProperty(res, 'body', { get() { bodyRead = true; return null; } });
      return res;
    };
    const r = await fetchExternalSkill({ entry: small, dest, fetchImpl: fakeFetch({ [urlOf('SKILL.md', small)]: route }) });
    assert.equal(r.ok, false);
    assert.equal(bodyRead, false, 'con una cabecera que ya pasa del límite no se lee el cuerpo');
  }
});

test('por defecto el límite es 1 MiB', async () => {
  const { dest } = sandbox();
  const body = 'y'.repeat(1024 * 1024 + 1);
  const files = { 'SKILL.md': body };
  const entry = entryFor(files);
  const r = await fetchExternalSkill({ entry, dest, fetchImpl: fakeFetch(okRoutes(files, entry)) });
  assert.equal(r.ok, false);
  const exact = 'z'.repeat(1024 * 1024);
  const filesOk = { 'SKILL.md': exact };
  const entryOk = entryFor(filesOk);
  const ok = await fetchExternalSkill({ entry: entryOk, dest: join(sandbox().root, 'otra'), fetchImpl: fakeFetch(okRoutes(filesOk, entryOk)) });
  assert.equal(ok.ok, true, ok.reason);
});

test('un fetch que no responde se corta por tiempo y no deja nada', async () => {
  const { root, dest } = sandbox();
  const hang = (url, init) => new Promise((_, reject) => {
    init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
  });
  const routes = okRoutes();
  routes[urlOf('references/guia.md')] = hang;
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: fakeFetch(routes), timeoutMs: 30 });
  assert.equal(r.ok, false);
  assert.match(r.reason, /tiempo|timeout|agot/i);
  assert.equal(existsSync(dest), false);
  assert.deepEqual(leftovers(root), []);
});

test('revalida en ejecución que el commit es un SHA: con una rama no llama a fetch', async () => {
  for (const commit of ['main', 'v1.0.0', 'HEAD', SHA.slice(0, 7), SHA.toUpperCase()]) {
    const { dest } = sandbox();
    const fetchImpl = fakeFetch(okRoutes());
    const r = await fetchExternalSkill({ entry: entryFor(FILES, { commit }), dest, fetchImpl });
    assert.equal(r.ok, false, `commit "${commit}"`);
    assert.match(r.reason, /commit/);
    assert.equal(fetchImpl.calls.length, 0, 'ni una petición con un commit que no es un SHA');
    assert.equal(existsSync(dest), false);
  }
});

test('revalida en ejecución las rutas: nada escapa de dest ni se pide por red', async () => {
  const malas = ['../fuera.md', 'a/../../fuera.md', '/abs.md', 'C:/abs.md', 'a\\b.md', 'a//b.md', './x.md', '', '..'];
  for (const path of malas) {
    const { root, dest } = sandbox();
    const entry = { ...entryFor(), files: [{ path: 'SKILL.md', sha256: sha256(FILES['SKILL.md']) }, { path, sha256: sha256('x') }] };
    const fetchImpl = fakeFetch({ ...okRoutes(), [`https://raw.githubusercontent.com/acme/skills/${SHA}/skills/ejemplo/${path}`]: 'x' });
    const r = await fetchExternalSkill({ entry, dest, fetchImpl });
    assert.equal(r.ok, false, `ruta "${path}" tiene que rechazarse`);
    assert.equal(fetchImpl.calls.length, 0, `con la ruta "${path}" no se llama a fetch`);
    assert.equal(existsSync(join(root, '.agent-harness', 'fuera.md')), false);
    assert.equal(existsSync(dest), false);
  }
});

test('revalida repo y path del entry: nada de URLs raras', async () => {
  for (const over of [{ repo: 'acme' }, { repo: 'acme/skills/extra' }, { repo: 'a b/c' }, { repo: '../..' }, { repo: 'acme/..' }, { path: '../x' }, { path: 'a\\b' }]) {
    const { dest } = sandbox();
    const fetchImpl = fakeFetch({});
    const r = await fetchExternalSkill({ entry: entryFor(FILES, over), dest, fetchImpl });
    assert.equal(r.ok, false, JSON.stringify(over));
    assert.equal(fetchImpl.calls.length, 0);
  }
});

test('revalida el id: un id con ruta no llega a ningún sitio', async () => {
  for (const id of ['../x', 'a/b', 'A', '', undefined]) {
    const { dest } = sandbox();
    const fetchImpl = fakeFetch(okRoutes());
    const r = await fetchExternalSkill({ entry: entryFor(FILES, { id }), dest, fetchImpl });
    assert.equal(r.ok, false, JSON.stringify(id));
    assert.equal(fetchImpl.calls.length, 0);
  }
});

test('una entrada sin SKILL.md no es una skill: se rechaza antes de descargar', async () => {
  const { dest } = sandbox();
  const files = { 'README.md': 'x' };
  const fetchImpl = fakeFetch(okRoutes(files, entryFor(files)));
  const r = await fetchExternalSkill({ entry: entryFor(files), dest, fetchImpl });
  assert.equal(r.ok, false);
  assert.match(r.reason, /SKILL\.md/);
  assert.equal(fetchImpl.calls.length, 0);
});

test('nunca lanza, aunque la entrada o el destino sean basura', async () => {
  for (const entry of [null, undefined, {}, { files: 'no' }, { ...entryFor(), files: null }]) {
    const r = await fetchExternalSkill({ entry, dest: join(sandbox().root, 'x'), fetchImpl: fakeFetch({}) });
    assert.equal(r.ok, false);
    assert.equal(typeof r.reason, 'string');
  }
  const r = await fetchExternalSkill({ entry: entryFor(), dest: undefined, fetchImpl: fakeFetch(okRoutes()) });
  assert.equal(r.ok, false);
});

test('si no se puede escribir en el destino, ok false y no queda nada a medias', async () => {
  const { root } = sandbox();
  // El padre del destino es un FICHERO: crear la carpeta temporal tiene que fallar.
  const blocker = join(root, 'bloqueo');
  writeFileSync(blocker, 'soy un fichero');
  const r = await fetchExternalSkill({ entry: entryFor(), dest: join(blocker, 'ejemplo'), fetchImpl: fakeFetch(okRoutes()) });
  assert.equal(r.ok, false);
  assert.equal(readFileSync(blocker, 'utf8'), 'soy un fichero');
});

test('una versión anterior se sustituye entera cuando la nueva cuadra', async () => {
  const { dest } = sandbox();
  mkdirSync(join(dest, 'viejo'), { recursive: true });
  writeFileSync(join(dest, 'viejo', 'resto.md'), 'de la versión anterior');
  writeFileSync(join(dest, 'SKILL.md'), 'versión anterior');
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: fakeFetch(okRoutes()) });
  assert.equal(r.ok, true, r.reason);
  assert.equal(readFileSync(join(dest, 'SKILL.md'), 'utf8'), FILES['SKILL.md']);
  assert.equal(existsSync(join(dest, 'viejo')), false, 'no se mezcla con lo que había');
});

test('si la nueva no cuadra, la versión anterior verificada se queda como estaba', async () => {
  const { root, dest } = sandbox();
  mkdirSync(dest, { recursive: true });
  writeFileSync(join(dest, 'SKILL.md'), 'versión anterior');
  const routes = okRoutes();
  routes[urlOf('SKILL.md')] = 'otra cosa';
  const r = await fetchExternalSkill({ entry: entryFor(), dest, fetchImpl: fakeFetch(routes) });
  assert.equal(r.ok, false);
  assert.equal(readFileSync(join(dest, 'SKILL.md'), 'utf8'), 'versión anterior');
  assert.deepEqual(leftovers(root), []);
});

// Un `fetch` mínimo (o un doble) puede no exponer `body` como flujo: el límite y el hash valen igual.
test('una respuesta sin flujo, solo con arrayBuffer, también se limita y se verifica', async () => {
  const plain = (body) => ({
    status: 200,
    headers: { get: () => null },
    arrayBuffer: async () => new TextEncoder().encode(body).buffer,
  });
  const { dest } = sandbox();
  const ok = await fetchExternalSkill({
    entry: entryFor({ 'SKILL.md': FILES['SKILL.md'] }), dest, fetchImpl: async () => plain(FILES['SKILL.md']),
  });
  assert.equal(ok.ok, true, ok.reason);
  const big = 'x'.repeat(2048);
  const huge = await fetchExternalSkill({
    entry: entryFor({ 'SKILL.md': big }), dest: join(sandbox().root, 'otra'), fetchImpl: async () => plain(big), maxBytes: 1024,
  });
  assert.equal(huge.ok, false);
  assert.match(huge.reason, /límite/);
});

// Revisión de seguridad de la PR #83: en Windows y macOS 'SKILL.md' y 'skill.md' son el mismo fichero,
// así que el segundo pisaría al primero y lo instalado no sería lo que se verificó con ese nombre.
test('rechaza dos ficheros cuyo nombre solo cambia en mayúsculas o en la forma Unicode', async () => {
  for (const twin of ['skill.md', 'SKILL.MD']) {
    const files = { 'SKILL.md': FILES['SKILL.md'], [twin]: 'otro texto\n' };
    const { root, dest } = sandbox();
    const r = await fetchExternalSkill({ entry: entryFor(files), dest, fetchImpl: fakeFetch(okRoutes(files)) });
    assert.equal(r.ok, false, `${twin} tendría que chocar con SKILL.md`);
    assert.match(r.reason, /repetido/);
    assert.equal(existsSync(dest), false);
    assert.deepEqual(leftovers(root), []);
  }
  const nfc = 'gui\u00e1.md';
  const nfd = 'guia\u0301.md';
  const files = { 'SKILL.md': FILES['SKILL.md'], [nfc]: 'a\n', [nfd]: 'b\n' };
  const { dest } = sandbox();
  const r = await fetchExternalSkill({ entry: entryFor(files), dest, fetchImpl: fakeFetch(okRoutes(files)) });
  assert.equal(r.ok, false);
});
