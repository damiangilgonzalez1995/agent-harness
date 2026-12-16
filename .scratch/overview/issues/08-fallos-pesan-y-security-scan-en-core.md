# 08 — Un fallo encontrado no puede salir en verde, y `security-scan` entra en `core`

## A. Los fallos encontrados pesan en el color

**Problema (visto en un proyecto real, Vera):** el scan dejó en verde las zonas `security` y `secrets` aunque la auditoría encontró fallos serios:
- `security`: no hay límite de peticiones en el backend ni por IP, y solo `vera.manager_settings` tiene RLS.
- `secrets`: hay contraseñas de Supabase en código y docs versionados (`vera/backend/indexing/settings.py:13` y los `medicion-fase-*.md`).

El color mide **cobertura** (archivos revisados con su sha actual), no **resultado**. Los fallos solo estaban en `overview.json` (`checks[].status = fail`) y el dashboard no los enseñaba como problema. Verde tiene que significar «revisado **y** sin fallos abiertos».

**Qué construir:**
- **Dos ejes por zona:**
  - **cobertura:** lo que ya existe;
  - **hallazgos:** las `checks[]` con `status: fail` más la última `verifications[]` de la zona con `ok: false`.
- **Color:**
  - Cualquier `check` en `fail` → **rojo**, aunque la cobertura sea total.
  - Una verificación con `ok: false` (los docs no cuadran) → como mínimo **ámbar**.
  - El rojo por cobertura sigue igual.
- **Estado:**
  - cada zona lleva `findings: [{source: "check"|"verification", id, note, date}]` y su recuento;
  - nuevo KPI `openFindings`;
  - techo de salud de 40 si la zona tiene algún `fail`, igual que con lo de peso sin cubrir.
- **Dashboard:**
  - el cuadrado dice «N fallos» en rojo y tiene prioridad sobre «ayer» o «al día»;
  - el panel de detalle abre con la sección **Fallos abiertos** (comprobación, nota y fecha), antes que los archivos sin cubrir;
  - KPI «Fallos abiertos» en la fila de arriba;
  - la leyenda explica que el rojo también es «fallo encontrado».
- **Aviso de sesión:** cuenta también las zonas en rojo por fallos, por ejemplo «overview: 2 zonas en rojo (security, secrets) — `/overview scan`».
- **Cómo se cierra un fallo:** cuando una evaluación posterior deja esa `check` en `pass` o `na`. Revisar los archivos de nuevo **no** lo cierra.
- **`SKILL.md`:** al contar el resultado del scan, los fallos abiertos van primero y van por separado de la cobertura.
- **Por estudiar:** que las skills de revisión puedan dejar `findings` en su registro (`docs/overview/reviews/*.json`), además de los `checks`. Decidir si entra o queda fuera de alcance.

**Tests:**
- Una zona con cobertura del 100 % y un `check` en `fail` sale en rojo, con `findings` de longitud 1.
- Al pasar ese `check` a `pass`, la zona vuelve a verde.
- Una verificación con `ok: false` y cobertura total sale en ámbar.
- El HTML muestra «Fallos abiertos» y el texto de la nota escapado.

## B. `security-scan` en el perfil `core`

**Problema:** `security-scan` tiene `profiles: []` en `manifest.json`, así que solo se instala con `full`. Pero `overview` lo recomienda para la zona de seguridad y la cadena de revisión lo nombra. En un proyecto con `core`, el usuario intentó lanzarlo y no existía.

**Qué hacer:**
- `profiles: [core, ui, full]` en el frontmatter de `skills/security-scan/SKILL.md`, y después `npm run manifest`.
- Actualizar las cifras y listas de perfiles en el README, `docs/catalogo.md` y `docs/referencia-tecnica.md` si nombran lo que trae `core`.
- **Revisar el mismo hueco en el resto:** sacar todas las skills que aparecen en los `reviewSkills` por defecto de `skills/overview/zones.md` y comprobar cuáles no están en `core`. Para cada una, o se añade a `core` o se cambia la recomendación.
- **Opcional:** cuando la `recommendedSkill` no está instalada, que el scan lo diga y dé el comando `npx @damiangilgonzalez/harness@latest add <id>`.

**Verificación:** manifest, validate, eval-lint y `npm test` sin fallos nuevos frente a la base (53 en Windows). Los tests de `catalog-counts` y de perfiles deben pasar.

## Decisiones al implementar

- **Por estudiar → fuera de alcance.** Los registros de revisión siguen sin `findings`: los fallos viven en `checks[]` y `verifications[]` de `overview.json`, que escribe el paso «Después del motor» de `scan`. Una skill de revisión que encuentra algo lo lleva ahí a través de ese paso.
- **Resto de `reviewSkills` fuera de `core`:** solo entra `security-scan`. Para las demás, `SKILL.md` pide dar el comando `add` cuando la recomendada no está instalada. Pendiente de decidir con el usuario si `secure-coding` también entra en `core`.
- **Añadido:** con un check en `fail`, `recommendedSkill` es la `skill` de ese check. Un fallo de docs se cierra con una verificación posterior con `ok: true`. Techo de salud de 80 si los docs no cuadran.
