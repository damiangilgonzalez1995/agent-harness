# 03 — Aviso de overview al iniciar sesión

**Qué construir:** al abrir sesión en un proyecto con `docs/overview/overview.json`, si alguna zona está en rojo, aparece una línea: «overview: N zonas piden revisión (a, b, c) — `/overview scan`».

Usa el modo rápido de `scan` del ticket 01 con un tope de unos 800 ms; si se pasa o falla, se calla. Sale una vez por sesión, siguiendo el patrón de `auditDue()` en `session-start.mjs`.

Lee la spec y el diseño (rutas en el ticket 01) y las notas de cableado.

**Bloqueado por:** 01

**Estado:** ready-for-agent

- [ ] En un proyecto con una zona en rojo, la línea aparece en la salida de SessionStart con las zonas.
- [ ] No sale ninguna línea si no hay `overview.json`, si todo está en verde o si el scan se pasa del tope.
- [ ] La línea no se duplica cuando hay varios scopes cableados (claimOnce).
- [ ] Toda la suite en verde.
