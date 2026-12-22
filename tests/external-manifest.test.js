import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildManifest } from '../scripts/build-manifest.js';
import { skillsForProfile } from '../scripts/lib/manifest.js';
import { DOMAINS, domainGaps } from '../scripts/lib/domains.js';
import { externalMark, externalUpstream, loadExternalCatalog } from '../scripts/lib/external-catalog.js';
import { copyRepo, REPO_ROOT } from './helpers/repo-copy.js';

const SHA = 'c'.repeat(40);
const HASH = 'd'.repeat(64);
const entry = (over = {}) => ({
  id: 'externa-ui',
  repo: 'acme/ui-skills',
  commit: SHA,
  path: 'skills/ui',
  license: 'Apache-2.0',
  description: 'Skill externa de interfaz que solo existe en los tests del manifest.',
  tags: ['frontend', 'design'],
  profiles: ['ui'],
  files: [{ path: 'SKILL.md', sha256: HASH }],
  ...over,
});

const ownCount = buildManifest({ external: [] }).counts.skills;

test('el manifest mezcla las entradas externas con source external, upstream y licencia', () => {
  const m = buildManifest({ external: [entry()] });
  const e = m.skills.find((s) => s.id === 'externa-ui');
  assert.ok(e, 'la entrada externa está en skills');
  assert.equal(e.source, 'external');
  assert.equal(e.upstream, 'acme/ui-skills@ccccccc');
  assert.equal(e.license, 'Apache-2.0');
  assert.equal(e.description, entry().description);
  assert.deepEqual(e.tags, ['frontend', 'design']);
  assert.deepEqual(e.profiles, ['ui']);
});

test('las skills propias no ganan ningún campo nuevo', () => {
  const m = buildManifest({ external: [entry()] });
  const own = m.skills.find((s) => s.id === 'fastapi');
  assert.equal(own.source, undefined);
  assert.equal(own.upstream, undefined);
  assert.equal(own.license, undefined);
});

test('counts.skills cuenta también las externas y el manifest sigue ordenado por id', () => {
  const m = buildManifest({ external: [entry(), entry({ id: 'aaa-externa' })] });
  assert.equal(m.counts.skills, ownCount + 2);
  assert.equal(m.counts.skills, m.skills.length);
  const ids = m.skills.map((s) => s.id);
  assert.deepEqual(ids, [...ids].sort((a, b) => a.localeCompare(b)));
});

test('sin externas el manifest sale igual que antes', () => {
  const m = buildManifest({ external: [] });
  assert.ok(m.skills.every((s) => s.source === undefined));
});

test('un id externo que ya es una skill propia no se mezcla en silencio', () => {
  assert.throws(() => buildManifest({ external: [entry({ id: 'fastapi' })] }), /fastapi/);
});

test('recommends de una skill propia puede apuntar a un id externo, y los desconocidos se descartan', () => {
  const skillsDir = mkdtempSync(join(tmpdir(), 'agent-harness-external-skills-'));
  try {
    mkdirSync(join(skillsDir, 'mia'));
    writeFileSync(join(skillsDir, 'mia', 'SKILL.md'),
      '---\nname: mia\ndescription: "Una skill propia que recomienda una externa y una que no existe."\ntags: ["x"]\nrecommends: [externa-ui, no-existe]\n---\n# mia\n');
    const m = buildManifest({ external: [entry({ recommends: ['mia', 'tampoco-existe'] })], skillsDir });
    assert.deepEqual(m.skills.find((s) => s.id === 'mia').recommends, ['externa-ui']);
    assert.deepEqual(m.skills.find((s) => s.id === 'externa-ui').recommends, ['mia']);
  } finally {
    rmSync(skillsDir, { recursive: true, force: true });
  }
});

test('una externa entra en los perfiles que declara y en full, y en ningún otro', () => {
  const m = buildManifest({ external: [entry({ profiles: ['ui'] })] });
  assert.ok(skillsForProfile(m, 'ui').includes('externa-ui'));
  assert.ok(skillsForProfile(m, 'full').includes('externa-ui'));
  assert.ok(!skillsForProfile(m, 'minimal').includes('externa-ui'));
  assert.ok(!skillsForProfile(m, 'core').includes('externa-ui'));
  const sinPerfil = buildManifest({ external: [entry({ profiles: undefined })] });
  assert.ok(!skillsForProfile(sinPerfil, 'ui').includes('externa-ui'));
});

// ---------------------------------------------------------------------------------------------------
// domains.js: la regla no cambia, solo de dónde salen los ids.
// ---------------------------------------------------------------------------------------------------

test('un id externo fuera de domains.js deja el reparto en rojo', () => {
  const domains = [{ title: 'Uno', ids: ['a', 'b'] }];
  const gaps = domainGaps({ ids: ['a', 'b', 'externa-ui'], domains });
  assert.deepEqual(gaps.missing, ['externa-ui']);
  assert.deepEqual(gaps.dupes, []);
  assert.deepEqual(gaps.dead, []);
});

