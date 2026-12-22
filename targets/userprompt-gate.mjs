#!/usr/bin/env node
// agent-harness UserPromptSubmit payload (claude). Re-injects the SDD new-feature gate as the
// MOST-RECENT instruction on every user turn. The SessionStart hook already injects the
// full gate (the `suggest` body) once per session, but in a long session — or one with
// many installed skills whose descriptions crowd the context — that single injection can
// lose salience and a strongly-matched stack/builder skill can pull the model straight to
// code. This keeps the precedence rule in front of the model every turn, so the gate is
// independent of skill count and session length. Stdout is added to context for
// UserPromptSubmit, so a plain print is enough (no JSON needed).
//
// Invoked as `node userprompt-gate.mjs <projectRoot>` (not bash) so it runs on Windows too.
//   argv[2] = absolute project root
// Fail-open (never blocks a turn). Opt out per project with .agent-harness/.no-feature-gate.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { applyPlainRules, claimOnce, readHookInput, renderGate, WORKFLOW_GATE_TEXT } from './hook-once.mjs';

const root = process.argv[2] || process.cwd();

// Opt-out: a project that does not want the always-on gate drops this marker file.
if (existsSync(join(root, '.agent-harness', '.no-feature-gate'))) process.exit(0);

// agent-harness wired in both user and project scope runs this once per scope, so the gate lands twice on
// every turn. `prompt_id` is unique per turn and identical across scopes, which makes the dedup
// exact — no time heuristic needed. Older Claude Code has no prompt_id: fall back to the prompt
// text, and if there is nothing to key on at all, emit (a duplicated gate beats a missing one).
const hook = readHookInput();
const turnKey = hook.prompt_id || (hook.prompt ? `p${hook.prompt.length}:${hook.prompt.slice(0, 64)}` : null);
if (hook.session_id && turnKey && !claimOnce(`up:${hook.session_id}:${turnKey}`)) process.exit(0);

// The gate routes screen work through `flujo-interfaz`, but that skill is optional. Naming a skill
// that is not installed sends the agent looking for something that does not exist, so the line only
// ships when the skill is present in this project or in the user scope.
const isInstalled = (id) => [root, homedir()].some((r) => existsSync(join(r, '.claude', 'skills', id, 'SKILL.md')));
const withFlujo = isInstalled('flujo-interfaz') ? WORKFLOW_GATE_TEXT : WORKFLOW_GATE_TEXT.split('\n').filter((l) => !l.includes('flujo-interfaz')).join('\n');
// `tdd` and `diagnosing-bugs` come from a download that can fail (ADR-002): without them the gate states the
// rule in plain words instead of naming a skill that is not there.
const gate = applyPlainRules(withFlujo, isInstalled);
// Skills marked `disable-model-invocation: true` are rendered as the slash command the user types,
// read from the installed SKILL.md so the gate cannot contradict the skill (see renderGate).
let out = gate;
try { out = renderGate(gate, [root, homedir()]); } catch { /* fail-safe: keep the plain gate */ }
process.stdout.write(out);
