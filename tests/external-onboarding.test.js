import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeOnboarding, scanProject, buildOnboardingPlan, identifyPlan } from '../scripts/lib/onboarding.js';
import { applyAcceptedOnboarding, verifyOnboarding } from '../scripts/lib/onboarding-apply.js';
import { applyInstall } from '../scripts/install-apply.js';
import { readManifest } from '../scripts/lib/manifest-file.js';

// Una skill externa que entra en el plan aceptado (por el perfil de su dominio) no puede hacer que un
// onboarding sin red se revierta entero: sin conexión se salta esa skill y el resto se instala (ADR-001 D2).
// Aquí la descarga es un doble; ningún test de este fichero toca la red.

const SHA = 'a'.repeat(40);
const entry = {
  id: 'ext-skill',
  repo: 'acme/skills',
  commit: SHA,
  path: 'skills/ext',
  license: 'MIT',
  description: 'Skill externa de prueba que entra en el plan de onboarding.',
  files: [{ path: 'SKILL.md', sha256: 'c'.repeat(64) }],
};

const CATALOG = [entry];

const planWithExternal = (cwd) => {
  const record = normalizeOnboarding({ technicalLevel: 'mixed', accompaniment: 'L1', projectKind: 'operations', goal: 'Run an operations desk', targets: ['codex'] });
  const plan = buildOnboardingPlan(record, scanProject(cwd));
  plan.policy.skills = [...plan.policy.skills, 'ext-skill'].sort();
  return { plan, planId: identifyPlan(plan) };
};

const applyWith = (download) => (args) => applyInstall({ ...args, external: { catalog: [entry], notify: () => {}, download } });
const ok = async ({ dest }) => { mkdirSync(dest, { recursive: true }); writeFileSync(join(dest, 'SKILL.md'), '# ext\n'); return { ok: true }; };
const offline = async () => ({ ok: false, reason: 'sin conexión' });

test('onboarding con una externa que se descarga: se instala y la verificación cuadra', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(ok), externalCatalog: CATALOG });
  assert.ok(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill', 'SKILL.md')));
  assert.deepEqual(verifyOnboarding(cwd, plan, planId, { externalCatalog: CATALOG }), []);
});

test('onboarding sin red: la externa se salta, el resto se instala y el onboarding NO se revierte', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  const receipt = await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(offline), externalCatalog: CATALOG });
  assert.equal(receipt.acceptedPlanId, planId);
  assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', 'ext-skill')), false, 'la externa no está');
  assert.ok(existsSync(join(cwd, '.codex', 'agent-harness', 'orient', 'SKILL.md')), 'lo demás sí');
  assert.ok(readManifest(cwd).onboarding, 'y el recibo quedó escrito');
  assert.deepEqual(verifyOnboarding(cwd, plan, planId, { externalCatalog: CATALOG }), [], 'faltar una externa es un problema de descarga, no de plan');
});

test('un fallo de descarga no oculta que falte una skill PROPIA del plan', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(offline), externalCatalog: CATALOG });
  rmSync(join(cwd, '.codex', 'agent-harness', 'orient'), { recursive: true, force: true });
  const { readState } = await import('../scripts/lib/state.js');
  const { targetPaths } = await import('../targets/index.js');
  const file = targetPaths('codex', undefined, cwd).stateFile;
  const state = readState(file);
  delete state.skills.orient;
  writeFileSync(file, JSON.stringify(state));
  assert.ok(verifyOnboarding(cwd, plan, planId, { externalCatalog: CATALOG }).some((d) => d.includes('installed skills differ')));
});

test('una externa instalada que el plan no nombra sí es una diferencia', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(ok), externalCatalog: CATALOG });
  const without = { ...plan, policy: { ...plan.policy, skills: plan.policy.skills.filter((id) => id !== 'ext-skill') } };
  assert.ok(verifyOnboarding(cwd, without, planId, { externalCatalog: CATALOG }).length > 0);
});

