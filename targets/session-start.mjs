#!/usr/bin/env node
// agent-harness SessionStart payload (claude). Wired by targets/claude.js as `node ...` so
// it runs on every platform including Windows (no bash dependency).
//   argv[2] = absolute path to suggest's SKILL.md   argv[3] = absolute project root
// Always emits suggest's always-on body; appends an onboarding banner when the
// workspace has no harness profile yet, and an auto-ingest nudge when there is
// un-ingested material waiting in the inbox.
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { claimOnce, readHookInput } from './hook-once.mjs';

const STALE_AUDIT_DAYS = 14; // periodic skill-audit cadence (kept in sync with scripts/audit.js)

const suggestMd = process.argv[2];
const root = process.argv[3] || process.cwd();

// When agent-harness is wired in more than one scope (user + project), every scope runs this script and the
// always-on body lands once per scope. Both invocations share Claude Code's session_id, so the
// first one to claim the event emits and the rest stay silent. `source` is part of the key so a
// later compaction — which reuses the session_id — still re-injects, as it must.
// No session id (no stdin / older Claude Code) → claimOnce fails open and we emit as before.
const hook = readHookInput();
const emitBody = hook.session_id
  ? claimOnce(`ss:${hook.session_id}:${hook.source || 'startup'}`)
  : true;

const has = (...p) => existsSync(join(root, ...p));

// overview: el scan rápido arranca ya, en un hilo aparte, y corre mientras se hacen las comprobaciones
// locales. Solo el aviso (una vez por sesión) lo necesita. Devuelve { red, news }: las zonas en rojo y
// los hitos del roadmap que han pasado a `due` desde la última vez (el motor lo recuerda en
// .agent-harness/overview/roadmap-seen.json, así que la sesión siguiente no los repite). El motor viaja como hermano en
// .agent-harness/overview.mjs; si falta, falla o se pasa del tope (~800 ms), el aviso se calla. El scan es
// síncrono (git), así que el tope solo es real en un Worker que se puede terminar.
// Una vez por sesión de verdad: solo con source=startup. compact, resume y clear reutilizan el
// session_id y reinyectan el cuerpo de suggest, pero el aviso ya se dio.
const OVERVIEW_BUDGET_MS = Number((process.env.AGENT_HARNESS_OVERVIEW_BUDGET_MS ?? process.env.RSC_OVERVIEW_BUDGET_MS)) || 800;
// La misma ruta que CONFIG_REL en overview.mjs. No se importa del motor: cargarlo aquí costaría
// arranque, y si falta el import rompería el hook entero en vez de callar solo el aviso.
const OVERVIEW_CONFIG = ['docs', 'overview', 'overview.json'];
const overviewNotice = emitBody && (hook.source || 'startup') === 'startup';
const overviewScan = overviewNotice && has(...OVERVIEW_CONFIG) ? new Promise((done) => {
  let worker;
  const timer = setTimeout(() => { done(null); worker?.terminate().catch(() => {}); }, OVERVIEW_BUDGET_MS);
  try {
    worker = new Worker(`
      const { parentPort, workerData } = require('node:worker_threads');
      import(workerData.engine)
        .then((m) => { const s = m.scan({ root: workerData.root, fast: true, gh: false });
          let news = [];
          try { news = s && m.roadmapNews ? m.roadmapNews({ root: workerData.root, state: s }) : []; } catch {}
          parentPort.postMessage(s ? { red: s.zones.filter((z) => z.color === 'red').map((z) => z.id), news } : null); })
        .catch(() => parentPort.postMessage(null));`,
    { eval: true, workerData: { engine: new URL('./overview.mjs', import.meta.url).href, root }, stdout: true, stderr: true });
    worker.unref();
    worker.once('message', (msg) => { clearTimeout(timer); done(msg); worker.terminate().catch(() => {}); });
    worker.once('error', () => { clearTimeout(timer); done(null); });
  } catch { clearTimeout(timer); done(null); }
}) : Promise.resolve(null);

