## Qué faltaba

Un TODO que ya se hizo, un ticket que ya se fusionó o una página de la wiki que el código contradice siguen pareciendo instrucciones. El agente los lee y se pone a hacer trabajo que nadie pidió. No había forma de barrer ese contexto, ni una regla que dijera quién manda cuando la spec y el código discrepan.

## Qué cambia

| Pieza | Qué hace |
|---|---|
| Skill `sweep` (`/sweep`) | Escanea TODO/FIXME, `.scratch/*/issues`, wiki, lecciones y CLAUDE.md. Prueba cada afirmación contra git, la pasa a `finding-verifier` a ciegas y entrega tres cajas: **Obsoleto** · **Conflicto** · **Sin pruebas** (no se toca). Archiva en `docs/archive/` solo con permiso. |
| Hook `archive-guard` | PreToolUse: deniega Read/Grep/Glob/Edit/Write/NotebookEdit y shell sobre `docs/archive/`. Deja mover cosas hacia dentro (`mkdir`, `git mv`). Opt-out de proyecto `.rsc/.no-archive-guard`. |
| Regla spec contra código | En el cuerpo siempre activo y en el cuerpo corto de AGENTS.md: en lo completed manda el código, en lo in_progress/not_started la spec, lo que no se pidió no se toca y un conflicto se pregunta. |
| `status:` en tickets | `to-tickets` lo crea en `not_started`; `implement-spec` lo pasa a `in_progress` y luego a `completed`. |
| Docs | README §6 y §7, `docs/skills/9-otras.md`, catálogo (312 skills). |

## Evidencia

- `tests/archive-guard.test.js`: 11 casos (deniega Read/Grep/Glob/Write/shell, permite archivar, deniega sacar del archivo, falla abierto, opt-out).
- Cableado: una sola entrada e idempotente (`tests/apply.test.js`), ruta gestionada, contado por `doctor`.
- `tests/always-on-body.test.js`: el cuerpo sigue por debajo de 8000 B (7988) y lleva la regla.

## Peligro de fusión

**Puerta de dos sentidos.** Revertir la PR quita la skill y el hook. Radio de impacto: los proyectos de código que actualicen reciben el hook nuevo (los de operaciones, no). Solo bloquea rutas dentro de `docs/archive/`, y se apaga con `.rsc/.no-archive-guard`.

Va apilada sobre #38: fusionar primero esa.
