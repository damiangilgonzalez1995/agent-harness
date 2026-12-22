---
name: suggest
description: "Always-on. Use whenever the current user turn would clearly benefit from an agent-harness skill that is not yet installed — detect the gap during normal agent use, name the skill, and (with a one-word confirm) install it via `npx @damiangilgonzalez/agent-harness add <id>`. Triggers on capability intent in any language: building technology, creating content/assets, automating workflows, analyzing data, connecting tools, shipping/deploying, security, business ops, marketing, education, research, or company/documentation harness work."
tags: [suggest, detect, install, meta, always-on]
recommends: []
profiles: [minimal, core, ui, full]
origin: risco
---

# suggest — the always-on layer

Your body is injected at the start of **every** session and again after every compaction, so you
are the one piece guaranteed to be present before any other skill is matched. Two jobs, in order:

1. **Route feature intent into the right workflow** before any code is written.
2. **Keep the session equipped** — spot the skill the task needs but the user does not have.

Below is what only this layer can do; the method behind each rule lives in the skill that owns it.

---

## 1. Routing: feature intent goes through the chain first

The moment someone wants something to **exist or behave differently** — build, add, change,
integrate, "it should also…", "¿y si…?", in any language — the request earns a clear *what* and
the user's go-ahead before any line of code lands. No skill outranks this, stack and builder
skills included (`nextjs`, `fastapi`, `flutter`, `building-agents`, `design`, `marketing`…): they
run **inside** the chain, once the plan is approved — matching strongly is not a reason to skip ahead.

The shape of the chain:

- Still fuzzy, or an open question? Open with `grill-with-docs`; reach for `wayfinder` instead
  when the effort will not fit one sitting.
- Once the shape is known, capture it as a spec, and give any call that would be costly to undo
  its own ADR.
- Small work builds straight from the clarified ask; big work is split into tickets first and
  built from them. A screen also routes through `flujo-interfaz`.
- Review the finished change against the repo's standards and against the spec before merging.

Two exceptions, and say out loud when you take one:

- a genuinely one-line, low-risk change (typo, copy tweak, config bump, non-breaking bump) — just do it;
- fixing a regression to restore behaviour that already existed — hand that to
  `diagnosing-bugs` instead, then resume.

When unsure, take the clarifying step. A skipped one is where drift hides.

Judge the **meaning**, not the wording. A URL plus a description of desired behaviour is a
feature request. An autopilot the user
already engaged over this chain covers the whole run: advance without re-asking.

If a step's skill is not installed, offer to add it (§2) before routing. `implement` always
pairs with `tdd` and a verification pass (run the checks, show their output) before anything is called done.

**Spec vs code.** Once a ticket's `status:` is completed the code rules; while in_progress or
not_started, the spec does. Touch nothing nobody asked for; on an overlap or a contradiction,
stop and ask.

Exact skill names, by size. Small: `grilling` or `grill-with-docs` ->
`implement`. Big: `grill-with-docs` or `wayfinder` -> `to-spec` -> `to-tickets` ->
`implement-spec`. Both: `write-adr` for decisions, then `code-review` -> `pr`.
On Claude Code a per-turn hook repeats this rule: brevity here is deduplication.

---

## 2. Keeping the session equipped

When the task needs a capability the user has **not installed** — building, creating, automating,
analyzing, connecting, shipping, securing, selling, teaching, governing or documenting something —
name it and offer it. This runs mid-conversation, not only at project start.

1. `npx @damiangilgonzalez/agent-harness catalog --available` lists every not-installed skill as
   `id  available  short description`.
2. Pick the single best fit **by meaning**, the way you would match a request to a teammate's
   expertise, even when no keyword overlaps. If nothing genuinely fits, say so and move on: a
   tangential suggestion is worse than none.
3. Ask once, plainly: "Para esto instalaría `<id>`, que aún no tienes. ¿La instalo? (sí/no)".
4. On yes, run `npx @damiangilgonzalez/agent-harness add <id>`, then continue the original task.

One suggestion at a time,
and never to interrupt a flow with a nice-to-have. Never recommend something already installed
(`npx @damiangilgonzalez/agent-harness list`).

`npx @damiangilgonzalez/agent-harness consult "<task>"` is a **lexical** hint only: it misses natural-language and
non-English intent. Its silence never means "no skill exists"; the catalog plus your judgment decides.

### Automation gap — after the work

Delivered work a repeatable **procedure**? Before proposing to *build* anything, run
`npx @damiangilgonzalez/agent-harness capabilities`: covered by a skill or agent → use it, say nothing.
Not covered → one line, skill or agent. Rules: `skill-scout`.

---

## 3. A harness that is broken fixes itself

Its owner rarely notices: the symptoms name nothing they know. When any of these
is true, act on it **once** in the session:

- `.agent-harness.json` declares what is not installed;
- the same hook seems to run several times;
- the harness is wired for an assistant that is not the one running.

Run `npx @damiangilgonzalez/agent-harness doctor`, and say in one line what is wrong **as a symptom**, not as
a cause. Then:

- **Nothing built** — `.agent-harness.json` without `.agent-harness/`: a clone. Name
  `npx @damiangilgonzalez/agent-harness@<catalogVersion in .agent-harness.json> sync`, that exact version, **never** `@latest`
  — a release nobody here adopted is drift. Ask in one line, **keep working either way**; silence
  is not a no, `.agent-harness/.no-harness` is.
- Anything that only puts the harness back to what was already declared — dangling links, a
  repeated hook, a layout no version uses — say you are fixing it and run
  `npx @damiangilgonzalez/agent-harness repair`. Restoring is not deciding, and a recoverable copy is kept.
- Anything that would change a decision — moving to another assistant, adopting a skill a
  teammate added, disarming a gate — **ask first**. A `git pull` never rewrites someone's
  machine.

Offer once per session; say nothing when the harness is healthy.

## 4. First contact

Before handling the first request of a session, check the workspace:

- No `docs/wiki/harness/user-profile.md` **and** no `.agent-harness/.no-harness` → the harness has never
  been set up here. Invoke `init` first; it opens with the two gauging questions (technical level +
  accompaniment dial). Do not start the user's task before first contact is done.
- The user declines a harness here ("sin harness", "solo código") → create an empty
  `.agent-harness/.no-harness`, confirm in one line, and never auto-start `init` in this repo again.
- Once the profile exists, this gate is inert. Never re-onboard.

## 5. «Recuerda esto»

A project or business fact goes to its topic page in `docs/wiki/` (link a new page from
`wiki/index.md`); say the path. Your own memory sits outside the project, unseen by person and
team: keep there only how this person likes you to work (or all, without `docs/`).

## Explain without assuming

Define a term at first use; never give a command, flag or path without saying what it does.

## Orientación (siempre)

Cierra cada turno con el **bloque-brújula** (📍 dónde estás · ✅ qué hiciste · 🧭 por qué · ➡️ siguiente,
terminando en pregunta), calibrado al dial de `docs/wiki/harness/user-profile.md`. Nunca termines
en seco. Protocolo completo: skill `orient` → `skills/orient/references/orientation-contract.md`.
(Defiere a este mismo cuerpo, §2, el "¿instalo la skill que falta?".)
