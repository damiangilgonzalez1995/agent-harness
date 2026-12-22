import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyInstall, syncInstalled } from '../scripts/install-apply.js';
import { writeManifest, readManifest } from '../scripts/lib/manifest-file.js';
import { CODE_FLOW_FLOOR, DEFAULT_SKILL_FLOOR, withCodeFlowFloor, profileInstallIds } from '../scripts/lib/default-skill-floor.js';
import { fetchExternalSkill } from '../scripts/lib/external.js';
import { targetPaths } from '../targets/index.js';
import { buildManifest } from '../scripts/build-manifest.js';
import { copyRepo } from './helpers/repo-copy.js';
import { loadExternalCatalog } from '../scripts/lib/external-catalog.js';

// El suelo del flujo lleva ya externas REALES (tdd, diagnosing-bugs, codebase-design; ADR-002). Estos tests inyectan un
// catálogo de mentira con una sola externa, así que su suelo es el propio más esa: con las reales dentro, una id que
// el catálogo inyectado no conoce se trataría como skill propia y no existe en skills/.
const REAL_EXTERNAL = new Set(loadExternalCatalog().map((e) => e.id));
const OWN_FLOOR = CODE_FLOW_FLOOR.filter((id) => !REAL_EXTERNAL.has(id));

// Ningún test de este fichero toca la red: el descargador es un doble inyectado (`external.download`) o el
// real con un `fetch` de mentira. Es el mismo contrato que usa `agent-harness add`, `install` y `update`.

const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const body = (commit) => `---\nname: ext-skill\ndescription: skill externa de prueba\n---\n# versión ${commit.slice(0, 7)}\n`;
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

const entry = (over = {}) => ({
  id: 'ext-skill',
  repo: 'acme/skills',
  commit: SHA_A,
  path: 'skills/ext',
  license: 'MIT',
  description: 'Skill externa de prueba que solo existe en los tests de instalación.',
  tags: ['prueba'],
  files: [{ path: 'SKILL.md', sha256: sha256(body(over.commit || SHA_A)) }],
  ...over,
});

// Descargador de mentira: escribe lo mismo que escribiría el real y lo apunta.
function fakeDownloader({ fail = null } = {}) {
  const calls = [];
  const download = async ({ entry: e, dest }) => {
    calls.push(e.id);
    if (fail) return { ok: false, reason: fail };
    rmSync(dest, { recursive: true, force: true });
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, 'SKILL.md'), body(e.commit));
    return { ok: true, files: ['SKILL.md'] };
  };
  return { download, calls };
}

function project() {
  return mkdtempSync(join(tmpdir(), 'agent-harness-external-install-'));
}