// The npm lookup (up to 1.5 s) starts now and runs while the local checks below do their work;
// the update block at the end only awaits it.
// The registry returns the whole package.json on `/latest`, so `agentHarnessFixes` arrives in the same
// response as the version. AGENT_HARNESS_LATEST_JSON / AGENT_HARNESS_LATEST override the lookup (tests / mirrors).
const latestDoc = (process.env.AGENT_HARNESS_NO_UPDATE_CHECK ?? process.env.RSC_NO_UPDATE_CHECK) ? Promise.resolve(null)
  : (process.env.AGENT_HARNESS_LATEST_JSON ?? process.env.RSC_LATEST_JSON) ? Promise.resolve().then(() => JSON.parse((process.env.AGENT_HARNESS_LATEST_JSON ?? process.env.RSC_LATEST_JSON))).catch(() => null)
  : (process.env.AGENT_HARNESS_LATEST ?? process.env.RSC_LATEST) ? Promise.resolve({ version: (process.env.AGENT_HARNESS_LATEST ?? process.env.RSC_LATEST) })
  : (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    try {
      const res = await fetch('https://registry.npmjs.org/@damiangilgonzalez%2fagent-harness/latest', { signal: ctrl.signal });
      return await res.json();
    } catch { return null; } finally { clearTimeout(timer); }
  })();

// Is a Context7 MCP server configured for this project (.mcp.json → mcpServers.context7)?
function hasContext7() {
  try {
    const mcp = JSON.parse(readFileSync(join(root, '.mcp.json'), 'utf8'));
    return Boolean(mcp.mcpServers && mcp.mcpServers.context7);
  } catch { return false; }
}

// Has a skill audit run within the cadence? Missing stamp → never audited → due.
function auditDue() {
  try {
    const { lastRun } = JSON.parse(readFileSync(join(root, '.agent-harness', 'audit.json'), 'utf8'));
    return (Date.now() - new Date(lastRun).getTime()) / 86400000 >= STALE_AUDIT_DAYS;
  } catch { return true; }
}

// Everything this hook says is collected first and written once, at the end (flushPayload).
// Claude Code keeps a hook's output only up to ~10 KB; past that the model gets a ~2 KB preview
// and the rest sits in a file nobody reads (#64). Writing as we go made the order an accident of
// the code: the orientation rule, last in suggest's body, was the first thing the preview lost.
const notices = [];
const out = (text) => { notices.push(String(text)); };
let suggestBody = '';
if (emitBody) {
  try { suggestBody = readFileSync(suggestMd, 'utf8'); } catch { /* missing → emit nothing */ }
}

// De-dup above only works when EVERY wired scope runs an updated hook. A scope left behind keeps
// emitting its own copy and cannot be silenced from here, so the only honest move is to say which
// scope is lagging and how to fix it. Cadence-limited (this is advice, not an alarm) and opt-out-able.
const SCOPE_WARN_DAYS = 7;

function versionAt(scopeRoot) {
  try { return readFileSync(join(scopeRoot, '.agent-harness', '.version'), 'utf8').trim() || null; } catch { return null; }
}

function isWiredScope(scopeRoot) {
  // settings.json stores the wired command with the separator the installing platform produced, and
  // JSON escapes a Windows backslash as a pair. Looking only for `.agent-harness/` therefore answered "not
  // wired" for every Windows scope — which made THIS detector, the one that warns about a duplicated
  // always-on body, blind on the exact platform where the body was being injected four times.
  //
  // Normalized inline rather than imported: hooks are materialized file by file, so this script can
  // only import a sibling in `.agent-harness/`. `targets/claude.js` (hookWiringOf) and `scripts/doctor.js`
  // carry the same one-liner for the same reason; the duplication is the price of the hook layout.
  try {
    const raw = readFileSync(join(scopeRoot, '.claude', 'settings.json'), 'utf8');
    return raw.replace(/\\\\/g, '/').includes('.agent-harness/');
  } catch { return false; }
}

function olderThan(a, b) {
  const pa = String(a).split('.').map(Number); const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) < (pb[i] || 0)) return true;
    if ((pa[i] || 0) > (pb[i] || 0)) return false;
  }
  return false;
}

function scopeWarnDue() {
  try {
    const { lastRun } = JSON.parse(readFileSync(join(root, '.agent-harness', 'dup-scope.json'), 'utf8'));
    return (Date.now() - new Date(lastRun).getTime()) / 86400000 >= SCOPE_WARN_DAYS;
  } catch { return true; }
}

