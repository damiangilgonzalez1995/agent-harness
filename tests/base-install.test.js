import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { skillsForProfile } from '../scripts/lib/manifest.js';
import { buildTextCorpus, cosine } from '../scripts/lib/text-rank.js';

// The base install is the one set every agent-harness user pays for on every turn, whether or not a skill
// fires (P5). Two things about it were declared and unchecked until this file existed: WHICH skills
// it contains, and that the menu label and the README say the same thing the manifest says. A
// hand-kept enumeration in a label is parallel accounting (P3) and it lies quietly.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
const harnessCli = readFileSync(join(ROOT, 'scripts/agent-harness.js'), 'utf8');
const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');

// The set, spelled out once. Changing the base install means changing this line ON PURPOSE.
const BASE = ['bro', 'eli5', 'hardening', 'harness', 'init', 'orient', 'show-me', 'suggest', 'teach', 'tunel-ngrok', 'unslop', 'no-me-rayes', 'overview', 'sweep', 'redesign', 'pr', 'retro', 'copypasta', 'buenas-noches', 'eval-agentes', 'presentaciones-web'];

test('the base install is exactly the declared set', () => {
  assert.deepEqual(skillsForProfile(manifest, 'minimal').sort(), [...BASE].sort());
});

test('the permanent floor stays inside the base install', async () => {
  const { DEFAULT_SKILL_FLOOR } = await import('../scripts/lib/default-skill-floor.js');
  // The floor is what gets installed no matter what the user picked. A floor skill outside the
  // base set would mean "Base install" quietly installs something the base set does not name.
  for (const id of DEFAULT_SKILL_FLOOR) assert.ok(BASE.includes(id), `floor skill outside base: ${id}`);
});

test('a skill that joins the base also reaches the projects that already exist', async () => {
  const { DEFAULT_SKILL_FLOOR } = await import('../scripts/lib/default-skill-floor.js');
  // The profile only decides a NEW install; an update (`sync`) rebuilds from what the project
  // declared plus the floor. `copypasta` joined the base without joining the floor, so every new
  // project got it and no existing one did, after the update that was supposed to bring it.
  // These six predate the rule and stay new-install only, on purpose. Anything else in the base
  // must be in the floor, or be added here as a decision.
  const NEW_INSTALLS_ONLY = ['eli5', 'harness', 'init', 'show-me', 'teach', 'unslop'];
  const unreachable = BASE.filter((id) => !DEFAULT_SKILL_FLOOR.includes(id) && !NEW_INSTALLS_ONLY.includes(id));
  assert.deepEqual(unreachable, [], `base skills an update never installs: ${unreachable.join(', ')}`);
});

test('the wizard label is read from the profile, not enumerated by hand', () => {
  const line = harnessCli.split('\n').find((l) => l.includes("key: 'base'"));
  assert.ok(line, "the wizard still offers a 'base' choice");
  assert.match(line, /baseIds\.length/, 'the label counts the real profile');
  // MUTANT: re-hardcoding the roster in the label is the regression this guards.
  for (const id of BASE) {
    assert.doesNotMatch(line, new RegExp(`\\b${id}\\b`), `label hardcodes ${id} instead of reading the profile`);
  }
});

test('the README names every base skill on its minimal-profile line', () => {
  const line = readme.split('\n').find((l) => l.includes('--profile minimal'));
  assert.ok(line, 'the README still documents the minimal profile');
  const missing = BASE.filter((id) => !line.includes(id));
  assert.deepEqual(missing, [], `README minimal line is missing: ${missing.join(', ')}`);
});

test('no two base skills compete for the same request', () => {
  // The catalog at large tolerates description overlap up to 0.74 (linkedin-carousels ↔
  // linkedin-content). The base set does not get that slack: two owners for one request, in the
  // set every user has installed, is a routing coin flip paid on every turn. Highest pair today:
  // harness ↔ init at 0.30.
  const CEILING = 0.5;
  const corpus = buildTextCorpus(manifest.skills);
  const offenders = [];
  for (let i = 0; i < BASE.length; i += 1) {
    for (let j = i + 1; j < BASE.length; j += 1) {
      const score = cosine(corpus.vectors.get(BASE[i]), corpus.vectors.get(BASE[j]));
      if (score >= CEILING) offenders.push(`${BASE[i]} ↔ ${BASE[j]} (${score.toFixed(2)})`);
    }
  }
  assert.deepEqual(offenders, [], `base-install description collisions: ${offenders.join(', ')}`);
});

