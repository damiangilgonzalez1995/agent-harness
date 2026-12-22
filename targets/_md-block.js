import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { linkOrCopy } from './index.js';
import { ensureShadowClaudeMd } from './agents-md-shadow.js';

// Shared adapter for every assistant whose "always-on" surface is a plain
// markdown instructions/rules file (AGENTS.md, copilot-instructions.md, a
// .windsurf/.roo/.continue rule, …). Skills are symlinked to the shared base;
// the suggest block is injected between idempotent markers so re-installs and
// multiple assistants sharing one file never duplicate it.
const MARK_START = '<!-- agent-harness-suggest:start -->';
const MARK_END = '<!-- agent-harness-suggest:end -->';
// The 1.3.x markers (ADR-003). A block between them is still ours: it is recognised, and the next
// write replaces it with the current markers instead of appending a second block.
const LEGACY_START = '<!-- rsc-suggest:start -->';
const LEGACY_END = '<!-- rsc-suggest:end -->';
const BLOCK = `(?:${MARK_START}|${LEGACY_START})[\\s\\S]*?(?:${MARK_END}|${LEGACY_END})`;
const hasBlock = (doc) => doc.includes(MARK_START) || doc.includes(LEGACY_START);
// The exact separator wireHook writes before an appended block, so unwireHook can take
// back precisely what it gave and leave the rest of the file untouched.
const SEAM = '\n\n';

export function writeSkill(id, fromDir, toPath) {
  return linkOrCopy(fromDir, toPath);
}

export function wireHook(paths, sourceMd, policy = {}) {
  const full = stripFrontmatter(readFileSync(sourceMd, 'utf8'));
  const body = policy.codeHooks === false
    ? `# agent-harness-suggest — always-on operations layer\n\nRead \`docs/wiki/harness/user-profile.md\` before acting. If the user wants to build, add or change something, pick the chain by size and chain each step yourself. Small (one sitting, one ticket): clarify with \`grilling\` (idea still vague) or \`grill-with-docs\` (a plan to harden), then build with \`implement\`. Big: \`grill-with-docs\` or \`wayfinder\` -> \`to-spec\` -> \`to-tickets\` -> \`implement-spec\`. Hard-to-reverse decisions go to \`write-adr\`; review with \`code-review\` and write the PR with \`pr\` before merging (si toca pantalla, \`flujo-interfaz\` dice que skill de diseno manda) — unless it is a one-line change, typo, or config bump, which skips the chain. Once a ticket's \`status:\` is completed the code rules; while in_progress or not_started, the spec does. Touch nothing nobody asked for; on an overlap or a contradiction, stop and ask. Use \`orient\` to keep the user situated and \`suggest\` to offer a missing skill only when the current task needs it. Close with the configured orientation block.\n`
    : full;
  const block = `${MARK_START}\n${body}\n${MARK_END}`;
  let doc = existsSync(paths.hookTarget) ? readFileSync(paths.hookTarget, 'utf8') : '';
  if (hasBlock(doc)) {
    doc = doc.replace(new RegExp(BLOCK), block);
  } else {
    // Append with a fixed seam, and record nothing else. unwireHook removes exactly this
    // seam and this block, which is what lets the file come back byte-identical.
    doc += `${SEAM}${block}\n`;
  }
  mkdirSync(dirname(paths.hookTarget), { recursive: true });
  writeFileSync(paths.hookTarget, doc);

  // This file may BE the root AGENTS.md, which Claude Code 2.1.277+ reads as project instructions
  // when no CLAUDE.md exists — doubling an always-on body the SessionStart hook already prints.
  // No-op unless the Claude Code target is also wired here. Called from both adapters so the fix
  // holds whichever assistant the user installs second. See targets/agents-md-shadow.js.
  const shadow = ensureShadowClaudeMd(paths.projectRoot);
  return shadow ? [paths.hookTarget, shadow] : [paths.hookTarget];
}

// Inverse of wireHook: remove the marked agent-harness-suggest block from the shared
// instructions file, leaving the user's own content intact. No-op when absent.
export function unwireHook(paths) {
  if (!existsSync(paths.hookTarget)) return [];
  const doc = readFileSync(paths.hookTarget, 'utf8');
  if (!hasBlock(doc)) return [];
  // Remove the block and the seam that introduced it — nothing more.
  //
  // This used to end with a document-wide `\n{3,}` -> `\n\n` pass, which tidied blank
  // lines the author had put hundreds of lines away from anything of ours. In #249 that
  // file was the project's hand-written constitution: it had already received 95 lines it
  // never asked for, and giving it back reformatted is the second half of the same damage.
  // A slightly larger gap is cosmetic; rewriting someone's document is not.
  const cleaned = doc.replace(
    new RegExp(`${SEAM.replace(/\n/g, '\\n')}?${BLOCK}\\n?`),
    '',
  );
  writeFileSync(paths.hookTarget, cleaned);
  return [paths.hookTarget];
}

function stripFrontmatter(md) {
  return md.replace(/^---\n[\s\S]*?\n---\n?/, '');
}
