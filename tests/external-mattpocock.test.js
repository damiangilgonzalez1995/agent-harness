import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadExternalCatalog, externalUpstream } from '../scripts/lib/external-catalog.js';
import { buildManifest } from '../scripts/build-manifest.js';

// Las tres skills de mattpocock/skills que sustituyen al plugin retirado (ADR-002, #62). Entran como externas
// (ADR-001): el paquete lleva dónde están y sus hashes, nunca su texto.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = loadExternalCatalog();
const byId = (id) => catalog.find((e) => e.id === id);

const EXPECTED = {
  tdd: { path: 'skills/engineering/tdd', files: ['SKILL.md', 'mocking.md', 'tests.md'] },
  'diagnosing-bugs': { path: 'skills/engineering/diagnosing-bugs', files: ['SKILL.md', 'scripts/hitl-loop.template.sh'] },
  'codebase-design': { path: 'skills/engineering/codebase-design', files: ['DEEPENING.md', 'DESIGN-IT-TWICE.md', 'SKILL.md'] },
};

test('tdd, diagnosing-bugs y codebase-design están fijadas a un commit de mattpocock/skills con licencia MIT', () => {
  for (const [id, want] of Object.entries(EXPECTED)) {
    const e = byId(id);
    assert.ok(e, `${id} falta en external/skills.json`);
    assert.equal(e.repo, 'mattpocock/skills');
    assert.match(e.commit, /^[0-9a-f]{40}$/, `${id}: SHA completo, nunca rama ni tag`);
    assert.equal(e.path, want.path);
    assert.equal(e.license, 'MIT');
    assert.deepEqual(e.files.map((f) => f.path).sort(), want.files, `${id}: ficheros fijados`);
    for (const f of e.files) assert.match(f.sha256, /^[0-9a-f]{64}$/);
  }
});

test('las tres van al mismo commit: se revisaron juntas y se suben juntas', () => {
  assert.equal(new Set(Object.keys(EXPECTED).map((id) => byId(id)?.commit)).size, 1);
});

test('agents/openai.yaml (metadatos de Codex) no se fija: ningún target lo usa', () => {
  for (const id of Object.keys(EXPECTED)) {
    assert.ok(!byId(id).files.some((f) => f.path.startsWith('agents/')), `${id} fija agents/`);
  }
});

test('ninguna de las tres tiene carpeta en skills/: su texto no viaja en el paquete', () => {
  for (const id of Object.keys(EXPECTED)) assert.equal(existsSync(join(ROOT, 'skills', id)), false, `skills/${id} existe`);
});

test('si tdd está en el catálogo externo, codebase-design también: su SKILL.md la llama', () => {
  // `tdd` dice «call the Skill tool with "codebase-design"» cuando la forma de la interfaz está en duda.
  // Sin ella, tdd apuntaría a algo que no está.
  if (byId('tdd')) assert.ok(byId('codebase-design'), 'tdd sin codebase-design');
});

test('la descripción es nuestra, cabe en 350 caracteres y separa con NOT de las vecinas', () => {
  const nots = {
    tdd: ['diagnosing-bugs', 'implement'],
    'diagnosing-bugs': ['error-handling', 'simplify-code', 'fable-operator'],
    'codebase-design': ['tdd', 'simplify-code'],
  };
  for (const [id, neighbours] of Object.entries(nots)) {
    const d = byId(id).description;
    assert.ok(d.length <= 350, `${id}: ${d.length} caracteres`);
    for (const n of neighbours) assert.match(d, new RegExp(`NOT [^.]*\\b${n}\\b`), `${id} no separa de ${n}`);
  }
});

test('el manifest las lista como externas con upstream y licencia', () => {
  const m = buildManifest();
  for (const id of Object.keys(EXPECTED)) {
    const s = m.skills.find((x) => x.id === id);
    assert.equal(s?.source, 'external', id);
    assert.equal(s.license, 'MIT');
    assert.equal(s.upstream, externalUpstream(byId(id)));
  }
});

test('THIRD_PARTY_NOTICES nombra las tres como «no distribuidas aquí» y cita el repo, el commit y la licencia', () => {
  const doc = readFileSync(join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  const i = doc.search(/^## mattpocock\/skills \(MIT\) — pinned skills, not distributed here/m);
  assert.ok(i >= 0, 'no hay bloque «mattpocock/skills (MIT) — pinned skills, not distributed here»');
  const rest = doc.slice(i + 3);
  const block = rest.slice(0, Math.max(rest.search(/^## /m), 0) || undefined);
  assert.match(block, /not distributed here/i);
  for (const id of Object.keys(EXPECTED)) assert.ok(block.includes('`' + id + '`'), id + ' no está en el bloque');
  assert.match(block, /MIT/);
  assert.ok(block.includes(byId('tdd').commit), 'falta el commit completo');
});

test('entran en los perfiles con flujo (core, ui, full) y no en minimal: un onboarding de software las planifica', async () => {
  const { skillsForProfile } = await import('../scripts/lib/manifest.js');
  const m = buildManifest();
  for (const id of Object.keys(EXPECTED)) {
    for (const p of ['core', 'ui', 'full']) assert.ok(skillsForProfile(m, p).includes(id), `${id} falta en ${p}`);
    assert.ok(!skillsForProfile(m, 'minimal').includes(id), `${id} no debe ir en minimal (sin gate no hay flujo)`);
  }
  const { buildOnboardingPlan, scanProject } = await import('../scripts/lib/onboarding.js');
  const plan = buildOnboardingPlan(
    { schemaVersion: 1, technicalLevel: 'technical', accompaniment: 'L1', projectKind: 'software', softwareScope: 'growing',
      goal: 'construir la api de cobros', targets: ['claude'] },
    { schemaVersion: 1, signals: ['manifest:go.mod'], stacks: ['go'], complexitySignals: [], sourceFileCount: 40, parentHarness: null },
  );
  for (const id of Object.keys(EXPECTED)) assert.ok(plan.policy.skills.includes(id), `el plan no trae ${id}`);
  assert.ok(typeof scanProject === 'function');
});
