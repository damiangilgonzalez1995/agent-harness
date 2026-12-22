#!/usr/bin/env node
import { claudeBootstrapPath } from '../targets/claude-lifecycle.js';
import { rmSync, existsSync, cpSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync, appendFileSync, readdirSync } from 'node:fs';
import { join, dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { planInstall } from './install-plan.js';
import { targetPaths, writeSkill, wireHook, unwireHook, baseDir, TARGET_IDS } from '../targets/index.js';
import { shadowTarget } from '../targets/agents-md-shadow.js';
import {
  targetHasAgents, reconcileAgents, agentPath, agentNames,
  resolveAgentNames, agentByName, allAgentNames, readDeveloperTier, writeDeveloperTier,
} from '../targets/agents.js';
import { projectOptOuts } from '../targets/opt-outs.js';
import { readState, writeState } from './lib/state.js';
import { CODE_FLOW_FLOOR, withCodeFlowFloor, withDefaultSkillFloor } from './lib/default-skill-floor.js';
import { loadExternalCatalog } from './lib/external-catalog.js';
import { externalLockFile, readExternalLock, writeExternalLock } from './lib/external-lock.js';
import { defaultDownload, ensureExternalBase, externalWarning, pendingExternalDownloads } from './lib/external-install.js';
import { readManifest, writeManifest } from './lib/manifest-file.js';
import { createBackup } from './lib/backups.js';
import {
  targetHasCommands, resolveCommands, reconcileCommands, commandPath, allPotentialCommandNames,
} from '../targets/commands.js';
import {
  wireMemory, unwireMemory, memoryManagedPaths, memoryModeFor, memoryEnabledForProject, memoryArtifactsPresent,
} from '../targets/memory.js';
import { wireKnowledge, unwireKnowledge, knowledgeManagedPaths, knowledgeArtifactsPresent } from '../targets/knowledge-wiring.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI_VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;

// `.agent-harness/.version` records the CLI version the shared bases (.agent-harness/skills/) were
// materialized at — the single, target-agnostic source of truth for "installed
// skills version" (read by the SessionStart update check too).
const versionFile = (cwd) => join(cwd, '.agent-harness', '.version');

// Per-skill base version. A single global `.agent-harness/.version` cannot represent a
// partially-refreshed base set, which broke multi-target sync: the first target's pass
// bumped `.agent-harness/.version`, so later targets saw "current" and skipped refreshing their
// exclusive skills' bases. Tracking the version each base was materialized at makes the
// refresh decision per skill, independent of target ordering. (Absent file → every base
// is treated as stale and refreshed once, which self-heals installs from before this.)
const baseVersionsFile = (cwd) => join(cwd, '.agent-harness', '.base-versions.json');
function readBaseVersions(cwd) {
  try { return JSON.parse(readFileSync(baseVersionsFile(cwd), 'utf8')); } catch { return {}; }
}
function writeBaseVersions(cwd, versions) {
  mkdirSync(dirname(baseVersionsFile(cwd)), { recursive: true });
  writeFileSync(baseVersionsFile(cwd), JSON.stringify(versions, null, 2) + '\n');
}

// Una skill externa (external/skills.json) no tiene carpeta en el paquete: se descarga de su repo al
// instalarla (ADR-001). Si un id existiera en las dos partes, gana la propia: es lo que el paquete trae.
const isOwnSkill = (id) => existsSync(join(ROOT, 'skills', id));
const externalEntries = (catalog = loadExternalCatalog()) => catalog.filter((e) => !isOwnSkill(e.id));
function externalIdsIn(skillIds, catalog) {
  const ids = new Set(externalEntries(catalog).map((e) => e.id));
  return skillIds.filter((id) => ids.has(id));
}

// Quita la base y el lock de las externas que ya no instala ningún asistente de este proyecto.
// `exceptTarget` es el asistente que se está reconciliando ahora mismo y cuyo estado aún no está escrito.
function releaseExternals({ cwd, ids, home, exceptTarget }) {
  const lock = readExternalLock(cwd);
  const versions = readBaseVersions(cwd);
  let changed = false;
  for (const id of ids) {
    if (!lock[id] && !String(versions[id] || '').startsWith('ext:')) continue;
    const held = TARGET_IDS.some((t) => t !== exceptTarget && readState(targetPaths(t, home, cwd).stateFile).skills?.[id]);
    if (held) continue;
    rmSync(baseDir(id, cwd), { recursive: true, force: true });
    delete lock[id];
    delete versions[id];
    changed = true;
  }
  if (changed) { writeExternalLock(cwd, lock); writeBaseVersions(cwd, versions); }
}

// Materialize the real skill files into the project-local base. Copied once and reused;
// when the recorded base version for THIS skill differs from the CLI version, the base is
// re-copied so a reinstall/sync actually updates content. Tracked per skill (see
// baseVersionsFile) so a multi-target sync refreshes every target's bases, not just the
// first target's. Skills are read-only catalog (user customization lives in docs), so
// overwriting on a version change is safe. Mutates `baseVersions` with the new mark.
function ensureBase(id, cwd, baseVersions) {
  const dest = baseDir(id, cwd);
  const stale = baseVersions[id] !== CLI_VERSION;
  if (stale && existsSync(dest)) rmSync(dest, { recursive: true, force: true });
  if (!existsSync(dest)) {
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(join(ROOT, 'skills', id), dest, { recursive: true });
  }
  baseVersions[id] = CLI_VERSION;
  return dest;
}

// Every file wireHook() materializes, so they are covered by the pre-write backup and
// reported by a --dry-run. Keep in sync with targets/claude.js wireHook(): a file it
// writes but this omits is silently absent from the snapshot, so `agent-harness restore` cannot
// bring it back.
export function generatedHookFiles({ target, cwd, policy }) {
  if (target !== 'claude') return [];
  const lifecycle = [
    // Committed, not machine state — and therefore the one entry here that, if omitted, leaves an
    // executable behind in a tree the user pushes.
    join(cwd, '.claude', 'agent-harness-bootstrap.mjs'),
    join(cwd, '.agent-harness', 'session-start.mjs'),
    join(cwd, '.agent-harness', 'worklog-checkpoint.mjs'),
    join(cwd, '.agent-harness', 'hook-once.mjs'),
    join(cwd, '.agent-harness', 'plugin-check.mjs'),
    join(cwd, '.agent-harness', 'shell-unwrap.mjs'),
    join(cwd, '.agent-harness', 'worktree-reaper.mjs'),
    // overview es de suelo: su motor y sus dos hooks van con o sin hooks de código.
    join(cwd, '.agent-harness', 'overview.mjs'),
    join(cwd, '.agent-harness', 'overview-skill-hook.mjs'),
    join(cwd, '.agent-harness', 'overview-prompt-hook.mjs'),
  ];
  // The danger guard is declared on its own terms (#273): present unless the plan says otherwise,
  // whether or not the code guards are.
  const danger = policy?.dangerGuard === false ? [] : [join(cwd, '.agent-harness', 'danger-guard.mjs')];
  if (policy?.codeHooks === false) return [...lifecycle, ...danger, join(cwd, '.agent-harness', 'suggest-always-on.md')];
  return [...lifecycle, ...danger,
    join(cwd, '.agent-harness', 'ship-guard.mjs'),
    join(cwd, '.agent-harness', 'gitmoji-guard.mjs'), join(cwd, '.agent-harness', 'userprompt-gate.mjs'),
    join(cwd, '.agent-harness', 'archive-guard.mjs'),
    join(cwd, '.agent-harness', 'sello.mjs')];
}

export function managedPathsForInstall({ skillIds, agentIds = [], target, home, cwd, policy, catalog }) {
  const paths = targetPaths(target, home, cwd);
  const plan = planInstall({ skillIds, target, home, cwd, hooks: policy?.alwaysOn !== false });
  const out = [paths.stateFile, versionFile(cwd), baseVersionsFile(cwd)];
  // Knowledge/memory wiring also needs this shared dependency without suggest.
  if (target === 'claude') out.push(claudeBootstrapPath(cwd));
  // El lock de procedencia de las externas entra en la copia de seguridad solo si hay alguna en juego.
  if (externalIdsIn(skillIds, catalog).length) out.push(externalLockFile(cwd));
  if (policy?.context7 === false) out.push(join(cwd, '.agent-harness', '.no-context7'));
  if (policy?.memory !== false) out.push(...memoryManagedPaths(target, cwd));
  out.push(...knowledgeManagedPaths(target, cwd));
  if (targetHasAgents(target)) {
    const state = readState(paths.stateFile);
    const explicit = [...new Set([...(state.explicitAgents || readManifest(cwd)?.agents || []), ...agentIds])];
    const desired = policy?.agents || resolveAgentNames([...Object.keys(state.skills || {}), ...skillIds], explicit);
    out.push(...desired.map((n) => agentPath(target, cwd, n)));
  }
  if (targetHasCommands(target)) {
    const state = readState(paths.stateFile);
    const explicit = [...new Set([...(state.explicitAgents || readManifest(cwd)?.agents || []), ...agentIds])];
    const desiredAgents = policy?.agents || resolveAgentNames([...Object.keys(state.skills || {}), ...skillIds], explicit);
    const desiredCommands = resolveCommands({
      target,
      skills: policy ? skillIds : [...new Set([...Object.keys(state.skills || {}), ...skillIds])],
      agents: desiredAgents,
      memoryMode: memoryEnabledForProject(cwd) ? memoryModeFor(target) : 'disabled',
    });
    out.push(...desiredCommands.map((command) => commandPath(target, cwd, command.name)));
  }
  for (const step of plan) {
    if (step.kind === 'skill') {
      out.push(step.to, baseDir(step.id, cwd));
    } else if (step.kind === 'hook') {
      out.push(step.to, ...generatedHookFiles({ target, cwd, policy }));
    }
  }
  // The shadow CLAUDE.md that keeps a natively-read AGENTS.md from doubling the always-on body.
  // Written by whichever of the two adapters is wired second, so it is declared for both families,
  // not just for claude. A claude install must assume its own wiring: settings.json does not name
  // it yet at plan time.
  const shadow = shadowTarget(cwd, { assumeClaudeWired: target === 'claude' });
  if (shadow) out.push(shadow);
  return [...new Set(out)];
}

// The opt-outs a team disarmed and the developer tier live as marker files under .agent-harness/,
// which is machine-local and therefore lost on every clone: a team that disarmed the
// gitmoji guard found it armed again on the next checkout, with nobody having decided
// that. They are decisions, so they belong in the committed declaration.
//
// Two distinctions this function exists to keep, both of which used to be collapsed:
//
//   ABSENT is not EMPTY. In a clone `.agent-harness/` does not exist, and reading "no markers here" as
//   "the team re-armed everything" would have sync quietly delete the decision it came to
//   rebuild. Unreadable returns null — "I know nothing" — and the caller keeps what was
//   declared. A readable directory with no markers returns [], which IS a statement: somebody
//   deleted the last marker, and deleting it is how a gate gets re-armed.
//
//   Not every switch is the team's to make. `.no-harness` and friends are decisions of one
//   machine (see targets/opt-outs.js), and committing them would impose one laptop's answer on
//   every future clone. They stay local, and never reach the declaration.
function localDecisions(cwd) {
  const dir = join(cwd, '.agent-harness');
  let optOuts = null;
  try {
    optOuts = projectOptOuts(readdirSync(dir).filter((f) => f.startsWith('.no-')).map((f) => f.slice(4)));
  } catch { /* no .agent-harness yet → null, meaning "unknown", never "none" */ }
  let tier = null;
  try { tier = JSON.parse(readFileSync(join(dir, 'developer.json'), 'utf8')).tier ?? null; } catch { /* unset */ }
  return { optOuts, tier };
}

// The other half of the same promise: what the declaration says is rebuilt as the real local
// state a hook can see. Hooks are materialized standalone under `.agent-harness/` and decide with one
// `existsSync` — they cannot read the manifest, and making them read it would let a `git pull`
// change how somebody's session behaves in silence, which `project-manifest` ruled out on
// purpose. So the manifest is applied HERE, inside the install the person chose to run.
//
// Only ever on a machine where `.agent-harness/` did not exist: there, "no marker" carries no information
// and the declaration is all there is. Where `.agent-harness/` is already built, the local state is the
// authority — otherwise the next sync would silently undo a re-arm, and the gate coming back
// would look like a bug in the guard rather than a decision nobody made.
export function hydrateLocalDecisions(cwd, manifest) {
  const applied = { optOuts: [], tier: null };
  if (!manifest) return applied;
  const dir = join(cwd, '.agent-harness');
  for (const name of projectOptOuts(manifest.optOuts)) {
    const file = join(dir, `.no-${name}`);
    if (existsSync(file)) continue;
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, `Declared in .agent-harness.json by this project; rebuilt here by agent-harness ${CLI_VERSION}.\n`);
    applied.optOuts.push(name);
  }
  if (manifest.tier && !existsSync(join(dir, 'developer.json'))) {
    applied.tier = writeDeveloperTier(cwd, manifest.tier);
  }
  return applied;
}

