import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeAgents, agentPath, BASE_AGENT_NAMES } from '../targets/agents.js';

// Issue #37. Reading a big file or folder only to answer a question needs no reasoning model.
// `lector-masivo` runs on the light tier (Haiku on Claude), reads and never edits: the main agent
// re-reads the file itself before touching it. The light tier is per-agent; the project tier
// (developer, refuters) keeps its floor of balanced.
const read = (target, cwd, name) => readFileSync(agentPath(target, cwd, name), 'utf8');

test('lector-masivo ships with the base agents', () => {
  assert.ok(BASE_AGENT_NAMES.includes('lector-masivo'));
});

test('on Claude it runs on Haiku whatever the project tier, and developer stays on Sonnet', () => {
  for (const tier of ['balanced', 'heavy']) {
    const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-lector-'));
    writeAgents('claude', cwd, tier, ['lector-masivo', 'developer']);
    assert.match(read('claude', cwd, 'lector-masivo'), /^model: haiku$/m);
    assert.doesNotMatch(read('claude', cwd, 'developer'), /haiku/i);
  }
});

test('it can only read: no Edit, Write or shell tools', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-lector-'));
  writeAgents('claude', cwd, 'balanced', ['lector-masivo']);
  const tools = read('claude', cwd, 'lector-masivo').match(/^tools: \[(.*)\]$/m)?.[1].split(', ');
  assert.deepEqual(tools, ['Read', 'Grep', 'Glob']);
});

test('Anthropic-backed targets get the Haiku id; targets with no verified light model fall back to balanced', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-lector-'));
  writeAgents('cursor', cwd, 'balanced', ['lector-masivo']);
  assert.match(read('cursor', cwd, 'lector-masivo'), /model: claude-haiku-4-5/);
  writeAgents('codex', cwd, 'balanced', ['lector-masivo']);
  assert.match(read('codex', cwd, 'lector-masivo'), /model = "gpt-5\.1-mini"/);
});