// ---------------------------------------------------------------------------------------------------
// Con las externas REALES del catálogo en el perfil de software (tdd, diagnosing-bugs, codebase-design; ADR-002):
// sus rutas entran en `governedPaths` del plan, así que el recibo y la verificación tienen que tolerar que una
// externa no se haya podido bajar, y que se baje después.
// ---------------------------------------------------------------------------------------------------

import { execFileSync } from 'node:child_process';
import { readState } from '../scripts/lib/state.js';
import { targetPaths } from '../targets/index.js';

const REAL = ['tdd', 'diagnosing-bugs', 'codebase-design'];
const softwarePlan = () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-ext-real-'));
  execFileSync('git', ['init', '-q'], { cwd });
  writeFileSync(join(cwd, 'package.json'), '{"name":"web"}\n');
  const record = normalizeOnboarding({ technicalLevel: 'technical', accompaniment: 'L1', projectKind: 'software', softwareScope: 'growing', goal: 'construir la api de cobros', targets: ['claude'] });
  const plan = buildOnboardingPlan(record, scanProject(cwd));
  return { cwd, plan, planId: identifyPlan(plan) };
};
const applyReal = (download) => (args) => applyInstall({ ...args, external: { notify: () => {}, download } });
const okReal = async ({ entry, dest }) => { mkdirSync(dest, { recursive: true }); writeFileSync(join(dest, 'SKILL.md'), `# ${entry.id}\n`); return { ok: true }; };

test('el plan de software trae las externas reales y sus rutas gobernadas', () => {
  const { plan } = softwarePlan();
  for (const id of REAL) {
    assert.ok(plan.policy.skills.includes(id), `${id} en el plan`);
    assert.ok(plan.governedPaths.some((p) => p.endsWith(`/${id}`)), `${id} en las rutas gobernadas`);
  }
});

test('onboarding de software sin red: las externas del perfil se saltan y el onboarding NO se revierte', async () => {
  const { cwd, plan, planId } = softwarePlan();
  const receipt = await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyReal(offline) });
  assert.equal(receipt.acceptedPlanId, planId);
  for (const id of REAL) assert.equal(existsSync(join(cwd, '.agent-harness', 'skills', id)), false, `${id} no se bajó`);
  assert.ok(existsSync(join(cwd, '.claude', 'skills', 'implement')), 'el resto sí');
  assert.deepEqual(verifyOnboarding(cwd, plan, planId), []);
});

test('onboarding de software con red: las externas se instalan y la verificación cuadra', async () => {
  const { cwd, plan, planId } = softwarePlan();
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyReal(okReal) });
  for (const id of REAL) assert.ok(existsSync(join(cwd, '.claude', 'skills', id, 'SKILL.md')), `${id} instalada`);
  assert.deepEqual(verifyOnboarding(cwd, plan, planId), []);
});

test('sin red al onboarding y con red en el update siguiente: la verificación sigue cuadrando', async () => {
  const { cwd, plan, planId } = softwarePlan();
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyReal(offline) });
  await applyInstall({ cwd, target: 'claude', skillIds: [...plan.policy.skills], policy: plan.policy, operation: 'sync', external: { notify: () => {}, download: okReal } });
  for (const id of REAL) assert.ok(existsSync(join(cwd, '.claude', 'skills', id, 'SKILL.md')), `${id} llegó con el update`);
  // Un sync cambia siempre el estado y el .gitignore (eso ya es así para cualquier skill); lo que no puede
  // aparecer es una diferencia por las rutas de las externas.
  const differences = verifyOnboarding(cwd, plan, planId);
  assert.deepEqual(differences.filter((d) => REAL.some((id) => d.includes(id)) || d.includes('external.lock')), [], 'bajar una externa después no es una desviación del plan');
});

test('una skill PROPIA del plan que falta sigue siendo una diferencia aunque las externas falten también', async () => {
  const { cwd, plan, planId } = softwarePlan();
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyReal(offline) });
  rmSync(join(cwd, '.agent-harness', 'skills', 'implement'), { recursive: true, force: true });
  const file = targetPaths('claude', undefined, cwd).stateFile;
  const state = readState(file);
  delete state.skills.implement;
  writeFileSync(file, JSON.stringify(state));
  assert.ok(verifyOnboarding(cwd, plan, planId).length > 0);
});