test('the boundary between the two writing skills is declared on both sides', () => {
  // A one-sided boundary is not a boundary: whichever description the ranker happens to like wins.
  const bro = readFileSync(join(ROOT, 'skills/bro/SKILL.md'), 'utf8');
  const unslop = readFileSync(join(ROOT, 'skills/unslop/SKILL.md'), 'utf8');
  assert.match(bro, /`unslop`/, 'bro points at unslop');
  assert.match(unslop, /`bro`/, 'unslop points at bro');
  const broCases = readFileSync(join(ROOT, 'skills/bro/evals/cases.yaml'), 'utf8');
  const unslopCases = readFileSync(join(ROOT, 'skills/unslop/evals/cases.yaml'), 'utf8');
  assert.match(broCases, /route_to: "unslop"/, 'bro has a negative that routes to unslop');
  assert.match(unslopCases, /route_to: "bro"/, 'unslop has a negative that routes to bro');
});

test('a policy with plugins writes enabledPlugins into .claude/settings.json', async () => {
  // Un plugin cualquiera que el harness no haya retirado: superpowers ya no lo activa nadie (ADR-002).
  const { mkdtempSync, mkdirSync, existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { wireHook } = await import('../targets/claude.js');

  const root = mkdtempSync(join(tmpdir(), 'agent-harness-base-install-'));
  mkdirSync(join(root, '.claude'), { recursive: true });
  const hookTarget = join(root, '.claude', 'settings.json');
  const paths = {
    projectRoot: root,
    hookTarget,
    skillDir: (id) => join(root, '.claude', 'skills', id),
  };
  mkdirSync(paths.skillDir('suggest'), { recursive: true });

  wireHook(paths, undefined, { codeHooks: true, plugins: ['skins@hellosverre-mods'] });

  assert.ok(existsSync(hookTarget), 'settings.json was written');
  const settings = JSON.parse(readFileSync(hookTarget, 'utf8'));
  assert.equal(settings.enabledPlugins['skins@hellosverre-mods'], true);
});

// Migración (ADR-002): un proyecto que el harness ya dejó con superpowers activado lo pierde en el siguiente
// install/update, aunque el recibo del onboarding aceptado (hash-checked, no se reescribe) lo siga trayendo.
test('wireHook quita superpowers de enabledPlugins aunque policy.plugins y settings.json lo traigan', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { wireHook, CLAUDE_CODE_MODS } = await import('../targets/claude.js');

  const root = mkdtempSync(join(tmpdir(), 'agent-harness-retire-sp-'));
  mkdirSync(join(root, '.claude'), { recursive: true });
  const hookTarget = join(root, '.claude', 'settings.json');
  writeFileSync(hookTarget, JSON.stringify({ enabledPlugins: { 'superpowers@claude-plugins-official': true, 'skins@hellosverre-mods': true } }));
  const paths = { projectRoot: root, hookTarget, skillDir: (id) => join(root, '.claude', 'skills', id) };
  mkdirSync(paths.skillDir('suggest'), { recursive: true });

  wireHook(paths, undefined, { codeHooks: true, plugins: ['superpowers@claude-plugins-official', 'skins@hellosverre-mods'] });

  const settings = JSON.parse(readFileSync(hookTarget, 'utf8'));
  assert.ok(!('superpowers@claude-plugins-official' in settings.enabledPlugins), 'la clave ya no existe');
  assert.equal(settings.enabledPlugins['skins@hellosverre-mods'], true, 'lo que no se retiró se queda');
  for (const { id } of CLAUDE_CODE_MODS) assert.equal(settings.enabledPlugins[id], true, `el mod ${id} sigue activo`);
});

