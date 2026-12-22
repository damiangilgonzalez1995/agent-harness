import { pruneClaudeBootstrap } from './claude-lifecycle.js';
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { linkOrCopy } from './index.js';
import { ensureShadowClaudeMd, removeShadowClaudeMd } from './agents-md-shadow.js';
import { RETIRED_PLUGINS } from './plugin-check.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// Shell tools the PreToolUse guards listen on. On Windows the primary shell is the PowerShell tool,
// so a `Bash`-only matcher let `git push --force` or a commit without gitmoji through unasked.
const SHELL_TOOLS = 'Bash|PowerShell';
const ARCHIVE_TOOLS = 'Read|Grep|Glob|Edit|MultiEdit|Write|NotebookEdit|Bash|PowerShell';

// Mods de la terminal de Claude Code que el harness deja activados en cada proyecto.
// Los dos `@harness-mods` viven en este mismo repo (`mods/plugins/`, catálogo de los mods en
// la raíz del repo): context-bar y where-am-i.
// `cache-tax` mantiene caliente la caché del prompt en las pausas, y eso gasta tokens.
export const CLAUDE_CODE_MODS = Object.freeze([
  { id: 'skins@hellosverre-mods', marketplace: 'hellosverre-mods', repo: 'hellosverre/claude-skins' },
  { id: 'savvy-progress@claude-kit', marketplace: 'claude-kit', repo: 'johnnyvizz/claude-kit' },
  { id: 'cache-tax@claude-code-mods', marketplace: 'claude-code-mods', repo: 'karanb192/claude-code-mods' },
  { id: 'context-bar@harness-mods', marketplace: 'harness-mods', repo: 'damiangilgonzalez1995/agent-harness' },
  { id: 'where-am-i@harness-mods', marketplace: 'harness-mods', repo: 'damiangilgonzalez1995/agent-harness' },
]);

// Plugins de terceros que acompañan a la skill de su dominio (issue #66, ADR-001 D5). No pasan por el
// descargador de skills: se declaran en .claude/settings.json y es Claude Code quien los instala; el
// aviso de plugin-check da el comando exacto mientras falten. A diferencia de los mods de arriba NO van
// siempre: se declaran solo si alguna de sus `withSkills` está en la instalación, o si el plan los pide
// por nombre (`policy.plugins`). Una instalación mínima no activa ninguno.
//
// `sha` es el commit del repo en el que se comprobó la licencia y que el marketplace queda fijado a él
// (`extraKnownMarketplaces.<m>.source.ref`, que Claude Code admite desde la v2.1.324). El plugin de cada
// uno va por ruta relativa dentro de su marketplace, así que fijar el marketplace fija también el plugin.
// Subir de versión es un PR: cambiar el `sha` aquí, tras leer qué cambió en el repo.
export const OPTIONAL_PLUGINS = Object.freeze([
  { id: 'floorplan@floorplan', marketplace: 'floorplan', repo: 'haydenschmitty/floorplan', sha: '94f81b463b7617e06d873ac71323ce71644c8399', license: 'MIT', withSkills: ['codebase-onboarding'] },
  { id: 'openaeo@jam', marketplace: 'jam', repo: 'wespreadjam/openaeo', sha: 'c2ceed6613c58da37aea4b5e1e4df97f8fb3d659', license: 'MIT', withSkills: ['seo-geo'] },
  { id: 'web-agent-testers@web-agent-testers', marketplace: 'web-agent-testers', repo: 'pierridotite/web-agent-testers', sha: 'af8259752a2d8677729275ee9f6a389a05f626a5', license: 'MIT', withSkills: ['revision-interfaz'] },
]);

// Los plugins opcionales que le tocan a esta lista de skills.
export function optionalPluginsFor(skillIds) {
  const have = new Set(skillIds || []);
  return OPTIONAL_PLUGINS.filter((p) => p.withSkills.some((id) => have.has(id)));
}

const FULL_SHA = /^[0-9a-f]{40}$/;

