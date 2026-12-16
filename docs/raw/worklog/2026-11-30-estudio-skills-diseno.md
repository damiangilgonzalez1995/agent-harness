---
type: worklog
title: Estudio comparativo de skills de diseño web (ronda 1 landings, ronda 2 app)
description: Mismo brief construido con distintas skills de diseño para decidir cómo simplificar el flujo de interfaz del harness.
timestamp: 2026-11-30T17:30:00Z
topic: diseno-interfaz
status: unprocessed
sources: [d:/Usuario/Downloads/getlayers-skills.md, d:/Usuario/Downloads/webs-gusto-ia.pdf]
---

## What we did

- Ronda 1: la landing de «Symplia» construida 5 veces (sin skill, guía de Ender López, GetLayers ai-design-vault, glass-ui y tastemaker+inspo+qa-verify), con visor `?variant=A..E`.
- Diagnóstico de las ~25 skills de interfaz del harness.
- Ronda 2 lanzada: panel de tickets de Ukoli (tabla, filtros, estados, formulario) con 4 variantes: sin skill, flujo actual, flujo propuesto y flujo propuesto + glass-ui.

## Why

El usuario se queja de que las webs hechas con IA salen siempre feas e iguales, y de que hay demasiadas skills de UX/UI sin saber cuál usar.

## Files touched

- `experimentos/estudio-skills-diseno/` — prototipo desechable (brief, variantes, capturas, notas, ESTADO.md, ronda2/).

## Outcome

- Lo que más mejora el resultado son las referencias reales y una dirección fijada ANTES de construir (inspo, tastemaker). GetLayers aporta rigor de QA, pero no gusto.
- Cliché detectado: cuando Claude intenta «no parecer IA», cae en crema + verde botella + serif con cursiva.
- El usuario aceptó simplificar a 4 estaciones (ver decisions.md 2026-11-30).
- En esta rama, ninguna skill de interfaz nombra los MCP `inspo` ni `mobbin`.

## Next

Cerrar la ronda 2 → `grill-with-docs` (qué skill de dirección se queda) → `to-spec` → `to-tickets` → reescribir `flujo-interfaz` y `docs/skills/3-interfaz.md`.
