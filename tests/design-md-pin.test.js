import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildIndex, main, POR_DEFECTO_FALSE } from '../scripts/design-md-pin.js';

// El script de mantenedor que regenera el índice al subir de commit. Ninguna prueba toca la red:
// `fetch` va inyectado y devuelve un repo de juguete con tres marcas.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHA = 'a'.repeat(40);
const REPO = 'VoltAgent/awesome-design-md';
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const FILES = {
  alfa: Buffer.from('---\nversion: alpha\ncolors:\n  ink: "#111111"\n---\n# Alfa\n'),
  beta: Buffer.from('---\nversion: alpha\n---\n# Beta, con ñ y acentos\n'),
  claude: Buffer.from('# Claude\nolor a cuero y madera\n'),
};
const README = [
  '# Awesome DESIGN.md',
  '## Collection',
  '### Developer Tools & IDEs',
  `- [**Alfa**](https://getdesign.md/alfa/design-md) - Herramienta de pruebas. Oscuro, mono`,
  '### AI & LLM Platforms',
  `- [**Beta**](https://getdesign.md/beta/design-md) - Plataforma beta. Blanco y limpio`,
  `- [**Claude**](https://getdesign.md/claude/design-md) - Asistente. Warm terracotta accent, clean editorial layout`,
  '## What\'s Inside Each DESIGN.md',
  '| # | Section | What it captures |',
].join('\n');

function fakeFetch({ files = FILES, readme = README, tree, calls = [] } = {}) {
  const treeBody = tree ?? {
    sha: SHA,
    truncated: false,
    tree: [
      { path: 'README.md', type: 'blob', size: readme.length },
      { path: 'design-md', type: 'tree' },
      ...Object.entries(files).flatMap(([slug, buf]) => [
        { path: `design-md/${slug}`, type: 'tree' },
        { path: `design-md/${slug}/DESIGN.md`, type: 'blob', size: buf.length },
      ]),
    ],
  };
  const impl = async (url) => {
    calls.push(String(url));
    const u = String(url);
    const res = (body) => ({
      ok: true,
      status: 200,
      json: async () => JSON.parse(Buffer.from(body).toString('utf8')),
      text: async () => Buffer.from(body).toString('utf8'),
      arrayBuffer: async () => Uint8Array.from(Buffer.from(body)).buffer,
    });
    if (u === `https://api.github.com/repos/${REPO}/git/trees/${SHA}?recursive=1`) return res(JSON.stringify(treeBody));
    if (u === `https://raw.githubusercontent.com/${REPO}/${SHA}/README.md`) return res(readme);
    const m = u.match(new RegExp(`^https://raw.githubusercontent.com/${REPO}/${SHA}/design-md/([^/]+)/DESIGN.md$`));
    if (m && files[m[1]]) return res(files[m[1]]);
    return { ok: false, status: 404, json: async () => ({}), text: async () => '', arrayBuffer: async () => new ArrayBuffer(0) };
  };
  impl.calls = calls;
  return impl;
}

test('genera el índice esperado de un repo de tres marcas: hash, tamaño, categoría y descripción', async () => {
  const idx = await buildIndex({ commit: SHA, fetchImpl: fakeFetch() });
  assert.equal(idx.repo, REPO);
  assert.equal(idx.commit, SHA);
  assert.equal(idx.license, 'MIT');
  assert.deepEqual(idx.entries.map((e) => e.slug), ['alfa', 'beta', 'claude'], 'ordenadas por slug');

  const alfa = idx.entries[0];
  assert.deepEqual(alfa, {
    slug: 'alfa',
    categoria: 'Developer Tools & IDEs',
    descripcion: 'Herramienta de pruebas. Oscuro, mono',
    path: 'design-md/alfa/DESIGN.md',
    sha256: sha256(FILES.alfa),
    bytes: FILES.alfa.length,
    por_defecto: true,
  });
  assert.equal(idx.entries[1].categoria, 'AI & LLM Platforms');
  assert.equal(idx.entries[1].bytes, FILES.beta.length, 'bytes, no caracteres: hay una ñ');
});

