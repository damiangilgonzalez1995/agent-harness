import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checklistResult } from '../scripts/lib/ui.js';

// Issue #27. Two bugs from one onboarding on Windows.
const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, '..', 'scripts', 'agent-harness.js');

// Bug 1: in the assistant picker, moving the cursor to «Claude Code» and pressing Enter without
// toggling it first returned NO choice, and selectAgents filled the gap with the detected
// assistant — Copilot, from an earlier install. Enter on an empty selection means "this one".
const items = [{ id: 'claude' }, { id: 'codex' }, { id: 'copilot' }];

test('Enter with nothing toggled picks the highlighted item when asked to', () => {
  assert.deepEqual(checklistResult(new Set(), 0, items, { enterPicksCurrent: true }), ['claude']);
});

test('toggled items win over the cursor', () => {
  assert.deepEqual(checklistResult(new Set([2, 1]), 0, items, { enterPicksCurrent: true }), ['codex', 'copilot']);
});

test('without the option, Enter with nothing toggled still means none', () => {
  assert.deepEqual(checklistResult(new Set(), 1, items), []);
});

// Bug 2: `--help` was not a command, so it fell through to the bare command, which in a project
// with a harness runs a sync. Help must print usage and touch nothing.
for (const flag of ['--help', '-h', 'help']) {
  test(`${flag} prints usage, exits 0 and writes nothing`, () => {
    const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-help-'));
    const r = spawnSync(process.execPath, [CLI, flag], { cwd, encoding: 'utf8', env: { ...process.env, CI: '1' } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Use: npx @damiangilgonzalez\/agent-harness/);
    assert.doesNotMatch(r.stdout, /Synced/);
    assert.deepEqual(readdirSync(cwd), []);
    assert.equal(existsSync(join(cwd, '.agent-harness')), false);
  });
}
