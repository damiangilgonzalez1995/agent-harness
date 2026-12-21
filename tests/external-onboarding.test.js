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
  const cwd = mkdtempSync(join(tmpdir(), 'rsc-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(ok), externalCatalog: CATALOG });
  assert.ok(existsSync(join(cwd, '.rsc', 'skills', 'ext-skill', 'SKILL.md')));
  assert.deepEqual(verifyOnboarding(cwd, plan, planId, { externalCatalog: CATALOG }), []);
});

test('onboarding sin red: la externa se salta, el resto se instala y el onboarding NO se revierte', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'rsc-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  const receipt = await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(offline), externalCatalog: CATALOG });
  assert.equal(receipt.acceptedPlanId, planId);
  assert.equal(existsSync(join(cwd, '.rsc', 'skills', 'ext-skill')), false, 'la externa no está');
  assert.ok(existsSync(join(cwd, '.codex', 'rsc', 'orient', 'SKILL.md')), 'lo demás sí');
  assert.ok(readManifest(cwd).onboarding, 'y el recibo quedó escrito');
  assert.deepEqual(verifyOnboarding(cwd, plan, planId, { externalCatalog: CATALOG }), [], 'faltar una externa es un problema de descarga, no de plan');
});

test('un fallo de descarga no oculta que falte una skill PROPIA del plan', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'rsc-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(offline), externalCatalog: CATALOG });
  rmSync(join(cwd, '.codex', 'rsc', 'orient'), { recursive: true, force: true });
  const { readState } = await import('../scripts/lib/state.js');
  const { targetPaths } = await import('../targets/index.js');
  const file = targetPaths('codex', undefined, cwd).stateFile;
  const state = readState(file);
  delete state.skills.orient;
  writeFileSync(file, JSON.stringify(state));
  assert.ok(verifyOnboarding(cwd, plan, planId, { externalCatalog: CATALOG }).some((d) => d.includes('installed skills differ')));
});

test('una externa instalada que el plan no nombra sí es una diferencia', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'rsc-ext-onboard-'));
  const { plan, planId } = planWithExternal(cwd);
  await applyAcceptedOnboarding({ cwd, plan, planId, apply: applyWith(ok), externalCatalog: CATALOG });
  const without = { ...plan, policy: { ...plan.policy, skills: plan.policy.skills.filter((id) => id !== 'ext-skill') } };
  assert.ok(verifyOnboarding(cwd, without, planId, { externalCatalog: CATALOG }).length > 0);
});