function setup(over = {}) {
  const messages = [];
  const dl = fakeDownloader(over.fail ? { fail: over.fail } : {});
  const external = { catalog: over.catalog || [entry()], download: dl.download, notify: (m) => messages.push(m) };
  return { external, messages, calls: dl.calls };
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const IDS = ['orient', 'ext-skill'];

test('instalar una externa deja la base, el enlace, el lock y la marca ext:<commit>', async () => {
  const cwd = project();
  const { external, calls } = setup();
  const state = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external });

  assert.deepEqual(calls, ['ext-skill']);
  assert.ok(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill', 'SKILL.md')), 'base en .agent-harness/skills');
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md')), 'enlace en .claude/skills');
  assert.equal(readFileSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md'), 'utf8'), body(SHA_A));
  assert.deepEqual(readJson(join(cwd, '.agent-harness', 'external.lock.json')), {
    'ext-skill': { repo: 'acme/skills', commit: SHA_A, license: 'MIT' },
  });
  assert.equal(readJson(join(cwd, '.agent-harness', '.base-versions.json'))['ext-skill'], `ext:${SHA_A}`);
  assert.ok(state.skills['ext-skill'], 'consta como instalada en el estado');
  assert.deepEqual(state.externalFailures, []);
  assert.ok(readManifest(cwd).skills.includes('ext-skill'), 'y declarada en .agent-harness.json');
  // Y una skill propia sigue marcada con la versión del CLI, no con ext:
  assert.doesNotMatch(readJson(join(cwd, '.agent-harness', '.base-versions.json')).orient, /^ext:/);
});

test('antes de descargar se imprime repo, commit corto y licencia', async () => {
  const cwd = project();
  const events = [];
  const external = {
    catalog: [entry()],
    notify: (m) => events.push(`notify:${m}`),
    download: async ({ dest }) => { events.push('download'); mkdirSync(dest, { recursive: true }); writeFileSync(join(dest, 'SKILL.md'), body(SHA_A)); return { ok: true }; },
  };
  await applyInstall({ skillIds: IDS, target: 'claude', cwd, external });
  assert.deepEqual(events, ['notify:↓ ext-skill: acme/skills@aaaaaaa (MIT)', 'download']);
});

test('con la misma marca ext:<commit> no se vuelve a descargar, aunque suba la versión del CLI', async () => {
  const cwd = project();
  const { external, calls } = setup();
  await applyInstall({ skillIds: IDS, target: 'claude', cwd, external });
  assert.equal(calls.length, 1);

  // Una versión nueva del CLI: las skills propias llevan otra marca y se refrescan; la externa no.
  const marks = join(cwd, '.agent-harness', '.base-versions.json');
  const versions = readJson(marks);
  const cli = versions.orient;
  versions.orient = '0.0.1';
  writeFileSync(marks, JSON.stringify(versions));
  await applyInstall({ skillIds: IDS, target: 'claude', cwd, external });

  assert.equal(calls.length, 1, 'el descargador no se vuelve a llamar');
  assert.equal(readJson(marks).orient, cli, 'la propia sí se refrescó');
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md')));
});

test('si cambia el commit fijado se descarga otra vez y se reemplaza', async () => {
  const cwd = project();
  const first = setup();
  await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: first.external });
  const second = setup({ catalog: [entry({ commit: SHA_B })] });
  await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: second.external });

  assert.deepEqual(second.calls, ['ext-skill']);
  assert.equal(readFileSync(join(cwd, '.agent-harness', 'skills', 'ext-skill', 'SKILL.md'), 'utf8'), body(SHA_B));
  assert.equal(readFileSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md'), 'utf8'), body(SHA_B));
  assert.equal(readJson(join(cwd, '.agent-harness', 'external.lock.json'))['ext-skill'].commit, SHA_B);
  assert.equal(readJson(join(cwd, '.agent-harness', '.base-versions.json'))['ext-skill'], `ext:${SHA_B}`);
});

test('si la descarga falla: aviso claro, el resto se instala y el id no queda como instalado', async () => {
  const cwd = project();
  const { external, messages } = setup({ fail: 'sin conexión' });
  const state = await applyInstall({ skillIds: ['orient', 'bro', 'ext-skill'], target: 'claude', cwd, external });

  assert.ok(messages.includes('⚠️ no se pudo instalar ext-skill: sin conexión; reintenta con agent-harness add ext-skill'), messages.join('\n'));
  assert.deepEqual(state.externalFailures, [{ id: 'ext-skill', reason: 'sin conexión' }]);
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'orient', 'SKILL.md')), 'el resto sigue');
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'bro', 'SKILL.md')));
  assert.equal(state.skills['ext-skill'], undefined, 'no consta en el estado');
  assert.equal(readJson(targetPaths('claude', undefined, cwd).stateFile).skills['ext-skill'], undefined);
  assert.equal(existsSync(join(cwd, '.claude', 'skills', 'ext-skill')), false);
  assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), false);
  assert.equal(existsSync(join(cwd, '.agent-harness', 'external.lock.json')), false, 'ni lock de algo que no se instaló');
  assert.equal(readJson(join(cwd, '.agent-harness', '.base-versions.json'))['ext-skill'], undefined);
  assert.ok(!readManifest(cwd).skills.includes('ext-skill'), 'tampoco declarada: reintentarla es `agent-harness add`');
});

