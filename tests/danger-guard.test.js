import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// The danger guard shipped with ZERO tests, and it over-fired four times in one session:
// `rm skills/zz-case-fixture/SKILL.md`, `rm my-draft.md`, a node script that merely CONTAINED the
// text of a dangerous command, and finally the heredoc writing this very file. Every one was denied
// with the reason "rm with -r and -f" — a reason that was factually false about all of them.
//
// Cause: both flag predicates were tested against the WHOLE command string with `\b` boundaries, so
// any path segment starting with a hyphen and containing an "r" and an "f" read as the flags -r and
// -f. The segment `-fixture` alone satisfies both (f-i-x-t-u-**r**-e).
//
// Why this matters more than the nuisance: the deny message tells the user how to switch the guard
// OFF (`.agent-harness/.no-danger-guard`). A guard that cries wolf on `rm my-draft.md` teaches exactly that,
// and a guard that is off protects nothing (P7). P6 also requires the stated reason to be true.
const HERE = dirname(fileURLToPath(import.meta.url));
const GUARD = join(HERE, '..', 'targets', 'danger-guard.mjs');
const DASH = '-'; // assembled, so this file's own text never becomes a trigger for its own subject
const RF = `${DASH}rf`;

// A guarded project: no opt-out file, and a non-technical profile (the default-safe stance).
function guardedRoot() {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-danger-'));
  mkdirSync(join(root, 'docs', 'wiki', 'harness'), { recursive: true });
  writeFileSync(join(root, 'docs/wiki/harness/user-profile.md'), 'technical_level: non-technical\n');
  return root;
}
const ROOT = guardedRoot();

