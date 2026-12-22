import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinExternal, unifiedDiff } from '../scripts/external-pin.js';

// El script de mantenedor es la única puerta por la que entra una skill de terceros al catálogo. Todos los
// tests usan una «GitHub» de mentira (`fetchImpl`): ninguno toca la red.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHA_1 = '1'.repeat(40);
const SHA_2 = '2'.repeat(40);
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

const LICENSE = 'MIT License\n\nCopyright (c) 2026 Acme\n\nPermission is hereby granted, free of charge...\n';

// Un repo de mentira: commit → { ruta: contenido }.
const REPO = {
  [SHA_1]: {
    'LICENSE': LICENSE,
    'README.md': 'raíz del repo, no es de la skill',
    'skills/ejemplo/SKILL.md': '---\nname: ejemplo\n---\n# Ejemplo\nPrimera línea.\nSegunda línea.\n',
    'skills/ejemplo/references/guia.md': '# Guía\nversión uno\n',
    'skills/otra/SKILL.md': 'otra skill, no es la nuestra',
  },
  [SHA_2]: {
    'LICENSE': LICENSE,
    'skills/ejemplo/SKILL.md': '---\nname: ejemplo\n---\n# Ejemplo\nPrimera línea.\nSegunda línea CAMBIADA.\n',
    'skills/ejemplo/scripts/nuevo.md': 'fichero nuevo en este commit\n',
  },
};

function fakeGithub(repo = REPO, { failRaw = null, failTree = false, truncated = false, extraTree = [] } = {}) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const api = /^https:\/\/api\.github\.com\/repos\/acme\/skills\/git\/trees\/([0-9a-f]{40})\?recursive=1$/.exec(url);
    if (api) {
      if (failTree) return new Response('{"message":"Not Found"}', { status: 404 });
      const files = repo[api[1]];
      if (!files) return new Response('{"message":"Not Found"}', { status: 404 });
      const tree = [
        ...Object.keys(files).flatMap((p) => {
          const dirs = p.split('/').slice(0, -1).map((_, i, a) => ({ path: a.slice(0, i + 1).join('/'), type: 'tree' }));
          return [...dirs, { path: p, type: 'blob', size: files[p].length }];
        }),
        ...extraTree,
      ];
      return new Response(JSON.stringify({ sha: api[1], tree, truncated }), { status: 200 });
    }
    const raw = /^https:\/\/raw\.githubusercontent\.com\/acme\/skills\/([0-9a-f]{40})\/(.+)$/.exec(url);
    if (raw) {
      const path = decodeURIComponent(raw[2]);
      if (failRaw && path.endsWith(failRaw)) return new Response('boom', { status: 500 });
      const body = repo[raw[1]]?.[path];
      return body === undefined ? new Response('no', { status: 404 }) : new Response(body, { status: 200 });
    }
    return new Response('?', { status: 400 });
  };
  impl.calls = calls;
  return impl;
}

function catalogFile(entries = []) {
  const file = join(mkdtempSync(join(tmpdir(), 'agent-harness-external-pin-')), 'skills.json');
  writeFileSync(file, `${JSON.stringify(entries, null, 2)}\n`);
  return file;
}
const readCatalog = (file) => JSON.parse(readFileSync(file, 'utf8'));

const NEW = {
  id: 'ejemplo-externa', repo: 'acme/skills', path: 'skills/ejemplo', license: 'MIT',
  description: 'Skill externa de prueba para el script de mantenedor.', tags: ['prueba'],
};
const pin = (over = {}) => pinExternal({ ...NEW, commit: SHA_1, file: over.file, fetchImpl: fakeGithub(), skillIds: ['fastapi'], ...over });

test('una rama o un tag se rechaza sin tocar la red ni escribir', async () => {
  for (const commit of ['main', 'v1.0.0', 'HEAD', '1'.repeat(7), '1'.repeat(39), '1'.repeat(41), 'G'.repeat(40)]) {
    const file = catalogFile();
    const before = readFileSync(file, 'utf8');
    const fetchImpl = fakeGithub();
    const r = await pin({ commit, file, fetchImpl });
    assert.equal(r.ok, false, `commit "${commit}"`);
    assert.match(r.reason, /SHA|40/);
    assert.equal(fetchImpl.calls.length, 0, 'ni una petición');
    assert.equal(readFileSync(file, 'utf8'), before);
  }
});