test('una descarga que lanza (descargador defectuoso) tampoco rompe la instalación', async () => {
  const cwd = project();
  const messages = [];
  const external = { catalog: [entry()], notify: (m) => messages.push(m), download: async () => { throw new Error('boom'); } };
  const state = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external });
  assert.equal(state.externalFailures.length, 1);
  assert.match(messages.join('\n'), /no se pudo instalar ext-skill: .*boom/);
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'orient', 'SKILL.md')));
});

test('si ya estaba instalada y la actualización falla, se queda la versión anterior verificada', async () => {
  const cwd = project();
  await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: setup().external });
  const failing = setup({ catalog: [entry({ commit: SHA_B })], fail: 'GitHub caído' });
  const state = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: failing.external });

  assert.equal(state.externalFailures.length, 1);
  assert.equal(readFileSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md'), 'utf8'), body(SHA_A));
  assert.ok(state.skills['ext-skill'], 'sigue instalada, en su commit anterior');
  assert.equal(readJson(join(cwd, '.agent-harness', 'external.lock.json'))['ext-skill'].commit, SHA_A, 'el lock dice lo que hay de verdad');
});

test('--dry-run lista las descargas y no llama al descargador ni toca el disco', async () => {
  const cwd = project();
  const { external, calls, messages } = setup();
  const r = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external, dryRun: true });

  assert.equal(r.dryRun, true);
  assert.deepEqual(r.externals, [{ id: 'ext-skill', repo: 'acme/skills', commit: SHA_A, license: 'MIT' }]);
  assert.deepEqual(calls, []);
  assert.deepEqual(messages, []);
  assert.equal(existsSync(join(cwd, '.agent-harness')), false, 'no se crea nada');
});

test('--dry-run no lista lo que ya está en el commit fijado', async () => {
  const cwd = project();
  await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: setup().external });
  const again = setup();
  const r = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: again.external, dryRun: true });
  assert.deepEqual(r.externals, []);
  const bumped = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: setup({ catalog: [entry({ commit: SHA_B })] }).external, dryRun: true });
  assert.deepEqual(bumped.externals.map((e) => e.commit), [SHA_B]);
});

test('lo que se instala sin pedir ninguna externa no toca el lock ni llama al descargador', async () => {
  const cwd = project();
  const { external, calls } = setup();
  await applyInstall({ skillIds: ['orient', 'bro'], target: 'claude', cwd, external });
  assert.deepEqual(calls, []);
  assert.equal(existsSync(join(cwd, '.agent-harness', 'external.lock.json')), false);
});

test('funciona en todos los asistentes que usan writeSkill(), y baja una sola vez para varios', async () => {
  const cwd = project();
  const { external, calls } = setup();
  for (const target of ['claude', 'codex', 'cursor', 'gemini', 'copilot']) {
    const state = await applyInstall({ skillIds: IDS, target, cwd, external });
    const entryState = state.skills['ext-skill'];
    assert.ok(entryState && entryState.files.length, `${target}: consta en el estado con sus ficheros`);
    assert.ok(entryState.files.every((f) => existsSync(f)), `${target}: los ficheros existen`);
    assert.deepEqual(state.externalFailures, [], target);
  }
  assert.equal(calls.length, 1, 'la base es una y compartida: un asistente más no vuelve a bajarla');
});