// Record the decision, merging so a second assistant never erases the first: installing
// into codex on a machine that already had claude is adding, not replacing. Union, sorted
// where order carries no meaning, so the file stays diffable and a merge conflict stays
// readable.
export function recordInManifest({ cwd, target, skillIds, agentIds = [], catalogVersion = CLI_VERSION, dropTarget, onboarding }) {
  const prev = readManifest(cwd) || { targets: [], skills: [], agents: [], ownSkills: [], optOuts: [] };
  const { optOuts, tier } = localDecisions(cwd);
  const union = (a, b) => [...new Set([...(a || []), ...(b || [])])].sort();
  return writeManifest(cwd, {
    version: 1,
    // Union by default: installing into a second assistant is adding, not replacing.
    // `dropTarget` is the one exception — a MOVE, where leaving the old one declared would
    // have every clone rebuild a harness that was deliberately abandoned.
    targets: union(prev.targets, [target]).filter((t) => t !== dropTarget),
    skills: union(prev.skills, skillIds),
    agents: union(prev.agents, agentIds),
    ownSkills: prev.ownSkills || [],
    catalogVersion,
    tier: tier ?? prev.tier ?? null,
    optOuts: optOuts ?? projectOptOuts(prev.optOuts),
    memory: prev.memory,
    onboarding: onboarding ?? prev.onboarding,
  });
}

