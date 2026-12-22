import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wireHook, CLAUDE_CODE_MODS, OPTIONAL_PLUGINS, optionalPluginsFor } from '../targets/claude.js';
import { applyInstall } from '../scripts/install-apply.js';
import { pendingPlugins, pluginCommands, pluginNotice } from '../targets/plugin-check.mjs';

// Plugins de terceros (floorplan, openaeo, web-agent-testers; issue #66, ADR-001 D5). No pasan por el
// descargador: se declaran en .claude/settings.json y es Claude Code quien los instala. A diferencia de
// los mods de CLAUDE_CODE_MODS (que van siempre), estos acompañan a la skill de su dominio: solo se
// declaran si esa skill está en la instalación, o si el plan los pide por nombre (`policy.plugins`).
// Claude Code admite fijar un marketplace de GitHub a un commit con `ref` (v2.1.324 o posterior), así
// que se fijan; el repo de cada uno trae su propio marketplace.json y el plugin va por ruta relativa
// dentro de él, de modo que fijar el marketplace fija también el plugin.
const SHA = /^[0-9a-f]{40}$/;
const byId = Object.fromEntries(OPTIONAL_PLUGINS.map((p) => [p.id, p]));
const FLOORPLAN = 'floorplan@floorplan';
const OPENAEO = 'openaeo@jam';
const TESTERS = 'web-agent-testers@web-agent-testers';

function project(settings = {}) {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-optplug-'));
  mkdirSync(join(root, '.claude'), { recursive: true });
  const hookTarget = join(root, '.claude', 'settings.json');
  writeFileSync(hookTarget, JSON.stringify(settings));
  const paths = { projectRoot: root, hookTarget, skillDir: (id) => join(root, '.claude', 'skills', id) };
  mkdirSync(paths.skillDir('suggest'), { recursive: true });
  return { root, paths, read: () => JSON.parse(readFileSync(hookTarget, 'utf8')) };
}

test('la lista declara los tres plugins, cada uno con repo, licencia MIT y un SHA completo', () => {
  assert.deepEqual(OPTIONAL_PLUGINS.map((p) => p.id).sort(), [FLOORPLAN, OPENAEO, TESTERS].sort());
  assert.equal(byId[FLOORPLAN].repo, 'haydenschmitty/floorplan');
  assert.equal(byId[OPENAEO].repo, 'wespreadjam/openaeo');
  assert.equal(byId[TESTERS].repo, 'pierridotite/web-agent-testers');
  for (const p of OPTIONAL_PLUGINS) {
    assert.equal(p.id, `${p.id.split('@')[0]}@${p.marketplace}`, 'el id lleva el nombre del marketplace');
    assert.match(p.sha, SHA, `${p.id}: SHA completo, nunca rama ni tag`);
    assert.equal(p.license, 'MIT', `${p.id}: licencia comprobada en su repo`);
    assert.ok(Array.isArray(p.withSkills) && p.withSkills.length > 0, `${p.id}: a qué skill acompaña`);
  }
});

test('no se mezclan con los mods que van siempre', () => {
  const mods = new Set(CLAUDE_CODE_MODS.map((m) => m.id));
  const markets = new Set(CLAUDE_CODE_MODS.map((m) => m.marketplace));
  for (const p of OPTIONAL_PLUGINS) {
    assert.ok(!mods.has(p.id), `${p.id} no es un mod fijo`);
    assert.ok(!markets.has(p.marketplace), `${p.marketplace} no choca con un marketplace de los mods`);
  }
});

test('una instalación normal no activa ninguno ni declara su marketplace', () => {
  const p = project();
  wireHook(p.paths, undefined, { codeHooks: false });
  const s = p.read();
  for (const { id, marketplace } of OPTIONAL_PLUGINS) {
    assert.equal(id in s.enabledPlugins, false, `${id} no está activado`);
    assert.equal(marketplace in s.extraKnownMarketplaces, false, `${marketplace} no está declarado`);
  }
});

test('con la skill de su dominio en la instalación, solo ese plugin se activa y su marketplace queda fijado al commit', () => {
  const p = project();
  wireHook(p.paths, undefined, { codeHooks: false, skillIds: ['revision-interfaz', 'orient'] });
  const s = p.read();
  const t = byId[TESTERS];
  assert.equal(s.enabledPlugins[TESTERS], true);
  assert.deepEqual(s.extraKnownMarketplaces[t.marketplace], { source: { source: 'github', repo: t.repo, ref: t.sha } });
  assert.equal(FLOORPLAN in s.enabledPlugins, false);
  assert.equal(OPENAEO in s.enabledPlugins, false);
});

test('optionalPluginsFor sigue a las skills y no devuelve nada sin ellas', () => {
  assert.deepEqual(optionalPluginsFor([]), []);
  assert.deepEqual(optionalPluginsFor(['orient', 'bro']), []);
  assert.deepEqual(optionalPluginsFor(undefined), []);
  const all = optionalPluginsFor(OPTIONAL_PLUGINS.flatMap((p) => p.withSkills)).map((p) => p.id).sort();
  assert.deepEqual(all, [FLOORPLAN, OPENAEO, TESTERS].sort());
});

test('pedir un plugin por nombre en el plan (policy.plugins) lo activa y fija su marketplace', () => {
  const p = project();
  wireHook(p.paths, undefined, { codeHooks: false, plugins: [OPENAEO] });
  const s = p.read();
  const o = byId[OPENAEO];
  assert.equal(s.enabledPlugins[OPENAEO], true);
  assert.deepEqual(s.extraKnownMarketplaces[o.marketplace], { source: { source: 'github', repo: o.repo, ref: o.sha } });
  assert.equal(TESTERS in s.enabledPlugins, false);
});