test('con el descargador real y un hash alterado: aviso, nada instalado, el resto sigue', async () => {
  const cwd = project();
  const e = entry();
  const url = `https://raw.githubusercontent.com/acme/skills/${SHA_A}/skills/ext/SKILL.md`;
  const fetchImpl = async (u) => (u === url ? new Response('texto alterado en tránsito', { status: 200 }) : new Response('', { status: 404 }));
  const messages = [];
  const external = {
    catalog: [e],
    notify: (m) => messages.push(m),
    download: (args) => fetchExternalSkill({ ...args, fetchImpl }),
  };
  const state = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external });
  assert.match(messages.join('\n'), /⚠️ no se pudo instalar ext-skill: SKILL\.md: el sha256 no cuadra/);
  assert.equal(state.skills['ext-skill'], undefined);
  assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), false);
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'orient', 'SKILL.md')));
});

test('con el descargador real y los hashes bien: se instala el contenido verificado', async () => {
  const cwd = project();
  const url = `https://raw.githubusercontent.com/acme/skills/${SHA_A}/skills/ext/SKILL.md`;
  const fetchImpl = async (u) => (u === url ? new Response(body(SHA_A), { status: 200 }) : new Response('', { status: 404 }));
  const external = { catalog: [entry()], notify: () => {}, download: (args) => fetchExternalSkill({ ...args, fetchImpl }) };
  const state = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external });
  assert.deepEqual(state.externalFailures, []);
  assert.equal(readFileSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md'), 'utf8'), body(SHA_A));
});

test('AGENT_HARNESS_EXTERNAL_OFFLINE=1 salta las externas sin intentar la red', async () => {
  const cwd = project();
  const messages = [];
  const realFetch = globalThis.fetch;
  let fetched = 0;
  globalThis.fetch = async () => { fetched += 1; return new Response('', { status: 500 }); };
  process.env.AGENT_HARNESS_EXTERNAL_OFFLINE = '1';
  try {
    const state = await applyInstall({ skillIds: IDS, target: 'claude', cwd, external: { catalog: [entry()], notify: (m) => messages.push(m) } });
    assert.equal(fetched, 0);
    assert.equal(state.externalFailures.length, 1);
    assert.match(messages.join('\n'), /AGENT_HARNESS_EXTERNAL_OFFLINE/);
    assert.ok(existsSync(join(cwd, '.claude', 'skills', 'orient', 'SKILL.md')));
  } finally {
    delete process.env.AGENT_HARNESS_EXTERNAL_OFFLINE;
    globalThis.fetch = realFetch;
  }
});

// ---------------------------------------------------------------------------------------------------
// Perfiles y suelo. Decisión del dueño (2026-12-21): las externas van en los perfiles de su dominio y,
// si el gate de código las nombra, en el suelo del flujo (CODE_FLOW_FLOOR). Nunca en el suelo por defecto.
// ---------------------------------------------------------------------------------------------------

const manifestWith = (...externals) => buildManifest({ external: externals });

test('un perfil trae las externas que lo declaran, y solo esas', () => {
  const m = manifestWith(entry({ profiles: ['ui'] }), entry({ id: 'otra-externa', profiles: undefined }));
  const ui = profileInstallIds(m, 'ui');
  assert.ok(ui.includes('ext-skill'), 'la que declara ui entra en ui');
  assert.ok(!ui.includes('otra-externa'), 'una externa sin perfiles no entra por ningún perfil');
  assert.ok(profileInstallIds(m, 'full').includes('ext-skill'));
  assert.ok(!profileInstallIds(m, 'minimal').includes('ext-skill'));
  assert.ok(!profileInstallIds(m, 'core').includes('ext-skill'));
  for (const id of DEFAULT_SKILL_FLOOR) assert.ok(ui.includes(id), `el suelo por defecto sigue: ${id}`);
});

test('una externa del suelo del flujo llega con cualquier perfil que cablea el gate, no con minimal', () => {
  const m = manifestWith(entry({ profiles: undefined }));
  const floor = [...OWN_FLOOR, 'ext-skill'];
  assert.ok(profileInstallIds(m, 'core', { floor }).includes('ext-skill'));
  assert.ok(profileInstallIds(m, 'ui', { floor }).includes('ext-skill'));
  assert.ok(!profileInstallIds(m, 'minimal', { floor }).includes('ext-skill'), 'minimal no cablea el gate: no recibe el flujo');
});