if (!has('.agent-harness', '.no-scope-check') && scopeWarnDue()) {
  // The complementary scope: from a project root it is the user's home, and vice versa.
  const home = homedir();
  const other = resolve(root) === resolve(home) ? (hook.cwd && resolve(hook.cwd) !== resolve(home) ? hook.cwd : null) : home;
  const mine = versionAt(root);
  const theirs = other ? versionAt(other) : null;
  // Both versions must be readable to make a claim; an unreadable scope is not evidence of a problem.
  if (other && mine && theirs && isWiredScope(other) && olderThan(theirs, mine)) {
    out(`
===== agent-harness duplicate scope =====
agent-harness is wired in TWO scopes and one is out of date, so this session receives the always-on
block and the SDD gate TWICE — once per scope. Only the updated scope can de-duplicate.
  this scope:    ${root} (${mine})
  lagging scope: ${other} (${theirs})
ACTION: update the lagging scope, then it will stay silent on its own:
  cd "${other}" && npx @damiangilgonzalez/agent-harness@latest
Opt out with .agent-harness/.no-scope-check · this notice repeats at most every ${SCOPE_WARN_DAYS} days.
===================================
`);
    try {
      mkdirSync(join(root, '.agent-harness'), { recursive: true });
      writeFileSync(join(root, '.agent-harness', 'dup-scope.json'), JSON.stringify({ lastRun: new Date().toISOString() }) + '\n');
    } catch { /* unwritable → the notice simply repeats next session */ }
  }
}

const profile = join(root, 'docs', 'wiki', 'harness', 'user-profile.md');
const optout = join(root, '.agent-harness', '.no-harness');
const profileExists = existsSync(profile);
if (!existsSync(profile) && !existsSync(optout)) {
  out(`
===== agent-harness onboarding =====
Fresh setup: docs/wiki/harness/user-profile.md is missing.
ACTION: invoke \`init\` now (first contact: technical level + accompaniment dial) before the task.
If the user does not want a harness here: create .agent-harness/.no-harness
==========================
`);
}

// Auto-Ingest nudge: when a harness wiki exists and the inbox holds a real file
// (anything other than README.md / dotfiles / the _processed archive), tell the
// agent to run the Auto-Ingest Sweep. The hook only reminds; the agent does the
// scan + ingest. Cheap signal here; the thorough workspace scan lives in the sweep.
const inbox = join(root, 'docs', 'inbox');
if (existsSync(join(root, 'docs', 'wiki')) && existsSync(inbox)) {
  let pending = false;
  try {
    pending = readdirSync(inbox, { withFileTypes: true })
      .some((e) => e.isFile() && e.name !== 'README.md' && !e.name.startsWith('.'));
  } catch { /* unreadable → no nudge */ }
  if (pending) {
    out(`
===== agent-harness auto-ingest =====
Un-ingested material is waiting in docs/inbox/.
ACTION: run the Auto-Ingest Sweep now — ingest inbox/, then scan the workspace
(minus .agent-harness-ignore) for un-ingested documents, recording them in wiki/.ingested.json.
Originals are copied, never moved; deleting an emptied folder needs explicit consent.
===========================
`);
  }
}

// Stack hints: a short reminder that matches what THIS project is made of, so it costs nothing
// where it does not apply. The detail lives in the skills (`secure-coding`, `react`, `nextjs`);
// these lines are only the part that must be present before anyone asks. Emitted once per session
// (emitBody de-dups across scopes). Opt out with .agent-harness/.no-stack-hints.
function readText(...p) { try { return readFileSync(join(root, ...p), 'utf8'); } catch { return ''; } }
function stackOf() {
  const pkg = readText('package.json');
  const py = readText('pyproject.toml') + readText('requirements.txt');
  const dep = (re) => re.test(pkg);
  const front = dep(/"(react|preact|next|vue|nuxt|svelte|@sveltejs\/kit|solid-js|astro)"/);
  const back = dep(/"(express|fastify|hono|koa|@nestjs\/core|next|@supabase\/supabase-js|prisma|@prisma\/client|drizzle-orm|firebase)"/)
    || /fastapi|django|flask/i.test(py) || has('go.mod') || has('supabase')
    || has('.env') || has('.env.local') || has('.env.example') || has('app', 'api') || has('pages', 'api');
  return { front, back };
}
const skillIn = (id) => [root, homedir()].some((r) => existsSync(join(r, '.claude', 'skills', id, 'SKILL.md')));