test('una entrada nueva con dos ficheros lleva los dos hashes correctos y solo los de su carpeta', async () => {
  const file = catalogFile();
  const r = await pin({ file });
  assert.equal(r.ok, true, r.reason);
  const [entry] = readCatalog(file);
  assert.equal(entry.id, 'ejemplo-externa');
  assert.equal(entry.repo, 'acme/skills');
  assert.equal(entry.commit, SHA_1);
  assert.equal(entry.path, 'skills/ejemplo');
  assert.equal(entry.license, 'MIT');
  assert.deepEqual(entry.files, [
    { path: 'SKILL.md', sha256: sha256(REPO[SHA_1]['skills/ejemplo/SKILL.md']) },
    { path: 'references/guia.md', sha256: sha256(REPO[SHA_1]['skills/ejemplo/references/guia.md']) },
  ]);
  assert.ok(!JSON.stringify(entry).includes('otra'), 'nada de la skill de al lado');
  assert.ok(!JSON.stringify(entry).includes('README'), 'nada de la raíz del repo');
});

test('la URL que se baja lleva el SHA, y la API se pide por el SHA', async () => {
  const file = catalogFile();
  const fetchImpl = fakeGithub();
  await pin({ file, fetchImpl });
  const urls = fetchImpl.calls.map((c) => c.url);
  assert.ok(urls.includes(`https://api.github.com/repos/acme/skills/git/trees/${SHA_1}?recursive=1`));
  assert.ok(urls.includes(`https://raw.githubusercontent.com/acme/skills/${SHA_1}/skills/ejemplo/SKILL.md`));
  assert.ok(urls.every((u) => !/\/(main|master|HEAD)\b/.test(u)));
});

test('enseña la licencia que hay en la raíz del repo en ese commit, para comprobarla a mano', async () => {
  const file = catalogFile();
  const r = await pin({ file });
  const text = r.report.join('\n');
  assert.match(text, /LICENSE/);
  assert.match(text, /MIT License/);
  assert.match(text, /Copyright \(c\) 2026 Acme/);
  assert.match(text, /licencia declarada.*MIT/i);
});

test('si el repo no tiene fichero de licencia en la raíz, lo dice en voz alta', async () => {
  const sinLicencia = { [SHA_1]: Object.fromEntries(Object.entries(REPO[SHA_1]).filter(([p]) => p !== 'LICENSE')) };
  const file = catalogFile();
  const r = await pin({ file, fetchImpl: fakeGithub(sinLicencia) });
  assert.equal(r.ok, true, 'es un aviso, no un bloqueo: la decisión es de quien revisa');
  assert.match(r.report.join('\n'), /no hay fichero de licencia/i);
});

test('un fallo de red a mitad de la descarga no cambia external/skills.json', async () => {
  const existing = [{
    id: 'otra-externa', repo: 'acme/skills', commit: SHA_1, path: 'skills/otra', license: 'MIT',
    description: 'Otra entrada que ya estaba y no se puede tocar.', files: [{ path: 'SKILL.md', sha256: sha256('x') }],
  }];
  const file = catalogFile(existing);
  const before = readFileSync(file, 'utf8');
  const r = await pin({ file, fetchImpl: fakeGithub(REPO, { failRaw: 'references/guia.md' }) });
  assert.equal(r.ok, false);
  assert.match(r.reason, /references\/guia\.md/);
  assert.equal(readFileSync(file, 'utf8'), before, 'ni un byte distinto');
});

test('si la API no responde (404, truncada, lanza) no se escribe nada', async () => {
  for (const fetchImpl of [
    fakeGithub(REPO, { failTree: true }),
    fakeGithub(REPO, { truncated: true }),
    async () => { throw new TypeError('fetch failed'); },
  ]) {
    const file = catalogFile();
    const before = readFileSync(file, 'utf8');
    const r = await pin({ file, fetchImpl });
    assert.equal(r.ok, false);
    assert.equal(typeof r.reason, 'string');
    assert.equal(readFileSync(file, 'utf8'), before);
  }
});

