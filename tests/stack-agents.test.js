import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as agents from '../targets/agents.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_NEW = [
  'cpp-build-resolver', 'cpp-reviewer',
  'csharp-reviewer',
  'django-build-resolver', 'django-reviewer',
  'fastapi-reviewer',
  'flutter-build-resolver', 'flutter-reviewer',
  'frontend-reviewer',
  'go-build-resolver', 'go-reviewer',
  'java-build-resolver', 'java-reviewer',
  'kotlin-build-resolver', 'kotlin-reviewer',
  'mle-reviewer',
  'php-reviewer',
  'postgres-reviewer',
  'python-reviewer',
  'pytorch-build-resolver',
  'rag-reviewer',
  'react-build-resolver', 'react-reviewer',
  'rust-build-resolver', 'rust-reviewer',
  'spec-miner',
  'swift-build-resolver', 'swift-reviewer',
  'typescript-reviewer',
  'vue-reviewer',
].sort();

test('stack catalog exposes exactly the 30 approved new agents', () => {
  assert.equal(typeof agents.stackAgentNames, 'function');
  assert.deepEqual(agents.stackAgentNames().sort(), EXPECTED_NEW);
});

test('agent dependencies resolve exact, shared and explicit-only sets', () => {
  assert.equal(typeof agents.resolveAgentNames, 'function');
  assert.deepEqual(
    agents.resolveAgentNames(['django'], []).filter((id) => !agents.BASE_AGENT_NAMES.includes(id)).sort(),
    ['django-build-resolver', 'django-reviewer'],
  );
  assert.deepEqual(
    agents.resolveAgentNames(['java', 'spring-boot'], []).filter((id) => !agents.BASE_AGENT_NAMES.includes(id)).sort(),
    ['java-build-resolver', 'java-reviewer'],
  );
  assert.ok(!agents.resolveAgentNames([], []).includes('spec-miner'));
  assert.ok(agents.resolveAgentNames([], ['spec-miner']).includes('spec-miner'));
});

test('catalog validation enforces role gates and kills a broken mutant', () => {
  assert.equal(typeof agents.validateAgentCatalog, 'function');
  assert.deepEqual(agents.validateAgentCatalog(agents.stackAgents()), []);

  const [first, ...rest] = agents.stackAgents();
  const mutant = [{ ...first, desc: first.desc.replace(/\bNOT\b.*$/u, '') }, ...rest];
  const errors = agents.validateAgentCatalog(mutant);
  assert.ok(errors.some((e) => e.includes(first.name) && e.includes('NOT')));
});

test('reviewers declare read-only tools and resolvers declare a bounded write surface', () => {
  for (const agent of agents.stackAgents()) {
    assert.ok(['balanced', 'heavy'].includes(agent.tier), agent.name);
    assert.ok(agent.routing.should.length > 0, `${agent.name}: should route`);
    assert.ok(agent.routing.shouldNot.length > 0, `${agent.name}: should not route`);
    if (agent.role === 'reviewer') {
      assert.deepEqual(agent.tools, ['read', 'search'], agent.name);
    }
    if (agent.role === 'build-resolver') {
      assert.deepEqual(agent.tools, ['read', 'search', 'edit', 'shell'], agent.name);
    }
  }
});