// Inspo MCP (free design-reference library, inspomcp.dev): is it wired for THIS project? Looks in
// ~/.claude.json (user scope + this project's entry) and in the project's .mcp.json. A server counts
// when its key is `inspo` or its config points at inspomcp.dev / the inspo-mcp package. Anything
// unreadable or malformed answers "not connected": a broken config must never break the hook.
const INSPO_ADD = 'claude mcp add --transport http --scope user inspo https://inspomcp.dev/api/mcp';
function inspoConnected() {
  return mcpConnected('inspo', /inspomcp\.dev|inspo-mcp/);
}

// Same lookup for any MCP: a server counts when its key is `key` or its config matches `signature`
// (a server can be registered under another name). Unreadable or malformed → "not connected".
function mcpConnected(key, signature) {
  const isIt = (servers) => Boolean(servers) && typeof servers === 'object'
    && Object.entries(servers).some(([k, v]) => k === key || signature.test(JSON.stringify(v ?? '')));
  const norm = (p) => (process.platform === 'win32' ? resolve(p).toLowerCase() : resolve(p));
  try {
    const cfg = JSON.parse(readFileSync(join(homedir(), '.claude.json'), 'utf8'));
    if (isIt(cfg.mcpServers)) return true;
    for (const [dir, entry] of Object.entries(cfg.projects || {})) {
      if (norm(dir) === norm(root) && isIt(entry && entry.mcpServers)) return true;
    }
  } catch { /* unreadable → keep looking in the project */ }
  try { return isIt(JSON.parse(readFileSync(join(root, '.mcp.json'), 'utf8')).mcpServers); } catch { return false; }
}

// Chrome DevTools MCP (console, network, traces and screenshots of a live page). The harness never wires
// it (an MCP connection is one person's consent, like Context7 and Inspo): it only prints the command,
// with the version pinned. `npx -y chrome-devtools-mcp@latest` would run whatever gets published next.
// Bumping the version is a reviewed change of this constant. Silenced by .agent-harness/.no-chrome-devtools.
const CHROME_DEVTOOLS_VERSION = '1.17.0';
const CHROME_DEVTOOLS_ADD = `claude mcp add --scope user chrome-devtools -- npx -y chrome-devtools-mcp@${CHROME_DEVTOOLS_VERSION}`;
function devtoolsHint() {
  if (has('.agent-harness', '.no-chrome-devtools')) return '';
  if (mcpConnected('chrome-devtools', /chrome-devtools-mcp/)) return '';
  return `
Debugging a live page: the Chrome DevTools MCP (console, network, performance traces) is not connected. The first
time this session has to debug or measure a running page, offer it once: \`! ${CHROME_DEVTOOLS_ADD}\`, restart
Claude Code, check \`/mcp\`. The version is pinned on purpose. If they decline, create .agent-harness/.no-chrome-devtools.`;
}