// Mods que el harness activaba y ya no existen. Al reinstalar se quitan de `enabledPlugins`: si se
// quedaran, Claude Code buscaría en el marketplace un plugin que ya no está. La lista vive en
// plugin-check.mjs, que también la necesita y viaja solo como hermano en .agent-harness/.
export const RETIRED_CLAUDE_CODE_MODS = RETIRED_PLUGINS;

export function writeSkill(id, fromDir, toPath) {
  // Migrate away from the legacy nested layout (.claude/skills/rsc/<id>) that
  // Claude Code never discovered — it only reads .claude/skills/<name>/SKILL.md.
  // toPath is now .claude/skills/<id>; drop the stale rsc/ sibling if present.
  const legacy = join(dirname(toPath), 'rsc');
  if (existsSync(legacy)) rmSync(legacy, { recursive: true, force: true });
  return linkOrCopy(fromDir, toPath);
}

// A hook entry, stringified with its path separators normalized to `/`.
//
// This exists because of a Windows bug that cost real users 4× the context budget. `join()` yields
// `.agent-harness\session-start.mjs` on Windows, `JSON.stringify` escapes that to `.agent-harness\\session-start.mjs`,
// and all seven dedup filters below searched for a forward-slash needle (`.agent-harness/session-start.`).
// The needle never matched, so every `install` / `add` / `sync` APPENDED a hook instead of replacing
// it: a real Windows box reported every hook present four times, which means the `suggest` always-on
// body was injected 4× per session start and all six guards ran 4× per command.
//
// Worse, and unreported: `unwireHook` uses the same needles, so on Windows `uninstall` and `purge`
// removed NONE of the hooks they claim to remove — a cleanup that silently cleans nothing.
//
// ONE replacement, and only the JSON-escaped form. `JSON.stringify` escapes every backslash as
// `\\`, so a separator always arrives doubled and a LONE backslash in the JSON text is never a
// separator — it is some other escape (`\"`, `\n`, `\uXXXX`). Collapsing those too would mangle
// them for no gain, which is why the second `.replace(/\\/g, '/')` this started with is gone: a
// mutation pass showed nothing depended on it.
//
// Normalizing the HAYSTACK (never the needle) keeps every call site readable as a plain POSIX path,
// and keeps a user's own `C:\...\my-own-hook.mjs` from ever looking like an agent-harness hook.
// `scripts/doctor.js` already handled both forms; this is that knowledge, shared.
//
// The same normalization covers the 1.3.x names (ADR-003): a hook still pointing at `.rsc/…` or at
// `.claude/rsc-bootstrap.mjs` reads as the current one, so every filter below replaces it instead of
// stacking a second copy next to it, and `unwire` removes it.
export function hookWiringOf(entry) {
  return JSON.stringify(entry).replace(/\\\\/g, '/')
    .replace(/\/\.rsc\//g, '/.agent-harness/')
    .replace(/\/rsc-bootstrap\.mjs/g, '/agent-harness-bootstrap.mjs');
}

// Inverse of wireHook: drop every agent-harness hook entry (any command pointing at a
// .agent-harness/ script — session-start, worklog-checkpoint, ship-guard, danger-guard, … —
// plus the legacy cat-form) from settings.json, across all events. User hooks and
// other settings are preserved. Empty event arrays (and an empty hooks object) are
// pruned so we don't leave noise behind.
export function unwireHook(paths) {
  const finish = (removed) => { pruneClaudeBootstrap(paths.projectRoot); return removed; };

  // The shadow CLAUDE.md exists only to keep the hook from being doubled by a natively-read
  // AGENTS.md. Unwiring the hook removes the reason for it. Only ever takes back an untouched one.
  const shadow = removeShadowClaudeMd(paths.projectRoot);
  const removed = shadow ? [shadow] : [];

  const file = paths.hookTarget;
  if (!existsSync(file)) return finish(removed);
  let settings;
  try { settings = JSON.parse(readFileSync(file, 'utf8')); } catch { return finish(removed); }
  if (!settings.hooks) return finish(removed);
  for (const event of Object.keys(settings.hooks)) {
    settings.hooks[event] = (settings.hooks[event] || []).filter((e) => {
      const s = hookWiringOf(e);
      return !s.includes('.agent-harness/') && !s.includes('skills/rsc/suggest');
    });
    if (settings.hooks[event].length === 0) delete settings.hooks[event];
  }
  if (Object.keys(settings.hooks).length === 0) delete settings.hooks;
  writeFileSync(file, JSON.stringify(settings, null, 2) + '\n');
  return finish([...removed, file]);
}

// SessionStart runs a project-local session-start.mjs via `node`: it prints
// suggest's always-on body, an onboarding banner when the workspace has no harness
// profile yet, and an auto-ingest nudge when the inbox has un-ingested material. We
// invoke with `node` (not bash) so the hook runs on Windows too. We materialize the
// script next to the shared base and point the hook at it. Any prior agent-harness SessionStart
// entry (the old `cat …/suggest/SKILL.md` form, or a previous `.sh`/`.mjs` script
// form) is dropped before we add the current one — idempotent, migrating legacy and
// bash-era hooks in place. Other (non-agent-harness) SessionStart hooks are preserved.
// Commands name the project through ${CLAUDE_PROJECT_DIR}, never through the absolute
// path of the folder it happened to be installed in. Baking that path in is what made a
// harness unshareable: a committed settings.json was broken in every other checkout, and
// even renaming your own folder broke it. The variable is resolved by the client at run
// time, so the same bytes work on every machine — which is the precondition for the
// manifest being worth committing at all.
const P = '${CLAUDE_PROJECT_DIR}';
const at = (...seg) => `${P}/${seg.join('/')}`;

// Everything below points at `.agent-harness/`, which git does not carry — so in a clone every one of these
// commands runs against a file that is not there and the client shows the module loader's stack
// trace instead of a hook. The fix is not to make each script survive its own absence (it cannot:
// the guards import only node builtins, so a missing entry file fails before a line of theirs runs).
// The fix is to point the wiring at a file that IS committed, and let it decide: delegate when the
// harness is mounted, speak once when it is not.
//
// The script's own path stays in the command as an argument, so every dedup/unwire needle
// (`.agent-harness/session-start.`, `.agent-harness/ship-guard.`, …) still matches and idempotency is untouched.
// Three modes, because a hook's event decides what it is allowed to say. `announce` is the one hook
// that may open with the offer (one per session, no marker needed). `guard` is a shell guard, and in
// an unbuilt harness it is the only place that can notice someone is about to do the thing the
// missing guard protected. `quiet` delegates and never speaks.
const BOOTSTRAP = '.claude/agent-harness-bootstrap.mjs';
const viaBootstrap = (mode, target, ...args) =>
  [`node "${at(...BOOTSTRAP.split('/'))}"`, `"${mode}"`, `"${P}"`, `"${target}"`, ...args].join(' ');

export function wireHook(paths, sourceMd, policy = {}) {
  const scriptDest = join(paths.projectRoot, '.agent-harness', 'session-start.mjs');
  mkdirSync(dirname(scriptDest), { recursive: true });
  // Shared by session-start + userprompt-gate. Hooks are materialized file by file, so a module
  // they import must be copied as their SIBLING — a subdirectory import would break once copied.
  copyFileSync(join(HERE, 'hook-once.mjs'), join(paths.projectRoot, '.agent-harness', 'hook-once.mjs'));
  copyFileSync(join(HERE, 'plugin-check.mjs'), join(paths.projectRoot, '.agent-harness', 'plugin-check.mjs'));
  // Shared by the shell guards: what a command really runs, `bash -c` and `eval` unwrapped. A sibling
  // for the same reason; a guard without it reads the raw command as before.
  copyFileSync(join(HERE, 'shell-unwrap.mjs'), join(paths.projectRoot, '.agent-harness', 'shell-unwrap.mjs'));
  // Same reason: session-start imports the reaper for the landed-worktree sweep, so it travels as a
  // sibling too. Missing it does not break startup — the sweep is wrapped — it just goes silent.
  copyFileSync(join(HERE, 'worktree-reaper.mjs'), join(paths.projectRoot, '.agent-harness', 'worktree-reaper.mjs'));
  copyFileSync(join(HERE, 'session-start.mjs'), scriptDest);
  // The one harness file that belongs in the committed tree rather than in `.agent-harness/`: it is the only
  // thing standing between a clone and seven stack traces, so it has to survive `git clone`.
  const bootstrapDest = join(paths.projectRoot, '.claude', 'agent-harness-bootstrap.mjs');
  mkdirSync(dirname(bootstrapDest), { recursive: true });
  copyFileSync(join(HERE, 'clone-bootstrap.mjs'), bootstrapDest);

  let suggestRel = at(relative(paths.projectRoot, paths.skillDir('suggest')).split(sep).join('/'), 'SKILL.md');
  const operationsSuggest = join(paths.projectRoot, '.agent-harness', 'suggest-always-on.md');
  if (policy.codeHooks === false) {
    writeFileSync(operationsSuggest, '# agent-harness-suggest — always-on operations layer\n\nRead `docs/wiki/harness/user-profile.md` before acting. Use `orient` to keep the user situated and `suggest` to offer a missing skill only when the current task needs it. Close with the configured orientation block.\n');
    suggestRel = at('.agent-harness', 'suggest-always-on.md');
  } else if (existsSync(operationsSuggest)) rmSync(operationsSuggest, { force: true });
  const cmd = viaBootstrap('announce', at('.agent-harness', 'session-start.mjs'), `"${suggestRel}"`, `"${P}"`);

  const file = paths.hookTarget;
  const settings = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  settings.hooks ||= {};
  settings.hooks.SessionStart ||= [];
  settings.hooks.SessionStart = settings.hooks.SessionStart.filter((e) => {
    const s = hookWiringOf(e);
    // drop legacy cat-form and any prior session-start script (.sh from the bash era, or .mjs)
    return !s.includes('skills/rsc/suggest') && !s.includes('.agent-harness/session-start.');
  });
  settings.hooks.SessionStart.push({ hooks: [{ type: 'command', command: cmd }] });

  // Worklog checkpoint: PreCompact + SessionEnd run a project-local
  // worklog-checkpoint.mjs via `node` that reminds the agent to capture what we did
  // this session into docs/raw/worklog/ (the work-driven on-ramp). Silent when
  // the workspace has no harness wiki. Registered idempotently on both events, with
  // any prior agent-harness worklog-checkpoint entry (.sh or .mjs) dropped first.
  const wlDest = join(paths.projectRoot, '.agent-harness', 'worklog-checkpoint.mjs');
  const written = [paths.hookTarget, scriptDest, wlDest, bootstrapDest];
  copyFileSync(join(HERE, 'worklog-checkpoint.mjs'), wlDest);
  const wlCmd = viaBootstrap('quiet', at('.agent-harness', 'worklog-checkpoint.mjs'), `"${P}"`);
  for (const event of ['PreCompact', 'SessionEnd']) {
    settings.hooks[event] ||= [];
    settings.hooks[event] = settings.hooks[event].filter(
      (e) => !hookWiringOf(e).includes('.agent-harness/worklog-checkpoint.'),
    );
    settings.hooks[event].push({ hooks: [{ type: 'command', command: wlCmd }] });
  }

  if (policy.codeHooks !== false) {
  // Ship guard: a PreToolUse(Bash) hook that DENIES switching to / merging the trunk
  // while the current feature branch has unpushed commits (uncommitted changes only get a
  // worktree hint: they may be the user's own) — forcing the
  // commit → push → PR close (the `ship` skill). Materialized + node-run (Windows-safe),
  // registered idempotently, fail-open, opt-out via .agent-harness/.no-ship-guard. Other
  // (non-agent-harness) PreToolUse hooks are preserved.
  const sgDest = join(paths.projectRoot, '.agent-harness', 'ship-guard.mjs');
  copyFileSync(join(HERE, 'ship-guard.mjs'), sgDest);
  // sello.mjs is ship-guard's sibling import (hooks are materialized file-by-file,
  // so the deterministic sello core must land next to the guard that loads it).
  copyFileSync(join(HERE, 'sello.mjs'), join(paths.projectRoot, '.agent-harness', 'sello.mjs'));
  const sgCmd = viaBootstrap('guard', at('.agent-harness', 'ship-guard.mjs'), `"${P}"`);
  settings.hooks.PreToolUse ||= [];
  settings.hooks.PreToolUse = settings.hooks.PreToolUse.filter(
    (e) => !hookWiringOf(e).includes('.agent-harness/ship-guard.'),
  );
  settings.hooks.PreToolUse.push({ matcher: SHELL_TOOLS, hooks: [{ type: 'command', command: sgCmd }] });

  // Gitmoji guard: a PreToolUse(Bash) hook that DENIES a `git commit` whose message
  // carries no gitmoji (gitmoji.dev) in front of the Conventional Commits header. The
  // convention lives in `git-workflow`; prose asks, this hook decides — at the one
  // deterministic moment the message exists. Only fires when the message is inline and
  // readable (-m / heredoc); editor commits, -F files and --amend --no-edit are allowed.
  // Materialized + node-run (Windows-safe), idempotent, fail-open, opt-out via
  // .agent-harness/.no-gitmoji.
  const gmDest = join(paths.projectRoot, '.agent-harness', 'gitmoji-guard.mjs');
  copyFileSync(join(HERE, 'gitmoji-guard.mjs'), gmDest);
  const gmCmd = viaBootstrap('guard', at('.agent-harness', 'gitmoji-guard.mjs'), `"${P}"`);
  settings.hooks.PreToolUse = settings.hooks.PreToolUse.filter(
    (e) => !hookWiringOf(e).includes('.agent-harness/gitmoji-guard.'),
  );
  settings.hooks.PreToolUse.push({ matcher: SHELL_TOOLS, hooks: [{ type: 'command', command: gmCmd }] });

  // Archive guard: docs/archive/ holds what `sweep` proved stale (TODOs, shipped tickets, wiki
  // pages). It sits with the code guards: sweep's evidence is git, and an operations project keeps
  // the single guard #273 promised it. Denies the file tools and the shell from looking inside;
  // putting things INTO it is allowed. Materialized + node-run, idempotent, fail-open, opt-out via
  // .agent-harness/.no-archive-guard.
  const agDest = join(paths.projectRoot, '.agent-harness', 'archive-guard.mjs');
  copyFileSync(join(HERE, 'archive-guard.mjs'), agDest);
  const agCmd = viaBootstrap('guard', at('.agent-harness', 'archive-guard.mjs'), `"${P}"`);
  settings.hooks.PreToolUse = settings.hooks.PreToolUse.filter(
    (e) => !hookWiringOf(e).includes('.agent-harness/archive-guard.'),
  );
  settings.hooks.PreToolUse.push({ matcher: ARCHIVE_TOOLS, hooks: [{ type: 'command', command: agCmd }] });

  // New-feature gate: a UserPromptSubmit hook that re-injects the SDD new-feature gate as
  // the most-recent instruction on every user turn. SessionStart injects the full gate (the
  // `suggest` body) once; this keeps the precedence rule salient regardless of how many
  // skills are installed or how long the session runs (otherwise a strongly-matched stack
  // skill can pull the model to code despite the gate being in context). UserPromptSubmit
  // stdout is added to context, so a plain print suffices. Materialized + node-run
  // (Windows-safe), idempotent, fail-open, opt-out via .agent-harness/.no-feature-gate. Other
  // (non-agent-harness) UserPromptSubmit hooks are preserved.
  const fgDest = join(paths.projectRoot, '.agent-harness', 'userprompt-gate.mjs');
  copyFileSync(join(HERE, 'userprompt-gate.mjs'), fgDest);
  const fgCmd = viaBootstrap('quiet', at('.agent-harness', 'userprompt-gate.mjs'), `"${P}"`);
  settings.hooks.UserPromptSubmit ||= [];
  settings.hooks.UserPromptSubmit = settings.hooks.UserPromptSubmit.filter(
    (e) => !hookWiringOf(e).includes('.agent-harness/userprompt-gate.'),
  );
  settings.hooks.UserPromptSubmit.push({ hooks: [{ type: 'command', command: fgCmd }] });
  written.push(sgDest, gmDest, agDest, fgDest, join(paths.projectRoot, '.agent-harness', 'sello.mjs'));
  } else {
    for (const event of ['PreToolUse', 'UserPromptSubmit']) {
      if (!settings.hooks[event]) continue;
      settings.hooks[event] = settings.hooks[event].filter((entry) => {
        const body = hookWiringOf(entry);
        return !body.includes('.agent-harness/ship-guard.') && !body.includes('.agent-harness/archive-guard.') &&
          !body.includes('.agent-harness/gitmoji-guard.') && !body.includes('.agent-harness/userprompt-gate.');
      });
      if (!settings.hooks[event].length) delete settings.hooks[event];
    }
    for (const name of ['ship-guard.mjs', 'archive-guard.mjs', 'gitmoji-guard.mjs', 'userprompt-gate.mjs', 'sello.mjs']) {
      rmSync(join(paths.projectRoot, '.agent-harness', name), { force: true });
    }
    written.push(operationsSuggest);
  }

  // Lo que alguien puso en `false` a mano es una decisión suya, también para los plugins opcionales:
  // se anota antes de que `policy.plugins` pise nada y se devuelve al final.
  const switchedOffByHand = Object.entries(settings.enabledPlugins || {}).filter(([, on]) => on === false).map(([id]) => id);
  // Un recibo de onboarding aceptado antes de retirar un plugin sigue trayéndolo en `policy.plugins`: el recibo
  // está protegido por hash y no se reescribe, así que el filtro va aquí, donde se consume.
  const planned = (policy.plugins || []).filter((id) => !RETIRED_CLAUDE_CODE_MODS.includes(id));
  if (planned.length) {
    settings.enabledPlugins ||= {};
    for (const id of planned) settings.enabledPlugins[id] = true;
  }

  // Los mods de Claude Code van en cada install y update, se use el flujo o no. Con el marketplace
  // en `extraKnownMarketplaces`, Claude Code ofrece instalarlos al abrir el proyecto. Un `false`
  // que alguien puso a mano es una decisión suya y se respeta.
  settings.extraKnownMarketplaces ||= {};
  settings.enabledPlugins ||= {};
  for (const { id, marketplace, repo } of CLAUDE_CODE_MODS) {
    settings.extraKnownMarketplaces[marketplace] ||= { source: { source: 'github', repo } };
    // Hasta la 1.3.x este repo se llamaba rsc-harness (ADR-003). GitHub redirige, pero el nombre se pone al día.
    const source = settings.extraKnownMarketplaces[marketplace].source;
    if (source?.source === 'github' && source.repo === 'damiangilgonzalez1995/rsc-harness') source.repo = repo;
    if (settings.enabledPlugins[id] !== false) settings.enabledPlugins[id] = true;
  }
  for (const id of RETIRED_CLAUDE_CODE_MODS) delete settings.enabledPlugins[id];

  // Plugins de terceros opcionales: los de la skill de su dominio y los que el plan pide por nombre.
  const wantedOptional = new Set([...(policy.plugins || []), ...optionalPluginsFor(policy.skillIds).map((p) => p.id)]);
  for (const { id, marketplace, repo, sha } of OPTIONAL_PLUGINS) {
    if (!wantedOptional.has(id)) continue;
    const declared = settings.extraKnownMarketplaces[marketplace];
    if (!declared) settings.extraKnownMarketplaces[marketplace] = { source: { source: 'github', repo, ref: sha } };
    // Un pin nuestro (mismo repo, ref de 40 hex) sube al commit actual; una rama o un repo que alguien puso a mano se queda.
    else if (declared.source?.source === 'github' && declared.source.repo === repo && FULL_SHA.test(declared.source.ref || '')) declared.source.ref = sha;
    settings.enabledPlugins[id] = !switchedOffByHand.includes(id);
  }

  // Overview: registra sola cada skill de revisión que se lanza, por la herramienta Skill
  // (PostToolUse) o escribiendo `/<skill>` (UserPromptSubmit). Fuera del bloque de hooks de código
  // porque `overview` es de suelo: va en todos los proyectos, y sin docs/overview/overview.json los
  // hooks no hacen nada. El motor viaja como hermano en `.agent-harness/overview.mjs` (nombre estable: el aviso
  // de session-start también lo importa) desde la carpeta de la skill, la única copia de su código.
  const ovEngine = join(paths.projectRoot, '.agent-harness', 'overview.mjs');
  copyFileSync(join(HERE, '..', 'skills', 'overview', 'scripts', 'overview.mjs'), ovEngine);
  const ovSkill = join(paths.projectRoot, '.agent-harness', 'overview-skill-hook.mjs');
  const ovPrompt = join(paths.projectRoot, '.agent-harness', 'overview-prompt-hook.mjs');
  copyFileSync(join(HERE, 'overview-skill-hook.mjs'), ovSkill);
  copyFileSync(join(HERE, 'overview-prompt-hook.mjs'), ovPrompt);
  settings.hooks.PostToolUse ||= [];
  settings.hooks.PostToolUse = settings.hooks.PostToolUse.filter(
    (e) => !hookWiringOf(e).includes('.agent-harness/overview-skill-hook.'),
  );
  settings.hooks.PostToolUse.push({
    matcher: 'Skill',
    hooks: [{ type: 'command', command: viaBootstrap('quiet', at('.agent-harness', 'overview-skill-hook.mjs'), `"${P}"`), timeout: 10 }],
  });
  settings.hooks.UserPromptSubmit ||= [];
  settings.hooks.UserPromptSubmit = settings.hooks.UserPromptSubmit.filter(
    (e) => !hookWiringOf(e).includes('.agent-harness/overview-prompt-hook.'),
  );
  settings.hooks.UserPromptSubmit.push({
    hooks: [{ type: 'command', command: viaBootstrap('quiet', at('.agent-harness', 'overview-prompt-hook.mjs'), `"${P}"`), timeout: 10 }],
  });
  written.push(ovEngine, ovSkill, ovPrompt);

  // Danger guard: its own decision, not part of the code-hook block above (#273). `init` promises it
  // to non-technical and mixed users whatever the project is, and a plan that predates the field is
  // read as "yes": a non-technical operations install gets the guard it was missing on its next sync,
  // and a technical user gets a guard that stands down at runtime.
  settings.hooks.PreToolUse ||= [];
  settings.hooks.PreToolUse = settings.hooks.PreToolUse.filter((e) => !hookWiringOf(e).includes('.agent-harness/danger-guard.'));
  if (policy.dangerGuard !== false) {
    // Danger guard: a PreToolUse(Bash) hook that DENIES irreversible foot-gun commands
    // (rm -rf, git push --force, DROP/TRUNCATE, DELETE/UPDATE without WHERE, dd to /dev,
    // curl|bash, …) when the user-profile says the user is NON-technical (default-safe
    // when no profile exists yet; never guards a fully `technical` user). Materialized +
    // node-run (Windows-safe), idempotent, fail-open, opt-out via .agent-harness/.no-danger-guard.
    const dgDest = join(paths.projectRoot, '.agent-harness', 'danger-guard.mjs');
    copyFileSync(join(HERE, 'danger-guard.mjs'), dgDest);
    const dgCmd = viaBootstrap('guard', at('.agent-harness', 'danger-guard.mjs'), `"${P}"`);
    settings.hooks.PreToolUse.push({ matcher: SHELL_TOOLS, hooks: [{ type: 'command', command: dgCmd }] });
    written.push(dgDest);
  } else {
    rmSync(join(paths.projectRoot, '.agent-harness', 'danger-guard.mjs'), { force: true });
  }
  if (!settings.hooks.PreToolUse.length) delete settings.hooks.PreToolUse;

  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(settings, null, 2) + '\n');

  // settings.json now names this project as agent-harness-wired, which is the predicate the shadow reads —
  // so this call belongs AFTER the write, not before it. No-op unless the root AGENTS.md also
  // carries the always-on body and no CLAUDE.md exists: see targets/agents-md-shadow.js.
  const shadow = ensureShadowClaudeMd(paths.projectRoot);
  if (shadow) written.push(shadow);
  return written;
}