test('Go, C++ and Python source receipts are dated and primary', () => {
  const receipts = JSON.parse(readFileSync(join(ROOT, 'targets', 'agent-sources.json'), 'utf8'));
  for (const id of ['go-reviewer', 'cpp-reviewer', 'python-reviewer']) {
    const receipt = receipts.find((entry) => entry.agent === id);
    assert.ok(receipt, id);
    assert.match(receipt.researchedAt, /^2026-09-02$/);
    assert.ok(receipt.sources.length >= 1);
    assert.ok(receipt.sources.every((source) => /^https:\/\/(go\.dev|isocpp\.github\.io|docs\.python\.org)\//.test(source.url)));
    assert.ok(receipt.sources.every((source) => source.coverage.length > 0));
  }
});

test('a requested stack agent renders natively with its declared tools on all 8 targets', () => {
  assert.equal(typeof agents.writeAgents, 'function');
  for (const target of agents.AGENT_TARGET_IDS) {
    const cwd = mkdtempSync(join(tmpdir(), `agent-harness-stack-${target}-`));
    const written = agents.writeAgents(target, cwd, 'balanced', ['go-reviewer']);
    assert.equal(written.length, 1, target);
    const path = agents.agentPath(target, cwd, 'go-reviewer');
    assert.ok(existsSync(path), `${target}: go-reviewer`);
    const text = readFileSync(path, 'utf8');
    assert.match(text, /go-reviewer/);
    if (path.endsWith('.json')) {
      assert.deepEqual(JSON.parse(text).tools, ['read', 'search']);
    } else if (path.endsWith('.toml')) {
      assert.match(text, /^tools = \["read", "search"\]$/m);
    } else if (target === 'opencode') {
      assert.match(text, /^tools:\n {2}read: true\n {2}search: true$/m);
    } else {
      assert.match(text, /^tools: \[read, search\]$/m);
    }
  }
});

test('the specialized bodies carry their discriminating stack attacks', () => {
  const cases = {
    'go-reviewer': [/goroutine lifetime/i, /errors\.Is/i, /interface nil/i],
    'cpp-reviewer': [/RAII/i, /moved-from/i, /exception guarantees/i],
    'python-reviewer': [/TaskGroup/i, /descriptor/i, /generator finalization/i],
    'mle-reviewer': [/temporal\/entity leakage/i, /fail open/i, /rollback without retraining/i],
    'spec-miner': [/extracted-draft/i, /40 files or 20,000 lines/i, /approved spec/i],
  };
  for (const [name, patterns] of Object.entries(cases)) {
    const body = agents.agentByName(name).body;
    for (const pattern of patterns) assert.match(body, pattern, `${name}: ${pattern}`);
  }
});

// #67 — el revisor de frontend es una cáscara fina sobre `revision-interfaz`: no trae reglas, manda
// cargar la skill. Su rol (`ui-reviewer`) lee, busca y ejecuta comandos, pero no edita.
const UI_TOOLS = ['read', 'search', 'shell'];

test('frontend-reviewer se instala con revision-interfaz y con ningún stack de código', () => {
  const extra = (skills) => agents.resolveAgentNames(skills, []).filter((id) => !agents.BASE_AGENT_NAMES.includes(id));
  assert.deepEqual(extra(['revision-interfaz']), ['frontend-reviewer']);
  assert.ok(!extra(['react', 'nextjs', 'vue-nuxt']).includes('frontend-reviewer'));
  assert.ok(agents.allAgentNames().includes('frontend-reviewer'));
});

test('el rol ui-reviewer acepta read+search+shell y rechaza edit, y exige su frontera', () => {
  const real = agents.agentByName('frontend-reviewer');
  assert.equal(real.role, 'ui-reviewer');
  assert.deepEqual(real.tools, UI_TOOLS);
  assert.deepEqual(agents.validateAgentCatalog([real]), []);

  const withEdit = { ...real, tools: [...UI_TOOLS, 'edit'] };
  assert.ok(agents.validateAgentCatalog([withEdit]).some((e) => e.includes('frontend-reviewer') && /ui-reviewer/.test(e) && /edit|tools/.test(e)));
  const readOnly = { ...real, tools: ['read', 'search'] };
  assert.ok(agents.validateAgentCatalog([readOnly]).some((e) => e.includes('frontend-reviewer')), 'sin shell no puede arrancar la web');
  const noBoundary = { ...real, desc: real.desc.replace(/\bNOT\b.*$/u, '') };
  assert.ok(agents.validateAgentCatalog([noBoundary]).some((e) => e.includes('NOT')));
});

test('la frontera dice lo que el revisor no es: arreglar, revisar código de framework, sustituir revision-de-cambios', () => {
  const { desc, routing } = agents.agentByName('frontend-reviewer');
  const boundary = desc.slice(desc.indexOf('NOT '));
  assert.match(boundary, /fix/i);
  assert.match(boundary, /framework/i);
  assert.match(boundary, /revision-de-cambios/);
  assert.ok(routing.should.some((c) => /antes de lanzar/i.test(c)), 'should: «revisa esta pantalla antes de lanzar»');
  assert.ok(routing.shouldNot.some((c) => /diff de este PR de Django/i.test(c)), 'shouldNot: «revisa el diff de este PR de Django»');
});

test('el cuerpo apunta a las skills y no copia ninguna regla de las mejor-*', () => {
  const { body } = agents.agentByName('frontend-reviewer');
  assert.match(body, /revision-interfaz/);
  assert.match(body, /revision-de-cambios/);
  assert.match(body, /\.scratch\/frontend-review\//);
  assert.match(body, /No revisado/);
  assert.ok(Buffer.byteLength(body, 'utf8') < 6500);
  // Ningún disparador de escalado de revision-interfaz ni regla de una skill dueña.
  for (const copied of [/prefers-reduced-motion/i, /320\s?px/i, /200\s?%/, /contraste/i, /foco visible/i, /nombre accesible/i, /ALTA/, /mejor-accesibilidad/]) {
    assert.doesNotMatch(body, copied, String(copied));
  }
});

test('frontend-reviewer se escribe en los 8 destinos con read, search y shell, sin edit', () => {
  for (const target of agents.AGENT_TARGET_IDS) {
    const cwd = mkdtempSync(join(tmpdir(), `agent-harness-ui-${target}-`));
    agents.writeAgents(target, cwd, 'balanced', ['frontend-reviewer']);
    const path = agents.agentPath(target, cwd, 'frontend-reviewer');
    assert.ok(existsSync(path), `${target}: frontend-reviewer`);
    const text = readFileSync(path, 'utf8');
    if (path.endsWith('.json')) {
      assert.deepEqual(JSON.parse(text).tools, UI_TOOLS);
    } else if (path.endsWith('.toml')) {
      assert.match(text, /^tools = \["read", "search", "shell"\]$/m);
    } else if (target === 'opencode') {
      assert.match(text, /^tools:\n {2}read: true\n {2}search: true\n {2}shell: true$/m);
    } else {
      assert.match(text, /^tools: \[read, search, shell\]$/m);
    }
  }
});