test('wireHook no toca ~/.claude: con un CLAUDE_CONFIG_DIR de prueba, queda tal cual', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, readdirSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { wireHook } = await import('../targets/claude.js');

  const root = mkdtempSync(join(tmpdir(), 'agent-harness-retire-home-'));
  const cfg = mkdtempSync(join(tmpdir(), 'agent-harness-retire-cfg-'));
  mkdirSync(join(cfg, 'plugins'), { recursive: true });
  const userSettings = JSON.stringify({ enabledPlugins: { 'superpowers@claude-plugins-official': true } });
  const installed = JSON.stringify({ version: 2, plugins: { 'superpowers@claude-plugins-official': [{ scope: 'user' }] } });
  writeFileSync(join(cfg, 'settings.json'), userSettings);
  writeFileSync(join(cfg, 'plugins', 'installed_plugins.json'), installed);
  mkdirSync(join(root, '.claude'), { recursive: true });
  const hookTarget = join(root, '.claude', 'settings.json');
  const paths = { projectRoot: root, hookTarget, skillDir: (id) => join(root, '.claude', 'skills', id) };
  mkdirSync(paths.skillDir('suggest'), { recursive: true });
  const prev = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = cfg;
  try {
    wireHook(paths, undefined, { codeHooks: true, plugins: ['superpowers@claude-plugins-official'] });
  } finally {
    if (prev === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = prev;
  }
  assert.equal(readFileSync(join(cfg, 'settings.json'), 'utf8'), userSettings);
  assert.equal(readFileSync(join(cfg, 'plugins', 'installed_plugins.json'), 'utf8'), installed);
  assert.deepEqual(readdirSync(cfg).sort(), ['plugins', 'settings.json']);
});

test('cada install deja activados los mods de Claude Code y respeta un false puesto a mano', async () => {
  const { mkdtempSync, mkdirSync, readFileSync, writeFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { wireHook, CLAUDE_CODE_MODS } = await import('../targets/claude.js');

  const root = mkdtempSync(join(tmpdir(), 'agent-harness-mods-'));
  mkdirSync(join(root, '.claude'), { recursive: true });
  const hookTarget = join(root, '.claude', 'settings.json');
  writeFileSync(hookTarget, JSON.stringify({ enabledPlugins: { 'cache-tax@claude-code-mods': false } }));
  const paths = { projectRoot: root, hookTarget, skillDir: (id) => join(root, '.claude', 'skills', id) };
  mkdirSync(paths.skillDir('suggest'), { recursive: true });

  // Sin flujo de código: los mods no dependen del plan.
  wireHook(paths, undefined, { codeHooks: false });
  const settings = JSON.parse(readFileSync(hookTarget, 'utf8'));
  assert.deepEqual(CLAUDE_CODE_MODS.map((m) => m.id).sort(),
    ['cache-tax@claude-code-mods', 'context-bar@harness-mods', 'savvy-progress@claude-kit', 'skins@hellosverre-mods', 'where-am-i@harness-mods']);
  for (const { id, marketplace, repo } of CLAUDE_CODE_MODS) {
    assert.deepEqual(settings.extraKnownMarketplaces[marketplace], { source: { source: 'github', repo } });
    assert.equal(settings.enabledPlugins[id], id === 'cache-tax@claude-code-mods' ? false : true);
  }
});

test('un mod retirado del harness desaparece de enabledPlugins al reinstalar', async () => {
  const { mkdtempSync, mkdirSync, readFileSync, writeFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { wireHook, RETIRED_CLAUDE_CODE_MODS } = await import('../targets/claude.js');

  const root = mkdtempSync(join(tmpdir(), 'agent-harness-mods-retired-'));
  mkdirSync(join(root, '.claude'), { recursive: true });
  const hookTarget = join(root, '.claude', 'settings.json');
  writeFileSync(hookTarget, JSON.stringify({ enabledPlugins: { 'modelo-justo@harness-mods': true, 'otro@ajeno': true } }));
  const paths = { projectRoot: root, hookTarget, skillDir: (id) => join(root, '.claude', 'skills', id) };
  mkdirSync(paths.skillDir('suggest'), { recursive: true });

  wireHook(paths, undefined, { codeHooks: false });
  const settings = JSON.parse(readFileSync(hookTarget, 'utf8'));
  assert.ok(RETIRED_CLAUDE_CODE_MODS.includes('modelo-justo@harness-mods'));
  assert.equal('modelo-justo@harness-mods' in settings.enabledPlugins, false);
  assert.equal(settings.enabledPlugins['otro@ajeno'], true);
});
