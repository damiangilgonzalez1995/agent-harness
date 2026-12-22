import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyInstall, purge, removeTargetInstall, uninstall } from '../scripts/install-apply.js';
import { doctor } from '../scripts/doctor.js';
import { readManifest } from '../scripts/lib/manifest-file.js';
import { readExternalLock } from '../scripts/lib/external-lock.js';

// Ciclo de vida de una skill externa instalada: lo que `doctor` sabe de ella, y que `uninstall` y `purge`
// no dejen rastro. La descarga es un doble: ningún test de este fichero toca la red.

const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);

const entry = (over = {}) => ({
  id: 'ext-skill',
  repo: 'acme/skills',
  commit: SHA_A,
  path: 'skills/ext',
  license: 'MIT',
  description: 'Skill externa de prueba que solo existe en los tests del ciclo de vida.',
  files: [{ path: 'SKILL.md', sha256: 'c'.repeat(64) }],
  ...over,
});

const external = (catalog = [entry()]) => ({
  catalog,
  notify: () => {},
  download: async ({ entry: e, dest }) => {
    rmSync(dest, { recursive: true, force: true });
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, 'SKILL.md'), `---\nname: ${e.id}\ndescription: externa\n---\n# ${e.commit.slice(0, 7)}\n`);
    return { ok: true };
  },
});

const project = () => mkdtempSync(join(tmpdir(), 'agent-harness-external-life-'));
const IDS = ['orient', 'suggest', 'ext-skill'];
const install = (cwd, target = 'claude', catalog) => applyInstall({ skillIds: IDS, target, cwd, home: cwd, external: external(catalog) });
const report = (cwd, catalog = [entry()]) => doctor({ target: 'claude', home: cwd, cwd, externalCatalog: catalog });

// ---------------------------------------------------------------------------------------------------
// doctor
// ---------------------------------------------------------------------------------------------------

test('doctor: una externa instalada no aparece como skill del usuario, aunque no lleve origin:', async () => {
  const cwd = project();
  await install(cwd);
  const body = readFileSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md'), 'utf8');
  assert.doesNotMatch(body, /^origin:/m, 'precondición: es texto de terceros, sin tocar');
  const r = report(cwd);
  assert.ok(!r.ownSkills.present.includes('ext-skill'), `no es del usuario: ${r.ownSkills.present.join(',')}`);
  assert.deepEqual(r.external.installed, [{ id: 'ext-skill', repo: 'acme/skills', commit: SHA_A, license: 'MIT' }]);
  assert.deepEqual(r.external.stale, []);
  assert.deepEqual(r.external.missing, []);
  assert.equal(r.healthy, true);
});

test('doctor: la misma carpeta sin entrada en el lock sí es del usuario (lo de hoy no cambia)', async () => {
  const cwd = project();
  await install(cwd);
  mkdirSync(join(cwd, '.claude', 'skills', 'mia'), { recursive: true });
  writeFileSync(join(cwd, '.claude', 'skills', 'mia', 'SKILL.md'), '---\nname: mia\ndescription: hecha a mano\n---\n# mia\n');
  // Se borra el lock: la externa pierde la prueba de procedencia y vuelve a leerse como del usuario.
  rmSync(join(cwd, '.agent-harness', 'external.lock.json'));
  const r = report(cwd);
  assert.ok(r.ownSkills.present.includes('mia'), 'una skill a mano sigue siendo del usuario');
  assert.ok(r.ownSkills.present.includes('ext-skill'), 'sin lock no hay procedencia que la excuse');
});

test('doctor: sin ninguna externa el informe lo dice sin ruido', async () => {
  const cwd = project();
  await applyInstall({ skillIds: ['orient'], target: 'claude', cwd, home: cwd, external: external() });
  const r = report(cwd);
  assert.deepEqual(r.external, { installed: [], stale: [], missing: [], retired: [] });
});

test('doctor: un commit fijado distinto del instalado se marca y sugiere agent-harness add, sin dar el arnés por roto', async () => {
  const cwd = project();
  await install(cwd);
  const r = report(cwd, [entry({ commit: SHA_B })]);
  assert.equal(r.external.stale.length, 1);
  assert.equal(r.external.stale[0].id, 'ext-skill');
  assert.equal(r.external.stale[0].installed, SHA_A);
  assert.equal(r.external.stale[0].pinned, SHA_B);
  assert.match(r.external.stale[0].action, /agent-harness add ext-skill/);
  assert.equal(r.healthy, true, 'un commit desfasado es un aviso de actualización, no una rotura');
});

