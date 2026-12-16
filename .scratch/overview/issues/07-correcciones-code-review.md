# 07 — Correcciones del code-review

**Qué construir:** corregir los hallazgos de `code-review` sobre `feat/overview`.

**Bugs:**

1. **El scan rápido no guarda el estado.** Con `fast` no se escribe `.rsc/overview/state.json`. Hoy el Worker de SessionStart lo escribe: si `terminate()` lo corta a medias, el JSON queda truncado, y `render` reutiliza luego un estado empobrecido. `render` vuelve a hacer el scan completo si el estado guardado tiene `fast: true`.
2. **El hook del prompt no registra dos veces.** Si llega sin `prompt_id`, la clave de dedup sale del texto del prompt y de la sesión, como en `targets/userprompt-gate.mjs:25-29`. Las claves de los dos hooks llevan nombres claros, no `ov:` ni `ovp:`.
3. **`hash-object --stdin-paths` es robusto.** Si git sale con error o el número de shas no cuadra, se calcula el hash archivo por archivo. Las rutas con salto de línea se ignoran.
4. **El aviso de SessionStart sale una vez por sesión de verdad.** No vuelve a salir tras `compact`, `resume` ni `clear`: la clave de dedup no incluye `source`, o el aviso solo sale con `source=startup`. Hay test.
5. **Las cifras del dashboard y del aviso no se contradicen.** El aviso habla de zonas «en rojo» («overview: N zonas en rojo (a, b) — `/overview scan`»). El KPI «Zonas que piden revisión» sigue contando todo lo que no está en verde.
6. **El rojo se reserva para lo que pesa.** El diseño dice: «rojo = archivos nuevos o cambiados de peso: endpoints, tablas, auth».
   - **Rojo:** endpoint nuevo sin cubrir, tabla o migración sin cubrir, archivo de auth sin cubrir, o cobertura por debajo de 0,5.
   - **Ámbar:** cobertura por debajo de 0,9, o fuera de cadencia.
   - **Verde:** el resto.

   Detectores sencillos y ampliables, junto a `ENDPOINT_DETECTORS`:
   - **Tablas:** `CREATE TABLE` o `ALTER TABLE` en `.sql`, archivos bajo `migrations/`, `alembic/versions/` o `supabase/migrations/`, `prisma/schema.prisma` y `op.create_table`.
   - **Auth:** rutas con `auth`, `login`, `session`, `jwt`, `token`, `permission`, `rls` o `policy` en el nombre o el directorio.

   Salen en el estado de la zona (`uncoveredWeighty` o similar) y en el panel de detalle. El techo de salud pasa a aplicarse a cualquier elemento de peso sin cubrir, no solo a endpoints. Hay tests: un CSS cambiado deja `frontend` en ámbar, y una migración nueva pone `database` en rojo.
7. **El subagente de docs y comprobaciones** (historias 38 y 39 de la spec).
   - **`SKILL.md`, modo `scan`:** después del scan del motor, el agente lanza un subagente de solo lectura. Ese subagente verifica que los docs cuadran con el código y evalúa los `checks` de cada zona. Escribe el resultado en `overview.json`:
     - `verifications[]`: `{zone, date, agent, ok, notes[]}`;
     - `checks[].status`: `pass`, `fail` o `unknown`, con su fecha.
   - **Dashboard:** el cuadrado y el panel de `docs` muestran cuándo pasó el agente de docs y si los docs cuadran. El panel de cada zona muestra su última verificación.
   - **Motor:** lee `verifications` y lo incluye en el estado. No lanza agentes: eso lo hace el agente que sigue `SKILL.md`.
8. **El título no se parte en móvil.** A 375 px, «Documentación» se cortaba en «Documentació / n». Se arregla con `hyphens:auto` y `lang="es"`, o con `overflow-wrap` sin cortar a mitad de palabra si cabe, o con un tamaño menor.

**Limpieza (juicio, barata):**
- Una sola tabla por color en vez de cinco mapas paralelos: `TONE`, `TONE_LABEL`, `URGENCY`, `BAR_FILL` y `TONE_COLOR`.
- `session-start.mjs` no vuelve a escribir a mano la ruta `docs/overview/overview.json`: usa la constante del motor (exportada) o una propia en un solo sitio.
- Documentar `RSC_OVERVIEW_BUDGET_MS` en `docs/referencia-tecnica.md`.
- Nombres más claros para `t`, `k`, `sk`, `mine` y `wk` en el render.

**Fuera de alcance (decidido):** la cobertura se mide por zona y no por skill; los KPIs y enlaces extra se quedan.

**Bloqueado por:** 01–06 (fusionados)

- [ ] Tests nuevos para cada bug del 1 al 7.
- [ ] manifest, validate, eval-lint, `npm test` sin fallos nuevos frente a la base (53 en Windows).
- [ ] Captura móvil a 375 px con el título entero.