test('domainGaps sigue detectando repetidos y ids muertos', () => {
  const domains = [{ title: 'Uno', ids: ['a', 'b'] }, { title: 'Dos', ids: ['b', 'c'] }];
  const gaps = domainGaps({ ids: ['a', 'b'], domains });
  assert.deepEqual(gaps.dupes, ['b']);
  assert.deepEqual(gaps.dead, ['c']);
});

test('con las externas del paquete, cada id está en exactamente un dominio', () => {
  const m = buildManifest();
  assert.deepEqual(domainGaps({ ids: m.skills.map((s) => s.id), domains: DOMAINS }), { dupes: [], missing: [], dead: [] });
});

// ---------------------------------------------------------------------------------------------------
// docs/catalogo.md las marca como externas.
// ---------------------------------------------------------------------------------------------------

test('externalMark enseña repo@commit y licencia, y solo para las externas', () => {
  const skill = { id: 'externa-ui', source: 'external', upstream: externalUpstream(entry()), license: 'Apache-2.0' };
  assert.equal(externalMark(skill), 'externa · acme/ui-skills@ccccccc · Apache-2.0');
  assert.equal(externalMark({ id: 'fastapi' }), '');
});

test('docs/catalogo.md marca como externa cada skill externa del paquete', () => {
  const doc = readFileSync(join(REPO_ROOT, 'docs', 'catalogo.md'), 'utf8');
  const missing = loadExternalCatalog()
    .filter((e) => !doc.includes(`${e.id}`) || !doc.includes(`externa · ${externalUpstream(e)} · ${e.license}`))
    .map((e) => `${e.id} → falta «externa · ${externalUpstream(e)} · ${e.license}»`);
  assert.deepEqual(missing, []);
});

test('docs/catalogo.md explica qué es una skill externa', () => {
  const doc = readFileSync(join(REPO_ROOT, 'docs', 'catalogo.md'), 'utf8');
  assert.match(doc, /externa/i);
  assert.match(doc, /ADR-001/);
});

// ---------------------------------------------------------------------------------------------------
// Como programa principal: manifest:check, y `agent-harness catalog` / `agent-harness list`. Sobre una copia, una sola vez.
// ---------------------------------------------------------------------------------------------------

let repo;
const node = (args, cwd = repo) => spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });

before(() => { repo = copyRepo('agent-harness-external-manifest-'); });
after(() => { if (repo) rmSync(repo, { recursive: true, force: true }); });

test('manifest:check detecta que manifest.json no refleja external/skills.json, y npm run manifest lo arregla', () => {
  const script = join(repo, 'scripts', 'build-manifest.js');
  assert.equal(node([script, '--check']).status, 0, 'precondición: el manifest copiado está al día');

  writeFileSync(join(repo, 'external', 'skills.json'), JSON.stringify([entry()], null, 2));
  const stale = node([script, '--check']);
  assert.equal(stale.status, 1, 'una entrada externa nueva deja el manifest obsoleto');
  assert.match(stale.stderr, /stale/);

  const wrote = node([script]);
  assert.equal(wrote.status, 0, wrote.stderr);
  assert.equal(node([script, '--check']).status, 0, 'regenerado, vuelve a estar al día');
  const manifest = JSON.parse(readFileSync(join(repo, 'manifest.json'), 'utf8'));
  assert.equal(manifest.skills.find((s) => s.id === 'externa-ui').source, 'external');
});

test('agent-harness catalog marca las externas con «externa · repo@commit · licencia»', () => {
  const cli = join(repo, 'scripts', 'agent-harness.js');
  const out = node([cli, 'catalog', '--target', 'claude']);
  assert.equal(out.status, 0, out.stderr);
  const row = out.stdout.split('\n').find((l) => l.startsWith('externa-ui\t'));
  assert.ok(row, `la fila de externa-ui falta:\n${out.stdout.slice(0, 400)}`);
  assert.match(row, /externa · acme\/ui-skills@ccccccc · Apache-2\.0/);
  const own = out.stdout.split('\n').find((l) => l.startsWith('fastapi\t'));
  assert.doesNotMatch(own, /externa/);
});

test('agent-harness list marca las externas instaladas', () => {
  const cli = join(repo, 'scripts', 'agent-harness.js');
  const state = join(repo, '.claude', 'skills', '.agent-harness-state.json');
  mkdirSync(join(repo, '.claude', 'skills'), { recursive: true });
  writeFileSync(state, JSON.stringify({ skills: { 'externa-ui': { files: [], base: '' }, fastapi: { files: [], base: '' } } }));
  const out = node([cli, 'list', '--target', 'claude']);
  assert.equal(out.status, 0, out.stderr);
  const lines = out.stdout.split('\n');
  assert.match(lines.find((l) => l.startsWith('skill\texterna-ui')), /externa · acme\/ui-skills@ccccccc · Apache-2\.0/);
  assert.equal(lines.find((l) => l.startsWith('skill\tfastapi')), 'skill\tfastapi');
});