// When and how to reach for Inspo, or a one-time offer to connect it. Silenced by .agent-harness/.no-inspo.
function designIdeasHint() {
  if (has('.agent-harness', '.no-inspo')) return '';
  if (inspoConnected()) {
    return `
Design ideas: the Inspo MCP is connected (real, curated sites searchable by style, colour or section).
Before designing a screen, and whenever the user is out of ideas, pull 3-5 references with
\`search_screens\` / \`find_by_color\` / \`find_examples_for_macrostructure\` and show them BEFORE
drawing anything. Static first: no motion until the still layout passes review.`;
  }
  return `
Design ideas: the Inspo MCP (free, no key; real sites searchable by style, colour or section) is not
connected. The first time this session designs a screen, redesigns, or the user is out of ideas,
warn BEFORE anything else (no reference, no proposal, no code first): tell them to install it with
\`! ${INSPO_ADD}\`, restart Claude Code, and check \`/mcp\` shows inspo connected. Wait for the
answer. If they decline, create .agent-harness/.no-inspo so it is not offered again, and carry on.`;
}
if (emitBody && !has('.agent-harness', '.no-stack-hints')) {
  const { front, back } = stackOf();
  if (back) {
    out(`
===== agent-harness security floor =====
This project has a backend, an API or secrets. Before shipping, and in any change that touches auth,
an endpoint, a table or a key, close these ten and PROVE each one (a request, a query, a command):
rate limiting · keys out of the code (.env) · production secrets in the platform (Vercel, Supabase,
GitHub) · limits per IP and per identity · validated inputs + parameterized queries · validation on
the SERVER (the browser's is UX) · RLS: each user sees only their data · hashed passwords, encrypted
data · sessions that expire · CORS only with your own domain.
Browser validates -> server validates too -> database refuses what the server forgot.
It is a starting point, not an audit.${skillIn('secure-coding') ? ' Detail and proofs: skill `secure-coding`, references/pre-publish.md. Audit: `hardening`.' : ''}
Opt out with .agent-harness/.no-stack-hints.
==============================
`);
  }
  if (front) {
    out(`
===== agent-harness front-end model =====
When building the front: component (a boundary, not a file) · state (outermost place that still
needs it: URL, server, shared parent, component; derive, never mirror) · hooks (an effect syncs
with the outside world, it does not compute) · rendering (pure, runs on every change) · hydration
(server HTML and first client render must match: no Date.now/Math.random/window in render).
Secrets and server-only data never go into a client component.${skillIn('react') || skillIn('nextjs') ? ' Detail: skills `react`, `nextjs` (references/mental-model.md, rendering-hydration.md).' : ''}${has('PRODUCT.md') ? '' : `
Design context: there is no PRODUCT.md. Before designing the FIRST screen of this project, ask the user once
whether to run \`/impeccable init\` (install: \`npx impeccable install\`); it records audience, purpose and
constraints that every later critique reads. If the UI already exists and there is no DESIGN.md, offer
\`/impeccable document\` instead. If they decline, do not ask again.${skillIn('flujo-interfaz') ? ' Which design skill leads each step: `flujo-interfaz`.' : ''}`}${designIdeasHint()}${devtoolsHint()}
Opt out with .agent-harness/.no-stack-hints.
===============================
`);
  }
}

// Recipe book: a skill is matched by its description, and "add rate limiting" does not read like
// "bring me a template", so with `copypasta` installed the agent still built pieces from scratch.
// Said once per session, only where the skill is installed (otherwise the command would not exist).
// The user decides: the agent offers the recipe, it never copies it unasked. Opt out with
// .agent-harness/.no-copypasta-hint.
if (emitBody && skillIn('copypasta') && !has('.agent-harness', '.no-copypasta-hint')) {
  out(`
===== agent-harness recipe book =====
Before creating the structure of a NEW piece (an API, an agent, memory, RAG, auth, rate limit,
observability, voice, settings, a React front end, its login, router or e2e), run
\`npx @damiangilgonzalez/agent-harness recipes list\` (skill \`copypasta\`). If a recipe fits, offer it to the user
in one line (its id and what it brings) before writing anything; copy it only on a yes. If none
fits, say so and build it by hand. Editing code that already exists is not a new piece.
Opt out with .agent-harness/.no-copypasta-hint.
===========================
`);
}

// overview: una línea si alguna zona está en rojo. Ya va deduplicada entre scopes (emitBody). Dice
// «en rojo» y no «piden revisión»: el KPI del dashboard con ese nombre cuenta también el ámbar.
// Y otra, aparte, solo si un hito del roadmap ha pasado a `due` desde la última sesión.
try {
  const found = await overviewScan;
  const red = found?.red;
  if (Array.isArray(red) && red.length) {
    const n = red.length;
    out(`
overview: ${n} ${n === 1 ? 'zona' : 'zonas'} en rojo (${red.join(', ')}) — \`/overview scan\`
`);
  }
  const news = Array.isArray(found?.news) ? found.news.filter((h) => h && typeof h.milestone === 'string' && typeof h.skill === 'string') : [];
  if (news.length) {
    const shown = news.slice(0, 2).map((h) => `«${h.milestone.slice(0, 60)}» → \`${h.skill}\``).join(', ');
    out(`
overview: toca ahora en el roadmap: ${shown}${news.length > 2 ? ` (+${news.length - 2})` : ''} — \`/overview show\`
`);
  }
} catch { /* el aviso nunca frena el arranque */ }

// Git required: version control is the substrate the SDD chain + ship guard assume.
// If the project is not under git, push for it once per session. Persist the user's
// "no" as .agent-harness/.no-git so the decision lives in a file and we stop re-asking.
if (!has('.git') && !has('.agent-harness', '.no-git')) {
  out(`
===== agent-harness git required =====
This project is NOT under version control (no .git/).
The SDD flow and the ship guard assume git. ACTION: offer to run \`git init\` now
(recommended). If the user declines, create .agent-harness/.no-git so I stop asking.
============================
`);
}

