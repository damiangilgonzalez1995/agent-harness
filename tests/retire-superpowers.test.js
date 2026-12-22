import './helpers/offline.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildOnboardingPlan, identifyPlan, normalizeOnboarding, scanProject } from '../scripts/lib/onboarding.js';
import { applyAcceptedOnboarding } from '../scripts/lib/onboarding-apply.js';
import { readManifest } from '../scripts/lib/manifest-file.js';

// ADR-002: superpowers sale del harness. Un proyecto que ya lo tenía activado (porque el onboarding de antes
// lo declaraba) tiene que salir limpio del próximo update: sin la clave en settings.json, sin avisos de
// «plugin sin instalar», sin repetir el onboarding y sin tocar nada fuera del proyecto.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'scripts', 'agent-harness.js');
const SP = 'superpowers@claude-plugins-official';

// Un onboarding aceptado con la versión anterior del harness: el plan de ahora más lo que entonces escribía
// (el plugin en la política y su decisión), con la identidad recalculada como la calcularía aquella versión.
async function oldAcceptedProject() {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-retire-sp-'));
  execFileSync('git', ['init', '-q'], { cwd });
  writeFileSync(join(cwd, 'package.json'), '{"name":"web"}\n');
  const record = normalizeOnboarding({ technicalLevel: 'technical', accompaniment: 'L1', projectKind: 'software', softwareScope: 'growing', goal: 'construir la api de cobros', targets: ['claude'] });
  const plan = buildOnboardingPlan(record, scanProject(cwd));
  plan.policy.plugins = [SP];
  plan.decisions.push({ id: 'superpowers', kind: 'plugin', state: 'selected', reason: 'The planning and execution chain lives in the superpowers plugin, kept current by Claude Code.', reevaluateWhen: [] });
  plan.decisions.sort((a, b) => `${a.kind}:${a.id}`.localeCompare(`${b.kind}:${b.id}`));
  const planId = identifyPlan(plan);
  const before = process.env.AGENT_HARNESS_EXTERNAL_OFFLINE;
  process.env.AGENT_HARNESS_EXTERNAL_OFFLINE = '1';
  try { await applyAcceptedOnboarding({ cwd, plan, planId }); } finally {
    if (before === undefined) delete process.env.AGENT_HARNESS_EXTERNAL_OFFLINE; else process.env.AGENT_HARNESS_EXTERNAL_OFFLINE = before;
  }
  return { cwd, plan, planId };
}

function cli(cwd, args, home) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd, encoding: 'utf8',
    env: { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: join(home, '.claude'), AGENT_HARNESS_EXTERNAL_OFFLINE: '1' },
  });
}

function fakeUserHome() {
  const home = mkdtempSync(join(tmpdir(), 'agent-harness-retire-home-'));
  mkdirSync(join(home, '.claude', 'plugins'), { recursive: true });
  writeFileSync(join(home, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: { [SP]: true } }, null, 2));
  writeFileSync(join(home, '.claude', 'plugins', 'installed_plugins.json'), JSON.stringify({ version: 2, plugins: { [SP]: [{ scope: 'user' }] } }));
  return home;
}
const snapshot = (dir) => readdirSync(dir, { recursive: true }).sort().map((f) => {
  const p = join(dir, String(f));
  try { return `${f}:${readFileSync(p, 'utf8')}`; } catch { return String(f); }
});

test('un onboarding nuevo no deja ni rastro de superpowers', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-retire-new-'));
  const record = normalizeOnboarding({ technicalLevel: 'technical', accompaniment: 'L1', projectKind: 'software', softwareScope: 'growing', goal: 'construir la api de cobros', targets: ['claude'] });
  assert.doesNotMatch(JSON.stringify(buildOnboardingPlan(record, scanProject(cwd))), /superpowers/i);
});

test('el update de un proyecto con el plan viejo quita superpowers de settings.json y lo dice una vez', async () => {
  const { cwd } = await oldAcceptedProject();
  const settingsFile = join(cwd, '.claude', 'settings.json');
  assert.equal(JSON.parse(readFileSync(settingsFile, 'utf8')).enabledPlugins[SP], undefined, 'precondición: el onboarding de ahora ya lo quita al instalar');
  // Reponemos la situación de un proyecto que lo tenía activado de antes.
  const s = JSON.parse(readFileSync(settingsFile, 'utf8'));
  s.enabledPlugins = { ...s.enabledPlugins, [SP]: true };
  writeFileSync(settingsFile, JSON.stringify(s, null, 2));

  const home = fakeUserHome();
  const out = cli(cwd, ['sync', '--target', 'claude'], home);
  assert.equal(out.status, 0, out.stderr);
  assert.equal(JSON.parse(readFileSync(settingsFile, 'utf8')).enabledPlugins[SP], undefined, 'la clave ya no existe');
  const lines = out.stdout.split('\n').filter((l) => l.includes('superpowers'));
  assert.equal(lines.length, 1, `una sola línea sobre superpowers:\n${out.stdout}`);
  assert.match(lines[0], /claude plugin uninstall superpowers@claude-plugins-official/);

  // Sin superpowers activado, el update no dice nada del plugin.
  const again = cli(cwd, ['sync', '--target', 'claude'], home);
  assert.equal(again.status, 0, again.stderr);
  assert.doesNotMatch(again.stdout, /superpowers/);
});

test('el update no toca ~/.claude ni el recibo del onboarding aceptado, y no pide repetir el onboarding', async () => {
  const { cwd, planId } = await oldAcceptedProject();
  const home = fakeUserHome();
  const homeBefore = snapshot(join(home, '.claude'));
  const receiptBefore = JSON.stringify(readManifest(cwd).onboarding);

  const out = cli(cwd, ['sync', '--target', 'claude'], home);
  assert.equal(out.status, 0, out.stderr);
  assert.doesNotMatch(out.stdout + out.stderr, /AGENT_HARNESS_ONBOARDING_REQUIRED|AGENT_HARNESS_PLAN_CHANGED/);
  assert.deepEqual(snapshot(join(home, '.claude')), homeBefore, '~/.claude intacto');
  assert.equal(JSON.stringify(readManifest(cwd).onboarding), receiptBefore, 'el recibo aceptado no se reescribe (lo protege su hash)');
  assert.equal(readManifest(cwd).onboarding.acceptedPlanId, planId);

  // Y las órdenes de mantenimiento siguen disponibles: no se trata como un harness sin adoptar.
  const dry = cli(cwd, ['install', '--profile', 'core', '--dry-run', '--target', 'claude'], home);
  assert.equal(dry.status, 0, dry.stderr);
  assert.doesNotMatch(dry.stdout + dry.stderr, /AGENT_HARNESS_ONBOARDING_REQUIRED/);
});

test('el aviso de plugins sin instalar no pide instalar superpowers aunque el recibo viejo lo declare', async () => {
  const { cwd } = await oldAcceptedProject();
  const { pendingPlugins } = await import('../targets/plugin-check.mjs');
  const empty = mkdtempSync(join(tmpdir(), 'agent-harness-retire-empty-'));
  assert.ok(!pendingPlugins(cwd, empty).plugins.includes(SP));
  // Aunque alguien lo vuelva a escribir a mano, plugin-check no lo pide.
  const f = join(cwd, '.claude', 'settings.json');
  const s = JSON.parse(readFileSync(f, 'utf8'));
  s.enabledPlugins = { ...(s.enabledPlugins || {}), [SP]: true };
  writeFileSync(f, JSON.stringify(s));
  assert.ok(!pendingPlugins(cwd, empty).plugins.includes(SP));
  assert.ok(existsSync(join(cwd, '.agent-harness.json')));
});