// `external` ({ catalog, download, notify }) se inyecta solo en los tests; por defecto es el catálogo del
// paquete, el descargador verificado y un aviso por stderr.
export async function applyInstall({ skillIds = [], agentIds = [], target, home, cwd = process.cwd(), operation = 'install', dryRun = false, policy, onboarding, external = {} }) {
  const catalog = external.catalog ?? loadExternalCatalog();
  const download = external.download ?? defaultDownload;
  const notify = external.notify ?? ((message) => process.stderr.write(`${message}\n`));
  const externalById = new Map(externalEntries(catalog).map((e) => [e.id, e]));
  // Read BEFORE anything can create it — the backup writes under `.agent-harness/`, and one line later the
  // answer would always be "yes, it exists". This single boolean is what separates a clone (the
  // declaration is the only thing that knows what the team decided) from a built machine (the
  // local markers are the authority, and a pull must not overwrite them).
  const fromScratch = !existsSync(join(cwd, '.agent-harness'));
  const paths = targetPaths(target, home, cwd);
  const plan = planInstall({ skillIds, target, home, cwd, hooks: policy?.alwaysOn !== false });
  const managedPaths = managedPathsForInstall({ skillIds, agentIds, target, home, cwd, policy, catalog });
  // Lo que se descargaría, sin tocar la red: la persona lo ve antes de aceptar.
  if (dryRun) {
    const externals = pendingExternalDownloads({ skillIds, catalog, cwd, baseVersions: readBaseVersions(cwd), ownIds: isOwnSkill });
    return { dryRun: true, skills: skillIds, agents: agentIds, paths: managedPaths, externals };
  }
  // Rebuild the declared decisions first, so everything below (the agent tier especially) reads
  // the state the team declared rather than the default it would otherwise assume.
  if (fromScratch) hydrateLocalDecisions(cwd, readManifest(cwd));
  const state = readState(paths.stateFile);
  const backup = createBackup({ cwd, operation, target, paths: managedPaths, cliVersion: CLI_VERSION });
  // Decide base refresh per skill (see baseVersionsFile): a base is re-materialized when
  // its recorded version differs from the CLI version. Robust to multi-target installs/
  // syncs — a single global marker would be bumped by the first target and make later
  // targets skip refreshing their exclusive skills' bases.
  const baseVersions = readBaseVersions(cwd);
  const lock = readExternalLock(cwd);
  const lockBefore = JSON.stringify(lock);
  const pruned = [];
  if (policy) {
    for (const id of Object.keys(state.skills || {})) {
      if (skillIds.includes(id)) continue;
      rmSync(paths.skillDir(id), { recursive: true, force: true });
      delete state.skills[id];
      pruned.push(id);
    }
  }
  // Una descarga que falla no tira la instalación: se avisa, se salta esa skill y el resto sigue.
  const externalFailures = [];
  for (const step of plan) {
    if (step.kind === 'skill') {
      const entry = externalById.get(step.id);
      let base;
      if (entry) {
        const got = await ensureExternalBase({ entry, cwd, baseVersions, lock, download, notify });
        if (!got.ok) {
          externalFailures.push({ id: step.id, reason: got.reason });
          notify(externalWarning(step.id, got.reason));
          continue;
        }
        base = got.dest;
      } else {
        base = ensureBase(step.id, cwd, baseVersions);
      }
      const files = await writeSkill(target, step.id, base, step.to);
      state.skills[step.id] = { files, base };
    } else if (step.kind === 'hook') {
      // `skillIds` viaja con el plan para que el adaptador de Claude declare los plugins de terceros que acompañan a esas skills.
      await wireHook(target, paths, join(ensureBase('suggest', cwd, baseVersions), 'SKILL.md'), { ...policy, skillIds });
    }
  }
  writeBaseVersions(cwd, baseVersions);
  if (JSON.stringify(lock) !== lockBefore) writeExternalLock(cwd, lock);
  if (pruned.length) releaseExternals({ cwd, ids: pruned, home, exceptTarget: target });
  // Install the catalog's subagents for targets that support file-based agents (Claude
  // Code, Cursor, OpenCode, Gemini, Copilot, Junie, Kiro, Codex): `developer` plus the three
  // adversarial refuter lenses `review` dispatches at tier 2. They run at the balanced tier
  // by default (never light/Haiku); the tier lives in .agent-harness/developer.json, set by `init` at
  // onboarding and honored on every (re)install/sync.
  //
  // The recorded names come from what was WRITTEN, not from a hardcoded list: a state entry
  // naming an agent whose file never landed answers "you have it" for something absent.
  const inheritedExplicit = policy ? (state.explicitAgents || []) : (state.explicitAgents || readManifest(cwd)?.agents || []);
  const explicit = [...new Set([...inheritedExplicit, ...agentIds])].sort();
  const desiredAgents = policy?.agents
    ? [...new Set([...policy.agents, ...explicit])].sort()
    : policy?.baseAgents === false
      ? explicit
      : resolveAgentNames(Object.keys(state.skills || {}), explicit);
  const previousAgents = state.agents || [];
  if (targetHasAgents(target)) {
    const agentResult = reconcileAgents(target, cwd, readDeveloperTier(cwd), previousAgents, desiredAgents);
    state.agents = agentResult.names;
    state.agentCollisions = agentResult.collisions;
  } else {
    state.agents = [];
    state.agentCollisions = [];
  }
  state.explicitAgents = explicit;
  const memoryResult = policy?.memory === false
    ? { mode: 'disabled', reason: 'onboarding-policy', paths: unwireMemory(target, cwd) }
    : wireMemory(target, cwd);
  state.memory = { mode: memoryResult.mode, reason: memoryResult.reason, paths: memoryResult.paths };
  // Knowledge sync is its own decision (`.no-knowledge-sync`, checked at runtime) and never part of
  // the memory, so the memory's policy does not decide it: wired wherever the assistant can run it.
  const knowledgeResult = wireKnowledge(target, cwd);
  state.knowledge = { mode: knowledgeResult.mode, reason: knowledgeResult.reason || null, paths: knowledgeResult.paths };
  const context7OptOut = join(cwd, '.agent-harness', '.no-context7');
  if (policy?.context7 === false) {
    mkdirSync(dirname(context7OptOut), { recursive: true });
    writeFileSync(context7OptOut, 'Managed by the accepted onboarding plan: external MCP connections require separate consent.\n');
  }
  state.policy = policy ? {
    baseAgents: policy.baseAgents !== false,
    alwaysOn: policy.alwaysOn !== false,
    codeHooks: policy.codeHooks !== false,
    dangerGuard: policy.dangerGuard !== false,
    gitmojiGuard: policy.gitmojiGuard !== false,
    memory: policy.memory !== false,
    context7: policy.context7 === true,
  } : state.policy;
  const desiredCommands = resolveCommands({
    target,
    skills: Object.keys(state.skills || {}),
    agents: state.agents,
    memoryMode: state.memory?.mode || 'unsupported',
  });
  const commandResult = reconcileCommands(target, cwd, state.commands || [], desiredCommands);
  state.commands = commandResult.names;
  state.commandCollisions = commandResult.collisions;
  state.version = CLI_VERSION;
  writeState(paths.stateFile, state);
  mkdirSync(dirname(versionFile(cwd)), { recursive: true });
  writeFileSync(versionFile(cwd), CLI_VERSION + '\n');
  // Lo que no se pudo bajar no consta como declarado: reintentarlo es `agent-harness add <id>` (o el próximo update).
  const failedIds = new Set(externalFailures.map((f) => f.id));
  recordInManifest({ cwd, target, skillIds: skillIds.filter((id) => !failedIds.has(id)), agentIds, onboarding });
  // The worktree cleanup's trigger. It lives in `.git/hooks/`, which is NOT cloned, so it has to be
  // (re)written by every operation that touches a user's repo — install, sync and repair all land
  // here. Target-agnostic on purpose: it is a git hook, not an assistant hook, and a cleanup that
  // only worked for one of the sixteen assistants would be a cleanup nobody could rely on. The
  // reaper travels with it for the same reason; until now only the Claude adapter materialized it,
  // although `managedPathsForInstall` has always declared it for every target.
  // Only where the accepted plan governs code hooks. An operations harness — company, research,
  // content — declares a narrower set of paths, and writing a git hook it never agreed to would be
  // acting outside the plan the user accepted (P4). Caught by the onboarding route-inventory gate,
  // which is exactly the kind of catch that justifies its existence.
  // The answer used to be discarded, so a hook that could not arm looked exactly like one that
  // did — and the only place that could have noticed, `doctor`, was reading the same wrong path.
  // Reported 2026-09-18. Carried out, never thrown: the harness installing is the point, and the
  // merge hook is a convenience layered on top of it.
  let mergeHook = { installed: false, state: 'skipped' };
  try {
    if (policy?.codeHooks === false) throw new Error('code hooks not governed by the accepted plan');
    mkdirSync(join(cwd, '.agent-harness'), { recursive: true });
    cpSync(join(ROOT, 'targets', 'worktree-reaper.mjs'), join(cwd, '.agent-harness', 'worktree-reaper.mjs'));
    const { installMergeHook } = await import('../targets/worktree-reaper.mjs');
    if (existsSync(join(cwd, '.git'))) mergeHook = installMergeHook(cwd);
  } catch (err) { mergeHook = { installed: false, state: 'skipped', reason: err.message }; }
  ignoreLocalState(cwd, target);
  return { ...state, backup, mergeHook, externalFailures };
}