test('doctor: si falta la carpeta de la externa se marca, sugiere agent-harness add y el arnés deja de estar sano', async () => {
  const cwd = project();
  await install(cwd);
  rmSync(join(cwd, '.agent-harness', 'skills', 'ext-skill'), { recursive: true, force: true });
  const r = report(cwd);
  assert.equal(r.external.missing.length, 1);
  assert.equal(r.external.missing[0].id, 'ext-skill');
  assert.match(r.external.missing[0].action, /agent-harness add ext-skill/);
  assert.equal(r.healthy, false);
});

test('doctor: una externa que ya no está en el catálogo se dice, sin sugerir descargarla', async () => {
  const cwd = project();
  await install(cwd);
  const r = report(cwd, []);
  assert.deepEqual(r.external.retired.map((e) => e.id), ['ext-skill']);
  assert.deepEqual(r.external.stale, []);
});

// ---------------------------------------------------------------------------------------------------
// uninstall y purge
// ---------------------------------------------------------------------------------------------------

test('uninstall quita enlace, base, marca y entrada del lock, y la declaración', async () => {
  const cwd = project();
  await install(cwd);
  assert.ok(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), 'precondición');
  const removed = await uninstall({ skillIds: ['ext-skill'], target: 'claude', home: cwd, cwd });

  assert.ok(removed.length > 0);
  assert.equal(existsSync(join(cwd, '.claude', 'skills', 'ext-skill')), false, 'el enlace');
  assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), false, 'la base');
  assert.equal(readExternalLock(cwd)['ext-skill'], undefined, 'la entrada del lock');
  assert.equal(JSON.parse(readFileSync(join(cwd, '.agent-harness', '.base-versions.json'), 'utf8'))['ext-skill'], undefined, 'la marca ext:');
  assert.ok(!readManifest(cwd).skills.includes('ext-skill'), 'la declaración');
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'orient', 'SKILL.md')), 'lo demás se queda');
});

test('uninstall en un asistente no se lleva la base si otro asistente la sigue usando', async () => {
  const cwd = project();
  await install(cwd, 'claude');
  await install(cwd, 'codex');
  await uninstall({ skillIds: ['ext-skill'], target: 'claude', home: cwd, cwd });
  assert.ok(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill', 'SKILL.md')), 'codex la sigue usando');
  assert.ok(readExternalLock(cwd)['ext-skill'], 'y su procedencia también');
  await uninstall({ skillIds: ['ext-skill'], target: 'codex', home: cwd, cwd });
  assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), false);
  assert.equal(readExternalLock(cwd)['ext-skill'], undefined);
});

test('una instalación nueva sin la externa (plan aceptado) también limpia su base y su lock', async () => {
  const cwd = project();
  await install(cwd);
  // Reconciliar con una política que ya no la nombra: lo mismo que hace un plan de onboarding nuevo.
  await applyInstall({ skillIds: ['orient'], target: 'claude', cwd, home: cwd, policy: { skills: ['orient'] }, external: external() });
  assert.equal(existsSync(join(cwd, '.claude', 'skills', 'ext-skill')), false);
  assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), false);
  assert.equal(readExternalLock(cwd)['ext-skill'], undefined);
});

test('purge no deja rastro de una externa: ni base, ni enlace, ni lock', async () => {
  const cwd = project();
  await install(cwd);
  await install(cwd, 'codex');
  await purge({ cwd, home: cwd });
  assert.equal(existsSync(join(cwd, '.agent-harness')), false, '.agent-harness entero, con su base y su lock');
  assert.equal(existsSync(join(cwd, '.claude', 'skills', 'ext-skill')), false);
  assert.equal(existsSync(join(cwd, '.codex', 'agent-harness', 'ext-skill')), false);
});

test('reconciliar un plan sobre una instalación con externas no se atasca (removeTargetInstall)', async () => {
  const cwd = project();
  await install(cwd);
  assert.doesNotThrow(() => removeTargetInstall({ target: 'claude', home: cwd, cwd }),
    'una externa instalada es una ubicación gestionada, no una ruta ajena');
  assert.equal(existsSync(join(cwd, '.claude', 'skills', 'ext-skill')), false);
});

test('pruneSharedBases (el cierre de un onboarding) también limpia el lock de lo que ya no se pide', async () => {
  const { pruneSharedBases } = await import('../scripts/install-apply.js');
  const cwd = project();
  await install(cwd);
  pruneSharedBases({ cwd, skillIds: ['orient', 'suggest'] });
  assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), false);
  assert.equal(readExternalLock(cwd)['ext-skill'], undefined, 'sin base no hay procedencia que guardar');
});
