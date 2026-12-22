import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// Issue #64. Claude Code keeps a hook's output only up to ~10 KB: past that it saves the output to a
// file and hands the model a ~2 KB preview. The always-on body of `suggest` is ~8 KB on its own, and
// the notices appended after it (update, audit, context7, CLAUDE.md hygiene, worktrees…) pushed the
// total past the cap. The orientation rule sat at the very end of the body, so the preview never
// carried it and the accompaniment dial had no effect.
const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, '..', 'targets', 'session-start.mjs');
const SUGGEST = join(HERE, '..', 'skills', 'suggest', 'SKILL.md');
const BUDGET = 9000; // kept in sync with HOOK_BUDGET in session-start.mjs

// A project that triggers every notice it can: stale install with a long fix list, no audit stamp,
// no Context7, an overgrown CLAUDE.md.
function noisyProject({ dial = 'L2' } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-budget-'));
  mkdirSync(join(root, 'docs', 'wiki', 'harness'), { recursive: true });
  writeFileSync(join(root, 'docs', 'wiki', 'harness', 'user-profile.md'),
    `---\ntechnical_level: beginner\naccompaniment_level: ${dial}\nproject_kind: software\n---\n\n# User profile\n`);
  mkdirSync(join(root, '.agent-harness'), { recursive: true });
  writeFileSync(join(root, '.agent-harness', '.version'), '1.0.0\n');
  writeFileSync(join(root, 'CLAUDE.md'), 'x\n'.repeat(400));
  return root;
}

function run(root, env = {}) {
  const fixes = Array.from({ length: 8 }, (_, i) => ({ fixedIn: `1.0.${i + 1}`, symptom: `síntoma largo número ${i} `.repeat(8) }));
  const r = spawnSync(process.execPath, [SCRIPT, SUGGEST, root], {
    encoding: 'utf8',
    input: '',
    env: { ...process.env, AGENT_HARNESS_NO_UPDATE_CHECK: '', AGENT_HARNESS_LATEST_JSON: JSON.stringify({ version: '9.9.9', agentHarnessFixes: fixes }), ...env },
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

test('the SessionStart payload stays under the hook output budget even with every notice on', () => {
  const out = run(noisyProject());
  assert.ok(out.length <= BUDGET, `payload is ${out.length} chars, budget ${BUDGET}`);
});

test('the orientation rule leads the payload, inside the ~2 KB preview', () => {
  const out = run(noisyProject());
  const at = out.indexOf('Orientación (siempre)');
  assert.ok(at >= 0 && at < 1500, `orientation rule found at ${at}`);
});

test('the lead carries the accompaniment dial read from the profile', () => {
  const head = run(noisyProject({ dial: 'L3' })).slice(0, 1500);
  assert.match(head, /L3/);
});

test('orientation is not emitted twice and the routing rule survives', () => {
  const out = run(noisyProject());
  assert.equal(out.split('Orientación (siempre)').length - 1, 1);
  assert.match(out, /## 1\. Routing/);
});

test('the notices with an ACTION survive the budget', () => {
  const out = run(noisyProject());
  assert.match(out, /===== agent-harness update available =====/);
});