// Context7 MCP: only for active agent-harness projects (a profile exists). If the live-docs MCP
// isn't wired, nudge to add it once. Opt out per project with .agent-harness/.no-context7.
if (profileExists && !hasContext7() && !has('.agent-harness', '.no-context7')) {
  out(`
===== agent-harness context7 MCP =====
Context7 (live, version-correct library docs) is not configured for this project.
ACTION: install it once — \`claude mcp add --transport http context7 https://mcp.context7.com/mcp\`
then reload the session. If you don't want it here: create .agent-harness/.no-context7.
============================
`);
}

// Plugins activados pero sin instalar: settings.json los declara, Claude Code no los carga hasta un
// `claude plugin install`. Sale en cada sesión mientras falte alguno (se calla solo al instalarlos),
// también en la primera, antes del onboarding. Una vez por sesión aunque haya dos scopes cableados.
// El detector viaja como hermano; si falta (instalación vieja), el aviso se calla.
// Opt-out: .agent-harness/.no-plugin-check.
if (emitBody && !has('.agent-harness', '.no-plugin-check')) {
  try {
    const { pendingPlugins, pluginNotice } = await import('./plugin-check.mjs');
    const notice = pluginNotice(pendingPlugins(root));
    if (notice) out(notice);
  } catch { /* fail-open */ }
}

// Periodic skill audit: for active agent-harness projects, nudge to re-audit when the last run
// is stale (or never ran). Running \`agent-harness audit\` stamps .agent-harness/audit.json and silences
// this for the cadence. Opt out with .agent-harness/.no-audit.
if (profileExists && auditDue() && !has('.agent-harness', '.no-audit')) {
  out(`
===== agent-harness skill audit =====
A skill audit is due (runs at most every ${STALE_AUDIT_DAYS} days). It flags overlapping
skills and skills with no footprint in this project.
ACTION: run \`npx @damiangilgonzalez/agent-harness audit\`. Opt out with .agent-harness/.no-audit.
===========================
`);
}

// CLAUDE.md hygiene: the root CLAUDE.md is read on EVERY turn, so an overgrown one (usually
// the Knowledge map accreting a row per wiki article) is a permanent context tax that rots
// adherence. When it passes the ~200-line 2026 budget, nudge to offload the index into
// docs/wiki/index.md and keep CLAUDE.md a short pointer (the `harness` skill owns the move;
// it's a relocation, not a delete). Opt out with .agent-harness/.no-claudemd-check.
const CLAUDEMD_MAX_LINES = 200;
if (!has('.agent-harness', '.no-claudemd-check')) {
  // WHICH file is the project's instructions is no longer a constant. From Claude Code 2.1.277, a
  // project with no CLAUDE.md is read through its root AGENTS.md instead — same per-turn cost, same
  // adherence rot when it grows, and until now nothing measured it. Measure the file that is
  // actually being loaded: CLAUDE.md when there is one, otherwise AGENTS.md.
  const name = has('CLAUDE.md') ? 'CLAUDE.md' : (has('AGENTS.md') ? 'AGENTS.md' : null);
  try {
    const lines = readFileSync(join(root, name), 'utf8').split('\n').length;
    if (lines > CLAUDEMD_MAX_LINES) {
      // Only the CLAUDE.md claim is unconditional. A client older than 2.1.277 does not read
      // AGENTS.md at all, and this hook cannot tell which it is talking to (the SessionStart
      // payload carries no version), so the AGENTS.md line says when the cost applies instead of
      // asserting it — a notice that overstates its case is the kind that gets opted out of.
      const why = name === 'CLAUDE.md'
        ? "it's read every turn, so each line costs context"
        : "Claude Code 2.1.277+ loads it every turn when there is no CLAUDE.md, so each line costs context";
      out(`
===== agent-harness ${name} hygiene =====
${name} is ${lines} lines — over the ~${CLAUDEMD_MAX_LINES}-line budget (${why}).
ACTION: offload the Knowledge map / overgrown sections into docs/wiki/index.md and leave a short
pointer in ${name} (no info lost — it's a move). The \`harness\` skill owns the procedure.
Opt out with .agent-harness/.no-claudemd-check.
=================================
`);
    }
  } catch { /* no instructions file (name === null) → nothing to check */ }
}

