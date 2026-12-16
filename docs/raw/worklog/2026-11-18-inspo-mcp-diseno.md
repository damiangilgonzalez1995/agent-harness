---
type: worklog
title: Inspo MCP integrado en el flujo de diseño, más la regla de primero estático
description: Aviso al iniciar sesión, galería de redesign, design-loop y flujo-interfaz usan Inspo para tener ideas de diseño.
timestamp: 2026-11-18T17:00:00Z
topic: harness
status: processed
sources: []
---

## What we did

- `session-start`: en proyectos de front, si Inspo está conectado, dice cómo usarlo; si no, lo ofrece una vez con el comando. `.rsc/.no-inspo` lo apaga.
- La detección mira `~/.claude.json` (el ámbito de usuario y la entrada de este proyecto) y el `.mcp.json` del proyecto. Una lectura fallida cuenta como no conectado.
- `.no-inspo` se clasifica como opt-out de máquina, igual que `.no-context7`.
- `redesign`: la galería ancla sus 3 direcciones a webs reales de Inspo. El prototipo va primero estático y se programa en dos tiempos.
- `design-loop`: las barras candidatas salen de Inspo, y se añade la regla «Static first, motion second».
- `flujo-interfaz`: entra el bloqueo creativo → Inspo, la regla de primero estático y la fila de autodescripción.
- `inspiration-sources.md`: nueva sección Inspo con su tabla de herramientas, y awwwards-mcp como alternativa local.
- README §4: nueva sección «Sin ideas de diseño: Inspo».

## Why

Al usuario a veces le faltan ideas de diseño. Inspo es gratis y no pide clave. Viene del método de Leon Lynn / `cook`: no se instala `cook`, se trae solo lo que no duplica a `design-loop`.

## Files touched

- `targets/session-start.mjs`: `inspoConnected()` y `designIdeasHint()`
- `targets/opt-outs.js`: se añade `inspo` a `MACHINE_OPT_OUTS`
- `tests/stack-hints.test.js`: 8 tests nuevos
- `skills/redesign/SKILL.md`, `skills/design-loop/SKILL.md`, `skills/flujo-interfaz/SKILL.md`, `skills/design/references/inspiration-sources.md`, `README.md`

## Outcome

Commit 130a0ac en la rama `feat/inspo-mcp-diseno`. Los 17 tests de `stack-hints` pasan. La suite completa da 1188 en verde y 59 fallos, los mismos 59 que en la base sin cambios (symlinks EPERM en Windows y módulos que faltan): ninguno es nuevo. Sin push y sin PR.

## Open questions / next

- Pendiente 8c: juez Codex opcional en design-loop.
- Pendiente 9: skill `sweep`.
- El usuario conecta Inspo cuando quiera con `claude mcp add`.

## Commands

- `node --test tests/stack-hints.test.js`: 17/17
- `npm test`: 1188 pass, 59 fail, todos ya existentes