// `.agent-harness/` holds local machine state — hook scripts, install markers, the sello's
// seals, the automation-gap log. None of it belongs in a user's repository, and the
// gap log in particular is prose about what happened in their project: a routine
// `git add -A` would publish it. Nothing used to keep that out, so add the entry.
//
// Additive and idempotent by construction: append one line to an existing
// .gitignore, never rewrite or reorder it, and never create the file in a directory
// that is not a git repository.
export function ignoreLocalState(cwd = process.cwd(), target) {
  if (!existsSync(join(cwd, '.git'))) return null;
  const gi = join(cwd, '.gitignore');
  let text = '';
  try { text = existsSync(gi) ? readFileSync(gi, 'utf8') : ''; } catch { return null; }

  // `.agent-harness/` is machine state. The per-target skill entries are derived: symlinks here,
  // real copies on Windows, so committing either shape puts two incompatible forms of the
  // same thing into one repo.
  //
  // But `claude` writes into `.claude/skills/` and `cursor` into `.cursor/rules/`, which
  // are SHARED with the user — their own skills and rules live there too. Excluding the
  // whole directory would quietly stop versioning their work, which is the same sin this
  // release exists to fix: treating what is theirs as if it were ours. So shared
  // directories are excluded entry by entry, and only the entries agent-harness manages.
  const wanted = ['.agent-harness/'];
  if (target) {
    const paths = targetPaths(target, undefined, cwd);
    const rel = (abs) => relative(cwd, abs).split(sep).join('/');
    // `.claude/worktrees/` is where Claude Code puts the checkout of each isolated branch. Nothing
    // ignored it, so every file of every worktree showed up as untracked: noise in `git status`, a
    // `git add .` away from being committed, and the memory hook fingerprinted them all on each turn
    // (54 s on a project with 964 of them, against a 5 s timeout).
    if (target === 'claude') wanted.push(CLAUDE_WORKTREES);
    for (const id of Object.keys(readState(paths.stateFile).skills || {})) wanted.push(rel(paths.skillDir(id)));
    // The per-file ledger is derived AND platform-shaped (symlink here, real copy on
    // Windows), so committing it puts two incompatible inventories of one thing in one
    // repo. The declaration that does travel is .agent-harness.json, in the root.
    wanted.push(rel(paths.stateFile));
    // Subagents are catalog content, re-materialised by every install and sync.
    for (const name of readState(paths.stateFile).agents || []) {
      const file = agentPath(target, cwd, name);
      if (file) wanted.push(rel(file));
    }
    for (const name of readState(paths.stateFile).commands || []) {
      const file = commandPath(target, cwd, name);
      if (file) wanted.push(rel(file));
    }
  }
  // `.agent-harness`, `/.agent-harness` and `.agent-harness/` are the same rule to git. Normalising both ends is what
  // keeps this idempotent against a .gitignore a human wrote in their own spelling.
  const norm = (l) => l.trim().replace(/^\//, '').replace(/\/$/, '');
  const present = new Set(text.split('\n').map(norm));
  // `.agent-harness/` is machine state and stays ignored. The two files below are the opposite: they are the
  // whole reason a clone can help itself, and a project that excluded the assistant's directory
  // wholesale (agent-harness's own repo does exactly that, so copying the example is likely) swallows both with
  // no symptom at all.
  //
  // Asked of GIT, not of the pattern. The first attempt at this reasoned about spellings and shipped
  // a negation that was INERT in every case it fired: git does not descend into an excluded
  // directory, so `!.claude/agent-harness-bootstrap.mjs` under `.claude/` rescues nothing. Measured, not
  // argued — and the lesson is the one this repo keeps relearning, that a rule believed and untrue is
  // worse than no rule.
  const RESCUE = ['.claude/agent-harness-bootstrap.mjs', '.claude/settings.json'];
  const swallowed = RESCUE.filter((f) => {
    try {
      return spawnSync('git', ['check-ignore', '-q', '--', f], { cwd }).status === 0;
    } catch {
      return false;
    }
  });
  if (swallowed.length) {
    // Append-only, and this exact order is what makes it work at all: re-include the directory so git
    // will descend into it, exclude everything inside it again, then rescue by name. Verified against
    // git itself — `settings.local.json` and the skill entries stay ignored.
    const dir = swallowed[0].split('/')[0];
    for (const line of [`!${dir}/`, `${dir}/*`, ...swallowed.map((f) => `!${f}`)]) wanted.push(line);
  }

  const add = wanted.filter((w) => !present.has(norm(w)));
  // Every append used to open a new block with its own header, so a project synced across a dozen
  // versions carried a dozen copies of it. Adjacent agent-harness blocks are one block: fold them (only our
  // header lines and the blank seams between our blocks go; every entry stays, in order).
  const folded = foldIgnoreBlocks(text);
  if (!add.length) {
    if (folded === text) return null;
    try { writeFileSync(gi, folded); return gi; } catch { return null; }
  }

  // Never reorder, never touch a line of theirs. When the file already ends with our block, the new
  // entries join it; otherwise they open one.
  const base = folded === '' || folded.endsWith('\n') ? folded : `${folded}\n`;
  const next = endsWithIgnoreBlock(base)
    ? `${base}${add.join('\n')}\n`
    : `${base}${base === '' ? '' : '\n'}${AGENT_HARNESS_IGNORE_HEADER}\n${add.join('\n')}\n`;
  try {
    if (folded === text && next.startsWith(text)) appendFileSync(gi, next.slice(text.length));
    else writeFileSync(gi, next);
    if (target) {
      const statePath = targetPaths(target, undefined, cwd).stateFile;
      const state = readState(statePath);
      state.ignoreEntriesAdded = [...new Set([...(state.ignoreEntriesAdded || []), ...add.map(norm)])].sort();
      writeState(statePath, state);
    }
    return gi;
  } catch { return null; }
}

export function collisions({ cwd = process.cwd(), target, home, skillIds = [] }) {
  const paths = targetPaths(target, home, cwd);
  const managed = new Set(Object.keys(readState(paths.stateFile).skills || {}));
  return skillIds.filter((id) => !managed.has(id) && existsSync(paths.skillDir(id)));
}

// The same test as `collisions`, across every target of a plan, as the paths the user would recognise.
// `onboard` puts these in the plan itself, so the id the user accepts is an id that names them.
export function ownSkillPaths({ cwd = process.cwd(), targets = [], skillIds = [], home }) {
  const found = targets.flatMap((target) => collisions({ cwd, target, home, skillIds })
    .map((id) => relative(cwd, targetPaths(target, home, cwd).skillDir(id)).split(sep).join('/')));
  return [...new Set(found)].sort();
}

export function listInstalled({ target, home, cwd = process.cwd() }) {
  const paths = targetPaths(target, home, cwd);
  return Object.keys(readState(paths.stateFile).skills);
}

export function listInstalledAgents({ target, home, cwd = process.cwd() }) {
  const state = readState(targetPaths(target, home, cwd).stateFile);
  const explicit = new Set(state.explicitAgents || []);
  return (state.agents || []).map((id) => {
    const agent = agentByName(id);
    return {
      id,
      source: agentNames().includes(id) ? 'base' : explicit.has(id) ? 'explicit' : 'skill',
      skills: agent?.skills || [],
    };
  });
}

export function listInstalledCommands({ target, home, cwd = process.cwd() }) {
  const state = readState(targetPaths(target, home, cwd).stateFile);
  return (state.commands || []).map((id) => ({ id, path: commandPath(target, cwd, id) }))
    .filter((entry) => entry.path && existsSync(entry.path));
}

export async function uninstall({ skillIds = [], agentIds = [], target, home, cwd = process.cwd(), dryRun }) {
  const paths = targetPaths(target, home, cwd);
  const state = readState(paths.stateFile);
  const removed = [];
  const managedPaths = [paths.stateFile];
  for (const id of skillIds) {
    const entry = state.skills[id];
    if (!entry) continue;
    for (const f of entry.files) {
      managedPaths.push(f);
      removed.push(f);
    }
  }
  const previousExplicit = state.explicitAgents || readManifest(cwd)?.agents || [];
  const nextExplicit = previousExplicit.filter((id) => !agentIds.includes(id));
  const remainingSkillIds = Object.keys(state.skills || {}).filter((id) => !skillIds.includes(id));
  const desiredAgents = resolveAgentNames(remainingSkillIds, nextExplicit);
  const staleAgents = (state.agents || []).filter((id) => !desiredAgents.includes(id));
  for (const id of staleAgents) {
    const file = agentPath(target, cwd, id);
    if (file) { managedPaths.push(file); removed.push(file); }
  }
  const explicitChanged = nextExplicit.length !== previousExplicit.length;
  if (!removed.length && !explicitChanged) return removed;
  if (dryRun) return [...new Set(removed)];
  createBackup({ cwd, operation: 'uninstall', target, paths: [...new Set(managedPaths)], cliVersion: CLI_VERSION });
  for (const id of skillIds) {
    const entry = state.skills[id];
    if (!entry) continue;
    for (const f of entry.files) {
      if (existsSync(f)) rmSync(f, { recursive: true, force: true });
    }
    delete state.skills[id];
  }
  const agentResult = reconcileAgents(target, cwd, readDeveloperTier(cwd), state.agents || [], desiredAgents);
  state.agents = agentResult.names;
  state.agentCollisions = agentResult.collisions;
  state.explicitAgents = nextExplicit;
  const desiredCommands = resolveCommands({
    target,
    skills: remainingSkillIds,
    agents: state.agents,
    memoryMode: state.memory?.mode || 'unsupported',
  });
  const commandResult = reconcileCommands(target, cwd, state.commands || [], desiredCommands);
  removed.push(...commandResult.removed);
  state.commands = commandResult.names;
  state.commandCollisions = commandResult.collisions;
  writeState(paths.stateFile, state);
  const manifest = readManifest(cwd);
  if (manifest) writeManifest(cwd, {
    ...manifest,
    skills: manifest.skills.filter((id) => !skillIds.includes(id)),
    agents: manifest.agents.filter((id) => !agentIds.includes(id)),
  });
  // Una externa se va entera: enlace (arriba), base, marca y entrada del lock, si ningún otro asistente la usa.
  // El estado de este asistente ya está escrito, así que no hace falta excluirlo.
  releaseExternals({ cwd, ids: skillIds, home });
  return [...new Set(removed)];
}

// Reconcile an accepted onboarding plan as a replacement, not an additive install.
// Ownership comes only from the target state file; unrelated files in the assistant
// directory are left untouched.
export function removeTargetInstall({ target, home, cwd = process.cwd() }) {
  const paths = targetPaths(target, home, cwd);
  const state = readState(paths.stateFile);
  const ignored = [paths.stateFile, ...(target === 'claude' ? [join(cwd, CLAUDE_WORKTREES)] : [])];
  const ownedIgnoreEntries = new Set(state.ignoreEntriesAdded || []);
  const owned = [
    ...Object.values(state.skills || {}).flatMap((entry) => entry.files || []),
    ...(state.agents || []).map((name) => agentPath(target, cwd, name)).filter(Boolean),
    ...(state.commands || []).map((name) => commandPath(target, cwd, name)).filter(Boolean),
    paths.stateFile,
  ];
  // Una externa instalada es una ubicación gestionada: lo prueba el catálogo, o el lock que escribió el instalador.
  const externalLock = readExternalLock(cwd);
  const declaredLocationsAreExact = Object.entries(state.skills || {}).every(([id, entry]) =>
    /^[a-z0-9][a-z0-9._-]*$/i.test(id)
    && (isOwnSkill(id) || externalEntries().some((e) => e.id === id) || Object.hasOwn(externalLock, id))
    && (entry.files || []).every((file) => resolve(file) === resolve(paths.skillDir(id))))
    && (state.agents || []).every((name) => {
      if (!allAgentNames().includes(name)) return false;
      const file = agentPath(target, cwd, name);
      return file && owned.some((candidate) => resolve(candidate) === resolve(file));
    })
    && (state.commands || []).every((name) => {
      if (!allPotentialCommandNames().includes(name)) return false;
      const file = commandPath(target, cwd, name);
      return file && owned.some((candidate) => resolve(candidate) === resolve(file));
    });
  const root = resolve(cwd);
  const safe = (file) => {
    const absolute = resolve(file);
    if (absolute === root || !absolute.startsWith(`${root}${sep}`)) return false;
    const parts = relative(root, dirname(absolute)).split(sep).filter(Boolean);
    let cursor = root;
    for (const part of parts) {
      cursor = join(cursor, part);
      if (!existsSync(cursor)) break;
      if (lstatSync(cursor).isSymbolicLink()) {
        const destination = realpathSync(cursor);
        if (destination !== root && !destination.startsWith(`${root}${sep}`)) return false;
      }
    }
    return true;
  };
  if (!declaredLocationsAreExact || owned.some((file) => !safe(file))) throw new Error(`AGENT_HARNESS_PREVIOUS_INSTALL_INCOMPATIBLE: ${target} state contains a path outside its managed locations`);
  for (const entry of Object.values(state.skills || {})) {
    for (const file of entry.files || []) { ignored.push(file); rmSync(file, { recursive: true, force: true }); }
  }
  for (const name of state.agents || []) {
    const file = agentPath(target, cwd, name);
    if (file) { ignored.push(file); rmSync(file, { recursive: true, force: true }); }
  }
  for (const name of state.commands || []) {
    const file = commandPath(target, cwd, name);
    if (file) { ignored.push(file); rmSync(file, { recursive: true, force: true }); }
  }
  unwireHook(target, paths);
  unwireMemory(target, cwd);
  unwireKnowledge(target, cwd);
  rmSync(paths.stateFile, { force: true });
  const gitignore = join(cwd, '.gitignore');
  if (existsSync(gitignore)) {
    const stale = new Set(ignored.map((path) => relative(cwd, path).split(sep).join('/').replace(/^\//, '').replace(/\/$/, ''))
      .filter((entry) => ownedIgnoreEntries.has(entry)));
    const lines = readFileSync(gitignore, 'utf8').split('\n');
    const kept = lines.filter((line) => !stale.has(line.trim().replace(/^\//, '').replace(/\/$/, '')));
    writeFileSync(gitignore, kept.join('\n'));
  }
}

export function pruneSharedBases({ cwd = process.cwd(), skillIds = [] }) {
  const versions = readBaseVersions(cwd);
  const lock = readExternalLock(cwd);
  const wanted = new Set(skillIds);
  for (const id of Object.keys(versions)) {
    if (wanted.has(id)) continue;
    rmSync(baseDir(id, cwd), { recursive: true, force: true });
    delete versions[id];
    // La procedencia de una externa vive y muere con su base.
    delete lock[id];
  }
  writeBaseVersions(cwd, versions);
  writeExternalLock(cwd, lock);
}

// `external` y `codeFlowFloor` se inyectan solo en los tests; en producción son el catálogo del paquete y
// CODE_FLOW_FLOOR. Una externa del suelo del flujo se descarga aquí igual que una propia se copia.
export async function syncInstalled({ target, home, cwd = process.cwd(), dryRun = false, external = {}, codeFlowFloor = CODE_FLOW_FLOOR }) {
  const paths = targetPaths(target, home, cwd);
  const state = readState(paths.stateFile);
  // The per-target state is machine wiring and does not travel, so a fresh clone has
  // none of it: sync found zero skills and did nothing, leaving someone with a repo that
  // declares a harness and has none. The committed manifest is exactly the declaration
  // to rebuild from, and it is sitting right there.
  const ids = Object.keys(state.skills || {});
  const manifest = readManifest(cwd);
  const governedSkills = manifest?.onboarding?.plan?.policy?.skills;
  // The accepted plan is a FLOOR, not a ceiling. Reading it as the whole declaration is what deleted
  // users' skills: `add` recorded the new skill in `manifest.skills` — the living list — and sync
  // then rebuilt from a governed list that predated it and pruned the difference, recursively.
  // Reported by a user and reproduced 2026-09-17. The receipt stays untouched, because it is
  // hash-checked against what the user accepted and is not a log of what happened since.
  const declaredRaw = governedSkills
    ? [...new Set([...governedSkills, ...(manifest?.skills || [])])].sort()
    : (ids.length ? ids : (manifest?.skills || []));
  // A declaration is frozen at the moment it was written, so a skill the catalog later makes
  // mandatory never reaches an existing harness: `add` and `install` apply the floor, sync did
  // not, and sync is the only one an upgrade runs. Applied only to a harness that already declares
  // something: a directory declaring nothing is not a harness missing its floor.
  // Lo mismo con el flujo del gate: si el gate está conectado, sus skills llegan con el update.
  const declared = declaredRaw.length
    ? withCodeFlowFloor(withDefaultSkillFloor(declaredRaw), manifest?.onboarding?.plan?.policy, codeFlowFloor)
    : declaredRaw;
  const declaredAgents = state.explicitAgents?.length ? state.explicitAgents : (manifest?.agents || []);
  if (!declared.length && !declaredAgents.length) return dryRun ? { dryRun: true, synced: [], syncedAgents: [], paths: [] } : { synced: [], syncedAgents: [], backup: null };
  if (dryRun) {
    const catalog = external.catalog ?? loadExternalCatalog();
    return {
      dryRun: true,
      synced: declared,
      syncedAgents: declaredAgents,
      paths: managedPathsForInstall({ skillIds: declared, agentIds: declaredAgents, target, home, cwd, policy: manifest?.onboarding?.plan?.policy, catalog }),
      externals: pendingExternalDownloads({ skillIds: declared, catalog, cwd, baseVersions: readBaseVersions(cwd), ownIds: isOwnSkill }),
    };
  }
  const nextState = await applyInstall({
    skillIds: declared,
    agentIds: declaredAgents,
    target,
    home,
    cwd,
    operation: 'sync',
    policy: manifest?.onboarding?.plan?.policy,
    onboarding: manifest?.onboarding,
    external,
  });
  return { synced: declared, syncedAgents: declaredAgents, backup: nextState.backup, externalFailures: nextState.externalFailures };
}

// Remove EVERYTHING agent-harness put in this project: installed skills across all targets,
// the wired hooks (settings.json entries / AGENTS-blocks / cursor rules), and the
// shared `.agent-harness/` (base + hook scripts + version marker). `docs/` is the user's
// own knowledge — kept unless `withDocs` is set. Returns the paths touched.
// Note: backups live under `.agent-harness/backups/`, which this removes — so purge does not
// snapshot (a pre-purge backup would delete itself). It is the deliberate escape hatch.
const CLAUDE_WORKTREES = '.claude/worktrees/';
const AGENT_HARNESS_IGNORE_HEADER = '# agent-harness local state (hooks, seals, logs) and managed skill links — machine-local';
// La cabecera de la 1.3.x (ADR-003): un bloque que empieza con ella sigue siendo nuestro, y al plegar
// los bloques se escribe con la cabecera nueva.
const LEGACY_IGNORE_HEADER = '# rsc local state (hooks, seals, logs) and managed skill links — machine-local';
const isIgnoreHeader = (line) => line === AGENT_HARNESS_IGNORE_HEADER || line === LEGACY_IGNORE_HEADER;

// Merge consecutive agent-harness blocks into the first: drop a repeated header and the blank seam before it
// when the block above was ours too. A block of the user's in between ends ours, so nothing of
// theirs is ever moved or absorbed.
export function foldIgnoreBlocks(text) {
  const out = [];
  let ours = false;
  let afterBlank = false;
  for (let line of text.split('\n')) {
    if (isIgnoreHeader(line)) {
      line = AGENT_HARNESS_IGNORE_HEADER;
      if (ours && afterBlank) {
        while (out.length && out[out.length - 1].trim() === '') out.pop();
        afterBlank = false;
        continue;
      }
      ours = true;
    } else if (line.trim() === '') {
      afterBlank = true;
      out.push(line);
      continue;
    } else if (afterBlank) {
      ours = false;
    }
    afterBlank = false;
    out.push(line);
  }
  return out.join('\n');
}

function endsWithIgnoreBlock(text) {
  const lines = text.replace(/\n+$/, '').split('\n');
  let i = lines.length - 1;
  while (i > 0 && lines[i - 1].trim() !== '') i -= 1;
  return isIgnoreHeader(lines[i]);
}

export async function purge({ home, cwd = process.cwd(), withDocs = false, dryRun = false } = {}) {
  const removed = [];
  const drop = (p, recursive = false) => {
    if (!existsSync(p)) return;
    removed.push(p);
    if (!dryRun) rmSync(p, { recursive, force: true });
  };
  for (const target of TARGET_IDS) {
    const paths = targetPaths(target, home, cwd);
    if (existsSync(paths.stateFile)) {
      const state = readState(paths.stateFile);
      for (const id of Object.keys(state.skills || {})) {
        for (const f of state.skills[id].files || []) drop(f, true);
      }
      for (const name of state.commands || []) {
        const file = commandPath(target, cwd, name);
        if (file) drop(file);
      }
      for (const name of state.agents || []) {
        const file = agentPath(target, cwd, name);
        if (file) drop(file);
      }
      drop(paths.stateFile);
    }
    // Unwiring mutates shared config files, so only run it for real (dry runs report
    // those files without touching them).
    if (!dryRun) {
      removed.push(...unwireHook(target, paths));
      removed.push(...unwireMemory(target, cwd));
      removed.push(...unwireKnowledge(target, cwd));
    } else {
      removed.push(...memoryArtifactsPresent(target, cwd));
      removed.push(...knowledgeArtifactsPresent(target, cwd));
    }
    // A lost state file also loses proof of ownership. Leave same-named user files
    // behind rather than guessing from a catalog id and deleting their work.
  }
  drop(join(cwd, '.agent-harness'), true);
  if (withDocs) drop(join(cwd, 'docs'), true);
  return [...new Set(removed)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = process.argv.slice(2);
  applyInstall({ skillIds: ids, target: 'claude' }).then(() => console.log('installed', ids.join(', ')));
}