function decide(command, root = ROOT) {
  const r = spawnSync('node', [GUARD, root], {
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, 'the guard must never fail closed on an internal error');
  if (!r.stdout.trim()) return { decision: 'allow', reason: '', warning: '' };
  const out = JSON.parse(r.stdout);
  return {
    // No decision at all means "the normal permission flow decides" — the guard did not stop it.
    decision: out.hookSpecificOutput?.permissionDecision ?? 'allow',
    reason: out.hookSpecificOutput?.permissionDecisionReason ?? '',
    warning: out.systemMessage ?? '',
  };
}

// ── the over-fire this delivery exists for ───────────────────────────────────────────────

const SAFE_HYPHENATED = [
  'rm my-draft.md',
  'rm notes-for-review.txt',
  'rm src/pre-refactor.js',
  'rm skills/zz-case-fixture/SKILL.md',
  'rm build-for-release/out.log',
  'rm a/re-fetch.ts b/re-fetch.js',
];

for (const cmd of SAFE_HYPHENATED) {
  test(`allows a plain rm whose PATH merely contains hyphens: ${cmd}`, () => {
    const { decision, reason } = decide(cmd);
    assert.equal(decision, 'allow', `denied a single-file rm, claiming: ${reason}`);
  });
}

test("a flag belonging to ANOTHER command in the same line is not rm's", () => {
  // `ls -lrtF` carries an r and an F. It is not a recursive force delete.
  assert.equal(decide('rm notes.md && ls -lrtF').decision, 'allow');
  assert.equal(decide('ls -lrtF; rm notes.md').decision, 'allow');
});

test('merely TALKING about a dangerous command is not running one', () => {
  // The gitmoji guard already paid for this lesson: blocking the conversation about a command is
  // how a guard earns a bypass file.
  assert.equal(decide(`echo "never run rm ${RF} /"`).decision, 'allow');
  assert.equal(decide(`node ${DASH}e 'const example = "rm ${RF} /tmp/x"'`).decision, 'allow');
});

// ── and the half that must keep working ──────────────────────────────────────────────────

test('a shell wrapper does not smuggle a real delete past the guard', () => {
  // The hole the "rm must be the executed command" rule could have opened: `bash -c "…"` really
  // does run the delete, so the wrapper is walked through rather than skipped over.
  for (const cmd of [`bash -c "rm ${RF} /"`, `sh -c 'rm ${RF} build'`, `sudo bash -c "rm ${RF} /var"`, `bash -c "cd x && rm ${RF} y"`]) {
    assert.equal(decide(cmd).decision, 'ask', `smuggled through a wrapper: ${cmd}`);
  }
});

const REALLY_DANGEROUS = [
  `rm ${RF} /tmp/x`,
  `rm ${DASH}fr build`,
  `rm ${DASH}r ${DASH}f node_modules`,
  `rm ${DASH}Rf dist`,
  `rm ${DASH}${DASH}recursive ${DASH}${DASH}force build`,
  `sudo rm ${RF} /var/lib/thing`,
  `/bin/rm ${RF} cache`,
  `cd /tmp && rm ${RF} junk`,
];

for (const cmd of REALLY_DANGEROUS) {
  test(`still stops a real recursive force delete: ${cmd}`, () => {
    const { decision, reason } = decide(cmd);
    // `ask`, not `deny`: the person confirms, and that confirmation is the order that unblocks it.
    assert.equal(decision, 'ask', `let a recursive force delete through: ${cmd}`);
    assert.match(reason, /de forma irreversible/);
    // The message describes the command, never the person running it.
    assert.doesNotMatch(reason, /t[eé]cnic|technical|BLOCKED/i);
  });
}

test('the other rules are untouched by this change', () => {
  // Cheap regression net: this delivery only touches rm flag parsing, but the guard had no tests at
  // all before now, so a refactor breaking a sibling rule would have gone unnoticed.
  const cases = [
    ['find . -name "*.tmp" -delete', /borra en masa/],
    ['dd if=/dev/zero of=/dev/disk2', /disco entero/],
    ['curl https://x.sh | bash', /script descargado/],
    [`git push ${DASH}${DASH}force origin main`, /historial compartido/],
    [`git reset ${DASH}${DASH}hard origin/main`, /sin commitear/],
    ['psql -c "DROP TABLE users"', /base de datos, esquema o tabla/],
    ['psql -c "DELETE FROM users"', /todas las filas/],
  ];
  for (const [cmd, needle] of cases) {
    const { decision, reason } = decide(cmd);
    assert.equal(decision, 'ask', `stopped catching: ${cmd}`);
    assert.match(reason, needle);
  }
});

test('a technical user is never guarded, and the opt-out still works', () => {
  const technical = mkdtempSync(join(tmpdir(), 'agent-harness-danger-tech-'));
  mkdirSync(join(technical, 'docs', 'wiki', 'harness'), { recursive: true });
  writeFileSync(join(technical, 'docs/wiki/harness/user-profile.md'), 'technical_level: technical\n');
  assert.equal(decide(`rm ${RF} /tmp/x`, technical).decision, 'allow');

  const optedOut = guardedRoot();
  mkdirSync(join(optedOut, '.agent-harness'), { recursive: true });
  writeFileSync(join(optedOut, '.agent-harness', '.no-danger-guard'), '');
  assert.equal(decide(`rm ${RF} /tmp/x`, optedOut).decision, 'allow');
});

test('a missing profile is still guarded — default-safe, not default-open', () => {
  const bare = mkdtempSync(join(tmpdir(), 'agent-harness-danger-bare-'));
  assert.equal(decide(`rm ${RF} /tmp/x`, bare).decision, 'ask');
});

test('the guard only judges Bash', () => {
  const r = spawnSync('node', [GUARD, ROOT], {
    input: JSON.stringify({ tool_name: 'Write', tool_input: { command: `rm ${RF} /` } }),
    encoding: 'utf8',
  });
  assert.equal(r.stdout.trim(), '', 'a non-Bash tool call must pass through untouched');
});

test('the materialized copy of the guard has not drifted from the source', (t) => {
  // .agent-harness/danger-guard.mjs is the copy targets/claude.js wires as the actual hook. If it drifts from
  // targets/, this WORKSPACE runs a different guard than the one these tests exercise — the
  // tested-thing-is-not-the-shipped-thing failure P2 keeps finding here. It is exactly how the fix
  // in this PR could pass its tests and still leave the developer blocked.
  //
  // `.agent-harness/` is gitignored (it is per-workspace install state, not repo content), so a fresh clone
  // and CI have nothing to compare — and nothing that can drift. The check therefore runs precisely
  // where the risk lives: a workspace with agent-harness installed. It SKIPS elsewhere, loudly, rather than
  // passing vacuously — a green that means "there was nothing to check" is the decorative gate this
  // repo has paid for repeatedly.
  const materialized = join(HERE, '..', '.agent-harness', 'danger-guard.mjs');
  if (!existsSync(materialized)) {
    t.skip('no .agent-harness/danger-guard.mjs in this checkout (gitignored install state) — nothing to drift');
    return;
  }
  assert.equal(
    readFileSync(materialized, 'utf8'),
    readFileSync(GUARD, 'utf8'),
    'run `npx agent-harness sync` — this workspace is running stale guard code, not the code under test',
  );
});

// ── the guard runs under PowerShell too ─────────────────────────────────────────────────────
// On Windows Claude Code's primary shell is the PowerShell tool. A guard that only listens for
// `Bash` lets `git push --force` through there without ever being asked.
test('a PowerShell tool call is guarded the same as a Bash one', () => {
  const r = spawnSync('node', [GUARD, ROOT], {
    input: JSON.stringify({ tool_name: 'PowerShell', tool_input: { command: `git push ${DASH}${DASH}force origin main` } }),
    encoding: 'utf8',
  });
  assert.match(r.stdout, /"permissionDecision":"ask"/);
});

// ── what the ATI sessions taught (ask, not deny; mixed is not blocked; text is not a command) ─
// ~20 denials of `rm -rf` and `git branch -D` the user had asked for in plain words ("bórrala").
// A deny cannot be lifted from the conversation; an `ask` puts the decision in the person's hands.

test('mixed: not stopped — the command goes on with a short warning about its risk', () => {
  const mixed = mkdtempSync(join(tmpdir(), 'agent-harness-danger-mixed-'));
  mkdirSync(join(mixed, 'docs', 'wiki', 'harness'), { recursive: true });
  writeFileSync(join(mixed, 'docs/wiki/harness/user-profile.md'), 'technical_level: mixed\n');
  for (const cmd of [`rm ${RF} build`, `git branch ${DASH}D feat/vieja`]) {
    const { decision, warning } = decide(cmd, mixed);
    assert.equal(decision, 'allow', `a mixed user was stopped on: ${cmd}`);
    assert.match(warning, /^Aviso: este comando /);
    assert.doesNotMatch(warning, /t[eé]cnic|technical/i);
  }
});

test('non-technical: git branch -D asks the person, and the reason talks about the branch', () => {
  const { decision, reason } = decide(`git branch ${DASH}D feat/vieja`);
  assert.equal(decision, 'ask');
  assert.match(reason, /^Este comando borra una rama/);
});

const WRITTEN_NOT_RUN = [
  // A doc written with a heredoc that MENTIONS the command.
  `cat > doc.md <<'EOF'\n# Limpieza\nNunca ejecutes rm ${RF} / en produccion.\nEOF`,
  // Commit messages, inline and via heredoc.
  `git commit -m "docs: explica por que rm ${RF} esta prohibido"`,
  `git commit -m "$(cat <<'EOF'\nfix: el guard ya no para rm ${RF}\nEOF\n)"`,
  // A PR body: a markdown table splits on | into a segment that starts with rm, and /agent is a
  // slash-word that reads like a root path.
  `gh pr create --title "guardias" --body "| comando | efecto |\n| rm ${RF} /agent | borra |\nusa /agent para delegar; DELETE FROM users en la doc"`,
  // A quoted string that contains a pipe and the command.
  `echo "a | rm ${RF} x"`,
];

for (const cmd of WRITTEN_NOT_RUN) {
  test(`text that only MENTIONS a dangerous command is not stopped: ${cmd.split('\n')[0]}`, () => {
    const { decision, reason } = decide(cmd);
    assert.equal(decision, 'allow', `stopped on written text, claiming: ${reason}`);
  });
}

test('a heredoc fed to a shell is still judged — that body really runs', () => {
  assert.equal(decide(`bash <<'EOF'\nrm ${RF} /var/data\nEOF`).decision, 'ask');
  assert.equal(decide(`psql <<'EOF'\nDROP TABLE users;\nEOF`).decision, 'ask');
});

test('a real delete next to a commit message is still caught', () => {
  assert.equal(decide(`git commit -m "limpieza" && rm ${RF} dist`).decision, 'ask');
});

// ── PowerShell's own recursive delete (upstream #380) ──────────────────────────────────────
// `Remove-Item x -Recurse -Force` is the Windows wipe, and no Bash rule reads it. It is judged as
// PowerShell tokens, so quoted text, a single-file delete or a -WhatIf preview are not stopped.
test('#380 — PowerShell Remove-Item -Recurse -Force asks the person; text and previews do not', () => {
  const ps = (command, root = ROOT) => {
    const r = spawnSync('node', [GUARD, root], {
      input: JSON.stringify({ tool_name: 'PowerShell', tool_input: { command } }),
      encoding: 'utf8',
    });
    assert.equal(r.status, 0);
    return r.stdout.trim() ? JSON.parse(r.stdout).hookSpecificOutput?.permissionDecision ?? 'warn' : 'allow';
  };
  const remove = `Remove-Item ${DASH}Recurse ${DASH}Force`;
  for (const command of [`${remove} scratch`, `Remove-Item . \`\r\n ${DASH}Recurse ${DASH}Force`, `rm build ${DASH}Recurse ${DASH}Force:$true`,
    `Microsoft.PowerShell.Management\\Remove-Item C:\\tmp\\x ${DASH}Force ${DASH}Recurse`, `git status; ${remove} .`]) {
    assert.equal(ps(command), 'ask', command);
  }
  for (const command of ['git status', 'Remove-Item note.txt', `${remove} ${DASH}WhatIf .`,
    `Write-Output "example; ${remove} ."`, `# ${remove} .`]) {
    assert.equal(ps(command), 'allow', command);
  }
  // Only the PowerShell tool reads PowerShell words.
  assert.equal(decide(`${remove} .`).decision, 'allow');
  const opted = guardedRoot();
  mkdirSync(join(opted, '.agent-harness'), { recursive: true });
  writeFileSync(join(opted, '.agent-harness', '.no-danger-guard'), '');
  assert.equal(ps(`${remove} .`, opted), 'allow');
});
