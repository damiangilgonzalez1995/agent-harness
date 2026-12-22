import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { refreshRegistry, registryStatus } from '../scripts/lib/registry.js';

function tmp() { return mkdtempSync(join(tmpdir(), 'agent-harness-registry-')); }

function skill(root, id) {
  mkdirSync(join(root, 'skills', id), { recursive: true });
  writeFileSync(join(root, 'skills', id, 'SKILL.md'), `---\nname: ${id}\ndescription: "Use when ${id} is needed"\ntags: [test]\n---\n# ${id}\n`);
}

test('registry refresh writes deterministic json and markdown for project skills', () => {
  const project = tmp();
  const catalog = tmp();
  skill(catalog, 'fastapi');
  skill(catalog, 'sdd-init');
  mkdirSync(join(project, '.codex', 'agent-harness'), { recursive: true });
  writeFileSync(join(project, '.codex', 'agent-harness', '.agent-harness-state.json'), JSON.stringify({
    skills: { fastapi: { files: [] } }
  }));
  const manifest = {
    version: '0.1.0',
    skills: [
      { id: 'sdd-init', description: 'Use when calibrating SDD', tags: ['sdd'] },
      { id: 'fastapi', description: 'Use when building APIs', tags: ['python'] }
    ]
  };

  const first = refreshRegistry({ cwd: project, target: 'codex', manifest, catalogRoot: catalog });
  const second = refreshRegistry({ cwd: project, target: 'codex', manifest, catalogRoot: catalog });

  assert.deepEqual(second, first);
  assert.equal(first.counts.skills, 2);
  assert.deepEqual(first.skills.map((s) => s.id), ['fastapi', 'sdd-init']);
  assert.equal(first.skills[0].installed, true);
  assert.equal(first.skills[1].installed, false);
  assert.equal(first.skills[0].available, true);
  assert.match(first.skills[0].hash, /^[a-f0-9]{12}$/);
  assert.ok(existsSync(join(project, '.agent-harness', 'skill-registry.json')));
  assert.ok(readFileSync(join(project, '.agent-harness', 'skill-registry.md'), 'utf8').includes('| fastapi |'));
});

test('registry status reports missing and stale registries', () => {
  const project = tmp();
  const missing = registryStatus({ cwd: project });
  assert.equal(missing.exists, false);

  mkdirSync(join(project, '.agent-harness'), { recursive: true });
  writeFileSync(join(project, '.agent-harness', 'skill-registry.json'), JSON.stringify({ version: 1, skills: [] }));

  const present = registryStatus({ cwd: project });
  assert.equal(present.exists, true);
  assert.equal(present.counts.skills, 0);
});

// Una skill externa no tiene carpeta en el paquete: que no exista en catalogRoot no la hace «no disponible»,
// porque se descarga al instalarla. Y su ruta, mientras no esté instalada, no existe.
test('registry marks external skills as available and gives them no catalog path', () => {
  const project = tmp();
  const catalog = tmp();
  skill(catalog, 'fastapi');
  const manifest = {
    version: '0.1.0',
    skills: [
      { id: 'fastapi', description: 'Use when building APIs', tags: ['python'] },
      { id: 'externa-ui', description: 'Use when styling a UI', tags: ['ui'], source: 'external', upstream: 'acme/ui@ccccccc', license: 'MIT' },
    ],
  };
  const registry = refreshRegistry({ cwd: project, target: 'codex', manifest, catalogRoot: catalog });
  const external = registry.skills.find((s) => s.id === 'externa-ui');
  assert.equal(external.source, 'external');
  assert.equal(external.available, true);
  assert.equal(external.path, null);
  assert.equal(registry.skills.find((s) => s.id === 'fastapi').source, 'catalog');
  assert.equal(registry.counts.available, 2);
  assert.ok(readFileSync(join(project, '.agent-harness', 'skill-registry.md'), 'utf8').includes('| externa-ui | no | yes |'));
});