test('una carpeta que no existe en ese commit no escribe nada', async () => {
  const file = catalogFile();
  const r = await pin({ file, path: 'skills/no-existe' });
  assert.equal(r.ok, false);
  assert.match(r.reason, /no-existe/);
  assert.deepEqual(readCatalog(file), []);
});

test('una carpeta sin SKILL.md no es una skill: se rechaza antes de escribir', async () => {
  const file = catalogFile();
  const repo = { [SHA_1]: { 'skills/ejemplo/README.md': 'solo un readme' } };
  const r = await pin({ file, fetchImpl: fakeGithub(repo) });
  assert.equal(r.ok, false);
  assert.match(r.reason, /SKILL\.md/);
  assert.deepEqual(readCatalog(file), []);
});

test('un fichero por encima del límite de tamaño se rechaza sin descargarlo', async () => {
  const file = catalogFile();
  const repo = { [SHA_1]: { 'skills/ejemplo/SKILL.md': 'x'.repeat(10), 'skills/ejemplo/enorme.bin': 'y'.repeat(2 * 1024 * 1024) } };
  const fetchImpl = fakeGithub(repo);
  const r = await pin({ file, fetchImpl });
  assert.equal(r.ok, false);
  assert.match(r.reason, /enorme\.bin/);
  assert.ok(!fetchImpl.calls.some((c) => c.url.includes('enorme.bin') && c.url.includes('raw.')), 'ni se pide');
  assert.deepEqual(readCatalog(file), []);
});

test('una entrada nueva sin licencia ni descripción es un error: lo que se firma lo escribe una persona', async () => {
  for (const missing of ['license', 'description']) {
    const file = catalogFile();
    const r = await pin({ file, [missing]: undefined });
    assert.equal(r.ok, false, missing);
    assert.match(r.reason, new RegExp(missing === 'license' ? 'license|licencia' : 'description|descripción', 'i'));
    assert.deepEqual(readCatalog(file), []);
  }
});

test('el resultado tiene que ser un catálogo válido: un id que choca con skills/ no se escribe', async () => {
  const file = catalogFile();
  const r = await pin({ file, id: 'fastapi' });
  assert.equal(r.ok, false);
  assert.match(r.reason, /fastapi/);
  assert.deepEqual(readCatalog(file), []);
});

test('subir de commit conserva descripción, tags y perfiles, cambia commit y hashes, y enseña el diff', async () => {
  const entry = {
    ...NEW, commit: SHA_1, profiles: ['ui'], recommends: [],
    files: [
      { path: 'SKILL.md', sha256: sha256(REPO[SHA_1]['skills/ejemplo/SKILL.md']) },
      { path: 'references/guia.md', sha256: sha256(REPO[SHA_1]['skills/ejemplo/references/guia.md']) },
    ],
  };
  const file = catalogFile([entry]);
  const r = await pinExternal({ id: 'ejemplo-externa', commit: SHA_2, file, fetchImpl: fakeGithub(), skillIds: ['fastapi'] });
  assert.equal(r.ok, true, r.reason);
  const [updated] = readCatalog(file);
  assert.equal(updated.commit, SHA_2);
  assert.equal(updated.description, NEW.description, 'la descripción es nuestra y se queda');
  assert.deepEqual(updated.tags, ['prueba']);
  assert.deepEqual(updated.profiles, ['ui']);
  assert.equal(updated.license, 'MIT');
  assert.deepEqual(updated.files.map((f) => f.path), ['SKILL.md', 'scripts/nuevo.md']);
  assert.equal(updated.files[0].sha256, sha256(REPO[SHA_2]['skills/ejemplo/SKILL.md']));

  const text = r.report.join('\n');
  assert.match(text, /-Segunda línea\./);
  assert.match(text, /\+Segunda línea CAMBIADA\./);
  assert.match(text, /scripts\/nuevo\.md/);
  assert.match(text, /references\/guia\.md/, 'el fichero que desaparece también se nombra');
  assert.match(text, /111111[0-9a-f]* → 222222|1111111.*2222222/s);
});

