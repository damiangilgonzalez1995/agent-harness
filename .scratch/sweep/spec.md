# Spec · sweep (limpieza de contexto obsoleto)

## Problema
Los agentes leen TODO/FIXME, tickets de `.scratch/*/issues`, páginas de `docs/wiki`, lecciones y CLAUDE.md
que ya no son verdad. Un estudio de Google sobre agentes de código atribuye buena parte de las «side quests»
(trabajo que nadie pidió) a contexto obsoleto. Además, entre la spec (SDD) y el código no hay regla de quién manda.

## Qué se construye
1. Skill `sweep` (`/sweep`, manual o periódica): escanea, busca evidencia con git, verifica a ciegas
   con `finding-verifier` (solo recibe la afirmación) y entrega un informe en tres cajas:
   **Obsoleto** (git prueba que ya no es verdad) · **Conflicto** (dos fuentes se contradicen) ·
   **Sin pruebas** (no se toca). Archiva en `docs/archive/` solo con permiso explícito.
2. Hook PreToolUse `archive-guard`: deniega leer, buscar o editar dentro de `docs/archive/`
   (Read/Grep/Glob/Edit/Write/MultiEdit/NotebookEdit y Bash/PowerShell que lo nombren). Mover algo
   HACIA el archivo (`git mv … docs/archive/…`, `mv`, `mkdir`) sí está permitido. Opt-out de proyecto `.rsc/.no-archive-guard`.
3. Cuatro reglas cortas en el bloque CLAUDE.md: el código manda en lo `completed`; la spec en lo
   `in_progress`/`not_started`; no tocar lo que no se pidió; ante solapamiento o conflicto, parar y preguntar.
4. `status:` (not_started | in_progress | completed) en los tickets de `to-tickets`; `implement-spec` lo actualiza.
5. Documentación: README y `docs/catalogo.md` (contadores a 312).

## Fuera de alcance
Borrar nada (archivar es mover). Ejecutar sweep automáticamente sin que se pida.

## Criterios de aceptación
- archive-guard deniega Read de `docs/archive/x.md`, permite Read de `docs/wiki/x.md`, permite `git mv a docs/archive/a`,
  deniega `cat docs/archive/a`, falla abierto ante JSON roto, se apaga con `.rsc/.no-archive-guard`.
- Cableado una sola vez e idempotente; ruta gestionada; contado por doctor; opt-out clasificado como de proyecto.
- El bloque CLAUDE.md lleva las cuatro reglas.
- `sweep` pasa skill-lint, eval-lint (≥5 disparos) y el manifest; CI en verde.