test('--without quita una del perfil, también del suelo del flujo', () => {
  const m = manifestWith(entry({ profiles: ['core'] }));
  const floor = [...OWN_FLOOR, 'ext-skill'];
  assert.ok(!profileInstallIds(m, 'core', { floor, without: ['ext-skill'] }).includes('ext-skill'));
});

test('el suelo por defecto no lleva ninguna externa', async () => {
  const { loadExternalCatalog } = await import('../scripts/lib/external-catalog.js');
  const external = new Set(loadExternalCatalog().map((e) => e.id));
  assert.deepEqual(DEFAULT_SKILL_FLOOR.filter((id) => external.has(id)), []);
});

test('withCodeFlowFloor acepta un suelo distinto y respeta codeHooks: false', () => {
  assert.deepEqual(withCodeFlowFloor(['a'], undefined, ['x', 'ext-skill']), ['a', 'x', 'ext-skill']);
  assert.deepEqual(withCodeFlowFloor(['a'], { codeHooks: false }, ['x', 'ext-skill']), ['a']);
});

test('update: una externa del suelo del flujo se descarga con sync, y si falla el resto del update sigue', async () => {
  const floor = [...OWN_FLOOR, 'ext-skill'];
  const declare = (cwd) => writeManifest(cwd, {
    targets: ['claude'], skills: ['orient', 'suggest', 'to-spec'], ownSkills: [], catalogVersion: '1.2.2', tier: null, optOuts: [],
  });
  {
    const cwd = project();
    declare(cwd);
    const { external, calls } = setup();
    const r = await syncInstalled({ target: 'claude', home: cwd, cwd, external, codeFlowFloor: floor });
    assert.ok(r.synced.includes('ext-skill'), 'sync la declara');
    assert.deepEqual(calls, ['ext-skill']);
    assert.ok(existsSync(join(cwd, '.claude', 'skills', 'ext-skill', 'SKILL.md')));
    assert.ok(existsSync(join(cwd, '.claude', 'skills', 'implement-spec', 'SKILL.md')), 'y el flujo propio también');
  }
  {
    const cwd = project();
    declare(cwd);
    const { external, messages } = setup({ fail: 'sin red' });
    const r = await syncInstalled({ target: 'claude', home: cwd, cwd, external, codeFlowFloor: floor });
    assert.equal(r.externalFailures[0].id, 'ext-skill');
    assert.match(messages.join('\n'), /reintenta con agent-harness add ext-skill/);
    assert.ok(existsSync(join(cwd, '.claude', 'skills', 'implement-spec', 'SKILL.md')), 'el resto del update sigue');
    assert.equal(existsSync(join(cwd, '.claude', 'skills', 'ext-skill')), false);
  }
});

test('update --dry-run: lista la descarga y no llama al descargador', async () => {
  const cwd = project();
  writeManifest(cwd, { targets: ['claude'], skills: ['orient', 'suggest', 'to-spec'], ownSkills: [], catalogVersion: '1.2.2', tier: null, optOuts: [] });
  const { external, calls } = setup();
  const r = await syncInstalled({ target: 'claude', home: cwd, cwd, external, codeFlowFloor: [...OWN_FLOOR, 'ext-skill'], dryRun: true });
  assert.deepEqual(r.externals.map((e) => e.id), ['ext-skill']);
  assert.deepEqual(calls, []);
});

// ---------------------------------------------------------------------------------------------------
// Como programa: `agent-harness add <externa>` con --dry-run, y sin red (AGENT_HARNESS_EXTERNAL_OFFLINE). Sobre una copia.
// ---------------------------------------------------------------------------------------------------

