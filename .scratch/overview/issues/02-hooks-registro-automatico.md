# 02 — Registro automático por hooks

**Qué construir:** al lanzar una skill de revisión, la revisión queda registrada sola. Son dos hooks que cablea `targets/claude.js` con el mismo patrón que los guards (script en `.rsc/`, dedup, sin tocar hooks ajenos y con las rutas de Windows resueltas):

- **`PostToolUse` con matcher `Skill`:** lee `tool_input.skill`.
- **`UserPromptSubmit`:** detecta los prompts que empiezan por `/<skill>`.

Si la skill aparece en `reviewSkills` de alguna zona del `overview.json` del proyecto, el hook llama al `record` del ticket 01. El scope es `pr` fuera de la rama principal o si el prompt menciona una PR, y `global` en la rama principal o si se pide explícitamente.

El hook siempre sale con 0, en silencio, y nunca bloquea ni frena. Sin `overview.json`, no hace nada. `doctor` conoce los hooks nuevos.

Lee la spec y el diseño (rutas en el ticket 01) y las notas de cableado.

**Bloqueado por:** 01

**Estado:** ready-for-agent

- [ ] Ejecutar el script de hook con el JSON de stdin de una skill de revisión crea un archivo en `docs/overview/reviews/`; con una skill que no revisa ninguna zona, no crea nada.
- [ ] Escribir `/security-scan algo` en el prompt registra igual que la herramienta Skill.
- [ ] Ante un error (sin git, JSON roto), sale con 0 y sin salida.
- [ ] Los hooks se añaden una sola vez aunque se reinstale, y conviven con hooks ajenos (tests al estilo de `hook-idempotency`).
- [ ] `doctor` cuenta y valida los scripts nuevos (tests `doctor-hook-*` actualizados).
- [ ] Toda la suite en verde.