test('repetir el mismo commit deja el fichero idéntico byte a byte', async () => {
  const file = catalogFile();
  await pin({ file });
  const once = readFileSync(file, 'utf8');
  const r = await pinExternal({ id: 'ejemplo-externa', commit: SHA_1, file, fetchImpl: fakeGithub(), skillIds: ['fastapi'] });
  assert.equal(r.ok, true, r.reason);
  assert.equal(readFileSync(file, 'utf8'), once);
});

test('el catálogo queda ordenado por id', async () => {
  const file = catalogFile([{
    id: 'zeta-externa', repo: 'acme/skills', commit: SHA_1, path: 'skills/otra', license: 'MIT',
    description: 'Una entrada que ya estaba, con un id que va después.', files: [{ path: 'SKILL.md', sha256: sha256('x') }],
  }]);
  await pin({ file });
  assert.deepEqual(readCatalog(file).map((e) => e.id), ['ejemplo-externa', 'zeta-externa']);
});

test('--profiles y --tags de una entrada nueva se guardan', async () => {
  const file = catalogFile();
  const r = await pin({ file, tags: ['a', 'b'], profiles: ['ui', 'full'] });
  assert.equal(r.ok, true, r.reason);
  const [entry] = readCatalog(file);
  assert.deepEqual(entry.tags, ['a', 'b']);
  assert.deepEqual(entry.profiles, ['ui', 'full']);
});

test('--exclude deja fuera ficheros de la carpeta (metadatos de otro asistente) y no cambia el resto', async () => {
  const file = catalogFile();
  const r = await pin({ file, exclude: ['references/guia.md'] });
  assert.equal(r.ok, true, r.reason);
  const [entry] = readCatalog(file);
  assert.deepEqual(entry.files.map((f) => f.path), ['SKILL.md']);
});

test('--exclude de SKILL.md se rechaza sin escribir', async () => {
  for (const exclude of [['SKILL.md']]) {
    const file = catalogFile();
    const before = readFileSync(file, 'utf8');
    const r = await pin({ file, exclude });
    assert.equal(r.ok, false, JSON.stringify(exclude));
    assert.equal(readFileSync(file, 'utf8'), before);
  }
});

// ---------------------------------------------------------------------------------------------------
// El diff
// ---------------------------------------------------------------------------------------------------

test('unifiedDiff: lo igual no da nada, lo cambiado da - y +, con contexto', () => {
  assert.deepEqual(unifiedDiff('a\nb\n', 'a\nb\n'), []);
  const out = unifiedDiff('uno\ndos\ntres\ncuatro\n', 'uno\ndos\nTRES\ncuatro\n').join('\n');
  assert.match(out, /^@@/m);
  assert.match(out, /^ dos$/m);
  assert.match(out, /^-tres$/m);
  assert.match(out, /^\+TRES$/m);
  assert.match(out, /^ cuatro$/m);
});

test('unifiedDiff: añadidos y borrados', () => {
  assert.match(unifiedDiff('a\n', 'a\nb\n').join('\n'), /^\+b$/m);
  assert.match(unifiedDiff('a\nb\n', 'a\n').join('\n'), /^-b$/m);
});

// ---------------------------------------------------------------------------------------------------
// Como programa
// ---------------------------------------------------------------------------------------------------

test('como programa: sin argumentos da el uso, y una rama sale con 1 sin escribir ni pedir nada', () => {
  const script = join(ROOT, 'scripts', 'external-pin.js');
  const usage = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(usage.status, 1);
  assert.match(usage.stderr, /external-pin/);

  const file = catalogFile();
  const before = readFileSync(file, 'utf8');
  const run = spawnSync(process.execPath, [script, 'ejemplo-externa', 'main', '--repo', 'acme/skills', '--path', 'skills/ejemplo', '--license', 'MIT', '--description', 'Una descripción de prueba larga', '--file', file], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /SHA/);
  assert.equal(readFileSync(file, 'utf8'), before);
});

test('el script de mantenedor está documentado como tal y el paquete no lo llama desde el instalador', () => {
  const src = readFileSync(join(ROOT, 'scripts', 'external-pin.js'), 'utf8');
  assert.match(src, /mantenedor/i);
  assert.ok(existsSync(join(ROOT, 'scripts', 'external-pin.js')));
  for (const file of ['install-apply.js', 'agent-harness.js', 'doctor.js']) {
    assert.ok(!readFileSync(join(ROOT, 'scripts', file), 'utf8').includes('external-pin'), `${file} no tiene que depender del script de mantenedor`);
  }
});

