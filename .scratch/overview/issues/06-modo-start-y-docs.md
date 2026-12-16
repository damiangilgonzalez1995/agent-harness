# 06 — Modo `start`, banco de preguntas y documentación

**Qué construir:** `overview start` recorre el flujo heredado de `bajar-a-tierra`:

1. leer las fuentes;
2. comprobar antes de preguntar;
3. cruzar el banco;
4. preguntar por rondas de 7 como mucho, al estilo `grilling`, con recomendación;
5. puerta de construcción.

Conserva los siete estados y deja `MAPA.md` como paso opcional. El resultado se escribe en `docs/overview/overview.json`, sembrando las zonas por defecto con sus globs, `reviewSkills` y cadencia, y ocultando las que no aplican al stack: `api-endpoints`, `frontend`, `database`, `security`, `docs`, `tests`, `dependencies`, `ai`, `network`, `secrets`, `backups`, `code-review`, `observability`, `accessibility`, `performance`, `ci-deploy` y `hardening`. Si existe un registro antiguo de `bajar-a-tierra`, lo lee como una fuente más.

**Contenido:** `questions.md` (banco genérico por zona) y `checks.md` (comprobaciones senior por zona, cada una con la skill que la revisa). Se construyen a partir de:
- `C:/Users/Usuario/.claude/skills/bajar-a-tierra/` (PREGUNTAS, COMPROBACIONES, REGISTRO, MAPA y SKILL);
- `D:/Usuario/Documents/GitHub/Vera-Symplia/docs/wiki/proyecto/preguntas-antes-de-empezar.md`, sin lo propio de Vera;
- los 10 puntos de seguridad de `secure-coding`;
- el vocabulario de frontend: componentes, estado, hooks, renderizado, hidratación, rutas, API, secretos en el bundle y refresh a mitad de flujo.

El cuerpo va en español y los identificadores en inglés. **NO borres la carpeta de `bajar-a-tierra`:** lo hace el orquestador después.

**Además:**
- añade `.superpowers/` y `.scratch/` al `.gitignore`;
- documenta `overview` en `docs/catalogo.md`, `docs/referencia-tecnica.md` y el README, como el resto de skills de suelo.

Lee la spec y el diseño (rutas en el ticket 01). Para el SKILL.md, usa la skill `writing-for-agents` si está disponible.

**Bloqueado por:** 01

**Estado:** ready-for-agent

- [ ] SKILL.md describe los tres modos, y su description dispara con «empezar proyecto», «project overview», «qué falta por revisar» y «estado del proyecto».
- [ ] Todo el contenido útil de `bajar-a-tierra` está en la skill, así que no se pierde nada al borrarla.
- [ ] Los evals tienen casos positivos de `start` y negativos frente a `hardening`, `security-scan` y `dashboard`; eval-lint en verde.
- [ ] Docs actualizadas y toda la suite en verde.