test('claude queda fuera por defecto y con motivo; las demás se ofrecen', async () => {
  const idx = await buildIndex({ commit: SHA, fetchImpl: fakeFetch() });
  const claude = idx.entries.find((e) => e.slug === 'claude');
  assert.equal(claude.por_defecto, false);
  assert.equal(claude.motivo, POR_DEFECTO_FALSE.claude);
  assert.ok(idx.entries.filter((e) => e.slug !== 'claude').every((e) => e.por_defecto === true && e.motivo === undefined));
});

test('el índice generado no contiene ni una línea del contenido de un DESIGN.md', async () => {
  const idx = await buildIndex({ commit: SHA, fetchImpl: fakeFetch() });
  const text = JSON.stringify(idx);
  for (const buf of Object.values(FILES)) {
    for (const line of buf.toString('utf8').split('\n').filter((l) => l.trim().length > 6)) {
      assert.ok(!text.includes(line.trim()), `el índice filtra contenido: ${line}`);
    }
  }
});

test('una rama, un tag o un SHA corto se rechazan sin hacer una sola petición', async () => {
  for (const bad of ['main', 'v1.0.0', 'f263c87', 'A'.repeat(40), `${SHA}0`, '', undefined]) {
    const f = fakeFetch();
    await assert.rejects(() => buildIndex({ commit: bad, fetchImpl: f }), /SHA/i, `aceptó ${JSON.stringify(bad)}`);
    assert.equal(f.calls.length, 0, 'no debe pedir nada antes de validar el commit');
  }
});

test('un árbol truncado se rechaza: un índice a medias parecería completo', async () => {
  const f = fakeFetch({ tree: { truncated: true, tree: [] } });
  await assert.rejects(() => buildIndex({ commit: SHA, fetchImpl: f }), /truncad/i);
});

test('si un DESIGN.md no se puede bajar, no se genera índice', async () => {
  const files = { ...FILES };
  const f = fakeFetch({ files });
  // El árbol anuncia `beta`, pero el servidor ya no lo sirve.
  const broken = async (url) => (String(url).endsWith('/beta/DESIGN.md')
    ? { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }
    : f(url));
  await assert.rejects(() => buildIndex({ commit: SHA, fetchImpl: broken }), /beta/);
});

test('si el tamaño bajado no cuadra con el del árbol, se para', async () => {
  const lying = fakeFetch({
    tree: {
      truncated: false,
      tree: [{ path: 'design-md/alfa/DESIGN.md', type: 'blob', size: FILES.alfa.length + 1 }],
    },
    files: { alfa: FILES.alfa },
    readme: README,
  });
  await assert.rejects(() => buildIndex({ commit: SHA, fetchImpl: lying }), /alfa/);
});

test('una marca sin línea en el README se describe con el texto propio de respaldo, no se omite ni se inventa del fichero', async () => {
  const files = { ...FILES, slack: Buffer.from('# Slack\nmensajería\n') };
  const idx = await buildIndex({ commit: SHA, fetchImpl: fakeFetch({ files }) });
  const slack = idx.entries.find((e) => e.slug === 'slack');
  assert.ok(slack, 'slack sigue en el índice');
  assert.ok(slack.descripcion.length > 10);
  assert.ok(!slack.descripcion.includes('mensajería'), 'no se copia contenido del fichero');
});

test('main escribe el índice a --out y responde 0; con una rama responde distinto de 0 y no escribe', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'design-md-pin-'));
  const out = join(dir, 'indice.json');
  const logs = [];
  const io = { fetchImpl: fakeFetch(), out: (s) => logs.push(s), err: (s) => logs.push(s) };

  assert.equal(await main([SHA, '--out', out], io), 0, logs.join('\n'));
  const written = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(written.commit, SHA);
  assert.equal(written.entries.length, 3);

  const dir2 = mkdtempSync(join(tmpdir(), 'design-md-pin-'));
  const out2 = join(dir2, 'indice.json');
  assert.notEqual(await main(['main', '--out', out2], io), 0);
  assert.equal(existsSync(out2), false, 'un commit inválido no escribe nada');
  assert.notEqual(await main([], io), 0, 'sin commit es un error de uso');
});

test('el script se puede importar sin argv[1] (no arranca solo al importarlo)', () => {
  const url = pathToFileURL(join(ROOT, 'scripts', 'design-md-pin.js')).href;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(url)}); console.log('loaded')`], { encoding: 'utf8' });
  assert.equal(out.trim(), 'loaded');
});
