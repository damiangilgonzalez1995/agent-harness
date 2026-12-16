# 04 — Scan enriquecido: endpoints, PR cubierta e historia

**Qué construir:** el modo completo de `scan` hace, además, cuatro cosas:

- **Endpoints nuevos sin cubrir:** los detecta con patrones sencillos y ampliables, los atribuye a su zona y los lista en el estado. Patrones:
  - FastAPI: decoradores `@router.get/post/...` y `@app.*`;
  - Express: `app|router.(get|post|...)`;
  - Next: `app/**/route.ts` con exports `GET/POST/...`.
- **Última PR cubierta:** la saca de los números de PR de los merge commits y del campo `pr` de las revisiones; `gh` es opcional, si está disponible.
- **Foto semanal:** añade o actualiza `{week, health, commits}` en `.rsc/overview/history.json`.
- **Salud global (0–100).**

Los endpoints nuevos sin cubrir ponen su zona en rojo.

Lee la spec y el diseño (rutas en el ticket 01).

**Bloqueado por:** 01

**Estado:** ready-for-agent

- [ ] En un fixture con una ruta FastAPI y otra Express añadidas tras la revisión, las dos aparecen como sin cubrir y la zona sale en rojo.
- [ ] Un endpoint ya revisado con el mismo contenido no aparece.
- [ ] La historia guarda una entrada por semana ISO y no la duplica al volver a ejecutar.
- [ ] El modo rápido sigue sin detectar endpoints.
- [ ] Toda la suite en verde.