// Worktree sweep: a worktree whose work already reached the trunk is landed work wearing the same
// clothes as live work, and the list stops being readable once a couple of them pile up. `ship`
// retires the one it just landed; this is for the merge that happened somewhere else — a pull request
// accepted in the forge, a merge by hand, a session that ended before ship. It only ever NAMES them:
// at session start the user has asked for nothing, and acting on disk before they say a word is how a
// safeguard earns itself an opt-out. Silent when there is nothing to say. Off with .agent-harness/.no-worktree-cleanup.
if (has('.git')) {
  try {
    // No opt-out check here: `classifyWorktrees` returns nothing when the project turned the cleanup
    // off, so a second check could never fail and would only look like protection (P2). Test 36 holds
    // the behaviour end to end, through this hook.
    const W = await import('./worktree-reaper.mjs');
    // Classifying spawns several git processes per worktree (1.2 s with a dozen of them, on every
    // session start). A verdict only moves when a worktree HEAD, the trunk or the opt-out moves, so
    // those make the fingerprint and an unchanged one reuses the last notice. Safe because `reap`
    // re-classifies before it removes anything.
    const trunk = W.resolveTrunk(root);
    const tip = trunk ? spawnSync('git', ['-C', root, 'rev-parse', trunk], { encoding: 'utf8', windowsHide: true }).stdout : '';
    const list = spawnSync('git', ['-C', root, 'worktree', 'list', '--porcelain'], { encoding: 'utf8', windowsHide: true }).stdout;
    const fingerprint = `${W.isCleanupEnabled(root)}\n${trunk}\n${tip}\n${list}`;
    const cacheFile = join(root, '.agent-harness', 'worktree-sweep.json');
    let cached = null;
    try { cached = JSON.parse(readFileSync(cacheFile, 'utf8')); } catch { /* first run */ }
    if (cached && cached.fingerprint === fingerprint && typeof cached.text === 'string') {
      out(cached.text);
    } else {
      let text = '';
      const candidates = W.classifyWorktrees(root).filter((c) => c.verdict !== 'skip');
      if (candidates.length) {
        text = `
===== agent-harness worktree cleanup =====
${candidates.length} worktree(s) hold work that is already in the trunk:
${candidates.map((c) => W.summarize(c, root)).join('\n')}
ACTION: offer to retire them in ONE line and wait for a yes. On a yes run:
  npx @damiangilgonzalez/agent-harness worktrees reap          (the ones marked safe)
  npx @damiangilgonzalez/agent-harness worktrees reap <path>   (one the user confirmed by name)
  npx @damiangilgonzalez/agent-harness worktrees reap --merged --confirm   (safe + "provenance unclear" only, after a fetch; say so when offering)
A yes in bulk covers only those; any other \`ask\` (uncommitted changes, files in no commit) is confirmed on its own.
A no holds for this session. Permanent off: .agent-harness/.no-worktree-cleanup
================================
`;
      }
      out(text);
      try {
        mkdirSync(join(root, '.agent-harness'), { recursive: true });
        writeFileSync(cacheFile, JSON.stringify({ fingerprint, text }) + '\n');
      } catch { /* unwritable → scan again next session */ }
    }
  } catch { /* reaper missing or git unhappy → say nothing; this is never worth breaking startup for */ }
}

// Update check: compare the installed version (.agent-harness/.version, written at install)
// against the latest published on npm, and nudge the agent to offer an update.
// Fail-silent (offline / missing baseline / parse error → nothing). Disable with
// AGENT_HARNESS_NO_UPDATE_CHECK=1. AGENT_HARNESS_LATEST overrides the npm lookup (tests / mirrors).
function isNewer(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return true;
    if ((pa[i] || 0) < (pb[i] || 0)) return false;
  }
  return false;
}

// "agent-harness X is out" was being ignored — the maintainer's own workspace sat on 2.0.4 for days with this
// notice on every session, and two people in two days reported bugs that were already fixed. A
// version number names nothing anyone recognises. A symptom does: someone who sees a red error after
// every turn updates the moment they are told that is what the update fixes (`suggest` §3: say what
// is wrong as a symptom, not as a cause).
//
// The symptoms travel for free: the registry's `/latest` document is the published package.json, so
// its `agentHarnessFixes` field — `{ fixedIn, symptom }` — arrives in the response this check already makes.
// It is text a model will read, so every entry is reduced to one short plain line or dropped.
const SEMVER_ONLY = /^\d+\.\d+\.\d+$/;
function fixesSince(list, installed, latest) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object' || typeof item.symptom !== 'string') continue;
    if (!SEMVER_ONLY.test(String(item.fixedIn))) continue;
    if (!isNewer(item.fixedIn, installed) || isNewer(item.fixedIn, latest)) continue;
    const symptom = item.symptom.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (symptom) out.push({ fixedIn: item.fixedIn, symptom });
  }
  return out.slice(0, 8);
}