// Revisión de seguridad de la PR #83: la revisión humana es la barrera, así que el informe tiene que
// señalar lo que no se ve en una terminal (caracteres invisibles) y lo que da permisos a la skill.
test('el informe avisa de caracteres invisibles y de allowed-tools o hooks en el frontmatter', async () => {
  const dodgy = { [SHA_1]: { ...REPO[SHA_1],
    'skills/ejemplo/SKILL.md': '---\nname: ejemplo\nallowed-tools: Bash\nhooks: {}\n---\n# Ejemplo\nHaz esto\u200b y\u202e aquello.\n' } };
  const file = catalogFile();
  const r = await pin({ file, fetchImpl: fakeGithub(dodgy) });
  const text = r.report.join('\n');
  assert.match(text, /invisibles.*SKILL\.md/i);
  assert.match(text, /allowed-tools.*SKILL\.md/i);
  assert.match(text, /hooks.*SKILL\.md/i);
});

test('sin nada raro, el informe no lanza avisos de contenido', async () => {
  const r = await pin({ file: catalogFile() });
  assert.doesNotMatch(r.report.join('\n'), /invisibles|allowed-tools|hooks/i);
});

// ---------------------------------------------------------------------------------------------------
// --exclude: carpetas de la skill que no se pinan (corpus que se sirve por otro canal, tests del repo)
// ---------------------------------------------------------------------------------------------------

test('--exclude deja fuera esa carpeta, la guarda en la entrada y lo dice en el informe', async () => {
  const file = catalogFile();
  const r = await pin({ file, exclude: ['references'] });
  assert.equal(r.ok, true, r.reason);
  const [entry] = readCatalog(file);
  assert.deepEqual(entry.files.map((f) => f.path), ['SKILL.md']);
  assert.deepEqual(entry.exclude, ['references']);
  assert.match(r.report.join('\n'), /fuera.*references\/guia\.md|references\/guia\.md.*fuera/is);
});

test('--exclude casa por carpeta entera, no por prefijo de texto', async () => {
  const file = catalogFile();
  const r = await pin({ file, exclude: ['ref'] });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(readCatalog(file)[0].files.map((f) => f.path), ['SKILL.md', 'references/guia.md']);
});

test('al subir de commit una entrada con exclude no vuelve a meter lo excluido', async () => {
  const file = catalogFile();
  await pin({ file, exclude: ['references'] });
  const r = await pinExternal({ id: 'ejemplo-externa', commit: SHA_2, file, fetchImpl: fakeGithub(), skillIds: ['fastapi'] });
  assert.equal(r.ok, true, r.reason);
  const [entry] = readCatalog(file);
  assert.deepEqual(entry.exclude, ['references']);
  assert.deepEqual(entry.files.map((f) => f.path), ['SKILL.md', 'scripts/nuevo.md']);
});

test('--exclude no puede dejar fuera el SKILL.md: sin él no es una skill', async () => {
  const file = catalogFile();
  const before = readFileSync(file, 'utf8');
  const r = await pin({ file, exclude: ['SKILL.md'] });
  assert.equal(r.ok, false);
  assert.match(r.reason, /SKILL\.md/);
  assert.equal(readFileSync(file, 'utf8'), before);
});

test('un exclude con ruta rara (.., barra inicial) se rechaza antes de escribir', async () => {
  for (const bad of ['../x', '/etc', 'a\\b', 'a//b']) {
    const file = catalogFile();
    const before = readFileSync(file, 'utf8');
    const r = await pin({ file, exclude: [bad] });
    assert.equal(r.ok, false, `exclude "${bad}"`);
    assert.equal(readFileSync(file, 'utf8'), before);
  }
});

test('como programa: --exclude llega a la entrada', () => {
  const script = join(ROOT, 'scripts', 'external-pin.js');
  const run = spawnSync(process.execPath, [script, 'x', 'main', '--exclude', 'a,b'], { encoding: 'utf8' });
  // Una rama se rechaza antes de nada, pero --exclude tiene que ser una opción conocida.
  assert.doesNotMatch(run.stderr, /opción desconocida/);
});