test('un `false` puesto a mano se respeta, venga el plugin de la skill o del plan', () => {
  const p = project({ enabledPlugins: { [TESTERS]: false, [OPENAEO]: false } });
  wireHook(p.paths, undefined, { codeHooks: false, skillIds: ['revision-interfaz'], plugins: [OPENAEO] });
  const s = p.read();
  assert.equal(s.enabledPlugins[TESTERS], false);
  assert.equal(s.enabledPlugins[OPENAEO], false);
});

test('al reinstalar, un pin nuestro se sube al commit actual; una rama o un repo ajeno no se tocan', () => {
  const t = byId[TESTERS];
  const old = 'a'.repeat(40);
  const p = project({ extraKnownMarketplaces: { [t.marketplace]: { source: { source: 'github', repo: t.repo, ref: old } } } });
  wireHook(p.paths, undefined, { codeHooks: false, skillIds: ['revision-interfaz'] });
  assert.equal(p.read().extraKnownMarketplaces[t.marketplace].source.ref, t.sha);

  const branch = project({ extraKnownMarketplaces: { [t.marketplace]: { source: { source: 'github', repo: t.repo, ref: 'main' } } } });
  wireHook(branch.paths, undefined, { codeHooks: false, skillIds: ['revision-interfaz'] });
  assert.equal(branch.read().extraKnownMarketplaces[t.marketplace].source.ref, 'main', 'lo que alguien puso a mano se queda');

  const fork = project({ extraKnownMarketplaces: { [t.marketplace]: { source: { source: 'github', repo: 'otro/fork', ref: old } } } });
  wireHook(fork.paths, undefined, { codeHooks: false, skillIds: ['revision-interfaz'] });
  assert.deepEqual(fork.read().extraKnownMarketplaces[t.marketplace].source, { source: 'github', repo: 'otro/fork', ref: old });
});

test('install: sin la skill no hay plugin; con ella sí, y el instalador no copia nada de él', async () => {
  const bare = mkdtempSync(join(tmpdir(), 'agent-harness-optplug-install-'));
  await applyInstall({ skillIds: ['orient', 'suggest'], target: 'claude', cwd: bare });
  const none = JSON.parse(readFileSync(join(bare, '.claude', 'settings.json'), 'utf8'));
  assert.equal(TESTERS in (none.enabledPlugins || {}), false);

  const ui = mkdtempSync(join(tmpdir(), 'agent-harness-optplug-install-'));
  await applyInstall({ skillIds: ['orient', 'suggest', 'revision-interfaz'], target: 'claude', cwd: ui });
  const got = JSON.parse(readFileSync(join(ui, '.claude', 'settings.json'), 'utf8'));
  assert.equal(got.enabledPlugins[TESTERS], true);
  assert.equal(got.extraKnownMarketplaces['web-agent-testers'].source.ref, byId[TESTERS].sha);
});

// ---- plugin-check: el aviso da el comando exacto, con el commit fijado ----

function checkProject(enabled, markets) {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-optplug-check-'));
  mkdirSync(join(root, '.claude'), { recursive: true });
  writeFileSync(join(root, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: enabled, extraKnownMarketplaces: markets }));
  const dir = mkdtempSync(join(tmpdir(), 'agent-harness-optplug-home-'));
  mkdirSync(join(dir, 'plugins'), { recursive: true });
  writeFileSync(join(dir, 'plugins', 'installed_plugins.json'), JSON.stringify({ version: 2, plugins: {} }));
  writeFileSync(join(dir, 'plugins', 'known_marketplaces.json'), JSON.stringify({}));
  return { root, dir };
}

test('plugin-check: un plugin opcional activado y no instalado aparece en el aviso, con el marketplace fijado al commit', () => {
  const t = byId[TESTERS];
  const { root, dir } = checkProject({ [TESTERS]: true }, { [t.marketplace]: { source: { source: 'github', repo: t.repo, ref: t.sha } } });
  const pending = pendingPlugins(root, dir);
  assert.deepEqual(pending.plugins, [TESTERS]);
  assert.deepEqual(pending.marketplaces, [{ name: t.marketplace, repo: t.repo, ref: t.sha }]);
  assert.deepEqual(pluginCommands(pending), [
    `claude plugin marketplace add ${t.repo}@${t.sha}`,
    `claude plugin install ${TESTERS} --scope user`,
  ]);
  assert.match(pluginNotice(pending), new RegExp(`claude plugin install ${TESTERS} --scope user`));
});

test('plugin-check: un marketplace sin ref (los mods) sigue dando el comando de siempre', () => {
  const { root, dir } = checkProject({ 'context-bar@harness-mods': true }, { 'harness-mods': { source: { source: 'github', repo: 'damiangilgonzalez1995/agent-harness' } } });
  const pending = pendingPlugins(root, dir);
  assert.deepEqual(pending.marketplaces, [{ name: 'harness-mods', repo: 'damiangilgonzalez1995/agent-harness' }]);
  assert.deepEqual(pluginCommands(pending)[0], 'claude plugin marketplace add damiangilgonzalez1995/agent-harness');
});

test('THIRD_PARTY_NOTICES los lista como plugins de terceros que no se distribuyen aquí, con repo, commit y licencia', () => {
  const notices = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.match(notices, /Third-party Claude Code plugins/);
  for (const p of OPTIONAL_PLUGINS) {
    assert.ok(notices.includes(`\`${p.id}\``), `${p.id} no aparece`);
    assert.ok(notices.includes(`github.com/${p.repo}`), `${p.id}: falta el repo`);
    assert.ok(notices.includes(p.sha.slice(0, 7)), `${p.id}: falta el commit corto`);
    assert.ok(notices.includes(p.license), `${p.id}: falta la licencia`);
  }
});