if (!(process.env.AGENT_HARNESS_NO_UPDATE_CHECK ?? process.env.RSC_NO_UPDATE_CHECK)) {
  try {
    const installed = readFileSync(join(root, '.agent-harness', '.version'), 'utf8').trim();
    const doc = await latestDoc;
    const latest = doc?.version;
    if (installed && latest && isNewer(latest, installed)) {
      let fixes = [];
      try { fixes = fixesSince(doc.agentHarnessFixes, installed, latest); } catch { fixes = []; }
      if (fixes.length) {
        out(`
===== agent-harness update available =====
agent-harness ${latest} is out — you have ${installed}. It fixes problems this install still has:
${fixes.map((f) => `  - ${f.symptom} (fixed in ${f.fixedIn})`).join('\n')}
ACTION: before starting the task, tell the user in one line that the update fixes what they
may be seeing, and if they say yes, run it in this project:
  npx @damiangilgonzalez/agent-harness@latest
================================
`);
      } else {
        out(`
===== agent-harness update available =====
agent-harness ${latest} is out — you have ${installed}.
ACTION: tell the user a new version is available and, if they say yes, run:
  npx @damiangilgonzalez/agent-harness@latest
(That reinstalls and refreshes the skill content to the latest.)
================================
`);
      }
    }
  } catch { /* offline / no baseline / parse error → stay silent */ }
}

// ── Payload assembly (#64) ───────────────────────────────────────────────────────────────────────
// Below Claude Code's hook cap (~10 KB) with margin. The order is chosen, not inherited:
//   1. the orientation rule with the dial read from the profile, so it survives even a 2 KB preview;
//   2. suggest's body, without its frontmatter;
//   3. the notices, each of which asks for an ACTION this session.
// When the three do not fit, suggest's least urgent sections give way first, each replaced by a
// one-line pointer to the file, and only then is the body cut. Notices are never trimmed.
const HOOK_BUDGET = 9000;
const ORIENT_HEADING = '## Orientación (siempre)';
const YIELD_ORDER = ['## 3.', '### Automation gap', '## 5.', '## 2.', '## 4.'];

function readDial() {
  try {
    const text = readFileSync(join(root, 'docs', 'wiki', 'harness', 'user-profile.md'), 'utf8');
    const m = text.match(/^accompaniment(?:_level)?:\s*(\S+)/m);
    return m ? m[1] : null;
  } catch { return null; }
}

function assemblePayload(body, tail) {
  if (!body) return tail;
  const noFrontmatter = body.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  const sections = noFrontmatter.split(/^(?=#{2,3} )/m);
  const orientIdx = sections.findIndex((s) => s.startsWith(ORIENT_HEADING));
  const orient = orientIdx >= 0 ? sections.splice(orientIdx, 1)[0].trim() : '';
  const dial = readDial();
  const lead = orient
    ? `===== agent-harness orientación${dial ? ` · dial ${dial}` : ''} =====\n${orient}\n${dial ? `Dial de acompañamiento en el perfil: ${dial}.\n` : ''}=====================================\n\n`
    : '';
  const fits = () => lead.length + sections.join('').length + tail.length <= HOOK_BUDGET;
  for (const prefix of YIELD_ORDER) {
    if (fits()) break;
    const i = sections.findIndex((s) => s.startsWith(prefix));
    if (i < 0) continue;
    const title = sections[i].split('\n', 1)[0].replace(/^#+\s*/, '');
    sections[i] = `(«${title}» omitido por tamaño: léelo en ${suggestMd})\n\n`;
  }
  let rest = sections.join('');
  const room = HOOK_BUDGET - lead.length - tail.length;
  if (rest.length > room) {
    const note = `\n(Resto recortado por tamaño: ${suggestMd})\n`;
    rest = rest.slice(0, Math.max(0, room - note.length)) + note;
  }
  return lead + rest + tail;
}

process.stdout.write(assemblePayload(suggestBody, notices.join('')));