test('agent-harness add --dry-run lista la descarga; agent-harness add sin red avisa y sale con 0', () => {
  const repo = copyRepo('agent-harness-external-add-');
  try {
    writeFileSync(join(repo, 'external', 'skills.json'), JSON.stringify([entry()], null, 2));
    assert.equal(spawnSync(process.execPath, [join(repo, 'scripts', 'build-manifest.js')], { cwd: repo }).status, 0);

    // Un proyecto con arnés declarado (como hace capabilities.test.js).
    const proj = mkdtempSync(join(tmpdir(), 'agent-harness-external-proj-'));
    writeFileSync(join(proj, '.agent-harness.json'), `${JSON.stringify({ version: 1, targets: ['claude'], skills: ['orient'], agents: [], ownSkills: [], optOuts: [] }, null, 2)}\n`);
    mkdirSync(join(proj, '.claude', 'skills'), { recursive: true });
    writeFileSync(join(proj, '.claude', 'skills', '.agent-harness-state.json'), JSON.stringify({ skills: { orient: { files: [] } }, agents: [] }));
    const inProj = (args, env = {}) => spawnSync(process.execPath, [join(repo, 'scripts', 'agent-harness.js'), ...args], {
      cwd: proj, encoding: 'utf8', env: { ...process.env, HOME: proj, USERPROFILE: proj, ...env },
    });

    const dry = inProj(['add', 'ext-skill', '--target', 'claude', '--dry-run']);
    assert.equal(dry.status, 0, dry.stderr);
    assert.match(dry.stdout, /ext-skill/);
    assert.match(dry.stdout, /acme\/skills@aaaaaaa/);
    assert.match(dry.stdout, /MIT/);
    assert.equal(existsSync(join(proj, '.agent-harness', 'skills', 'ext-skill')), false);
    assert.equal(existsSync(join(proj, '.claude', 'skills', 'ext-skill')), false);

    const offline = inProj(['add', 'ext-skill', '--target', 'claude'], { AGENT_HARNESS_EXTERNAL_OFFLINE: '1' });
    assert.equal(offline.status, 0, `${offline.stdout}\n${offline.stderr}`);
    assert.match(`${offline.stdout}${offline.stderr}`, /⚠️ no se pudo instalar ext-skill: .*reintenta con agent-harness add ext-skill/);
    assert.doesNotMatch(offline.stdout, /✅ Installed .*ext-skill/, 'no se anuncia como instalada una que no lo está');
    assert.equal(existsSync(join(proj, '.claude', 'skills', 'ext-skill')), false);
    assert.ok(existsSync(join(proj, '.claude', 'skills', 'suggest', 'SKILL.md')) || existsSync(join(proj, '.claude', 'skills', 'orient', 'SKILL.md')), 'el resto sí');
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('AGENT_HARNESS_EXTERNAL_OFFLINE solo vale con 1, true o yes: 0 o false no apagan la red', async () => {
  const { defaultDownload } = await import('../scripts/lib/external-install.js');
  for (const value of ['0', 'false', '']) {
    process.env.AGENT_HARNESS_EXTERNAL_OFFLINE = value;
    let called = false;
    try {
      await defaultDownload({ entry: entry(), dest: join(project(), 'x'), fetchImpl: async () => { called = true; return new Response('', { status: 500 }); } });
    } catch { /* lo que importa es si intentó la red */ }
    assert.equal(called, true, `con AGENT_HARNESS_EXTERNAL_OFFLINE=${JSON.stringify(value)} tendría que intentar la red`);
  }
  for (const value of ['1', 'true', 'yes']) {
    process.env.AGENT_HARNESS_EXTERNAL_OFFLINE = value;
    const r = await defaultDownload({ entry: entry(), dest: join(project(), 'x'), fetchImpl: async () => { throw new Error('no debería llamar'); } });
    assert.equal(r.ok, false);
    assert.match(r.reason, /sin conexión/);
  }
  delete process.env.AGENT_HARNESS_EXTERNAL_OFFLINE;
});
