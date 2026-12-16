---
type: worklog
title: Sincronización con upstream completa (10 PRs, ninguna skill nueva)
description: Ideas de ericrisco/rsc-harness fundidas en las skills del fork hasta 6984b2e; PRs #50 a #59 fusionadas, harness reinstalado y worktrees limpios.
timestamp: 2026-12-05T20:00:00Z
topic: harness
status: unprocessed
sources: [PR #50, PR #51, PR #52, PR #53, PR #54, PR #55, PR #56, PR #57, PR #58, PR #59]
---

## What we did

- Tanda 1 (#50): orient, suggest, harness, init, implement.
- Tanda 2 (#51): to-spec (criterios CA-n sí/no, «Cómo se demuestra»), to-tickets (campo «Cubre»), implement-spec (estados DONE/BLOCKED…).
- Tanda 3 (#52): code-review (regla del 80 %, veredicto único), pr, git-workflow; enlaces rotos a ship/worktrees/review.
- Tanda 4 (#55): seguridad — hardening, secure-coding, security-scan, agent-safety.
- Tanda 5 (#56): diseño — design, ui-engineering, design-loop, design-dna, flujo-interfaz, redesign.
- Tanda 6 (#54): sweep, harness, show-me, eli5, unslop, sitios-calidad-premio.
- Tanda 7 (#53): marketing (oferta, embudo, VSL como referencias).
- Tanda 8 (#57): catálogo de 88 skills (70 mecánicas, 18 a mano).
- Motor (#58): guarda de PowerShell, coste de hooks de memoria, bootstrap de hooks, shell-unwrap.
- #59: ai-tells.md recortado a 85 líneas (test de ≤ 90).
- Harness reinstalado en el proyecto con `rsc sync` desde main; worktrees de la sincronización borrados.

## Why

- El fork llevaba desde v2.0.15 (20cab12) sin sincronizar y tiene metodología propia; un merge a ciegas la pisaría.
- Regla del usuario: nunca crear skills nuevas; lo bueno de upstream se funde en la equivalente del fork. Resultado: 0 skills nuevas, 0 borradas, 112 SKILL.md cambiados, 5 ficheros de referencia nuevos.

## Files touched

- `skills/**` (112 SKILL.md), `targets/ship-guard.mjs`, `targets/shell-unwrap.mjs`, `targets/agents.js`, `targets/claude-lifecycle.js`, `manifest.json`, tests nuevos.

## Outcome

- Todo fusionado en main (b73be93). Verificado en local: validate, manifest:check, drift:check, eval-lint y `npm test` sin fallos nuevos (los 52 de entorno Windows ya existían).
- GitHub Actions no arranca en este repo desde el 2026-11-27; se fusionó con la excepción de admin del ruleset «Proteger main».

## Next

- Próxima sincronización: `git log 6984b2e..upstream/main`.
- Preguntas abiertas: ¿commits sin línea de atribución a Claude? ¿se usan Codex, OpenCode o Pi?
- Alinear `worktrees new` (`.claude/worktrees`) con `.worktrees/`.
- Diagnosticar por qué Actions no arranca.
