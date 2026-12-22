# Roadmap: qué skill toca en cada momento

Lo que un proyecto va pidiendo a medida que crece, y la skill o el agente que toca cuando llega. `start` lo siembra en el `roadmap[]` de `docs/overview/overview.json` (paso 7 de [`start.md`](start.md)); `scan` marca como `due` lo que ya ve en el código; `show` lo enseña en «Siguiente en el roadmap».

El roadmap ordena por señal, no por calendario: sin fechas ni estimaciones. Un hito toca cuando pasa algo en el proyecto, no cuando llega un día.

## Cómo se lee

- **Señal** (`signal`): lo que tiene que pasar para que el hito toque.
- **Quién la ve** (`kind`):
  - `auto`: la ve el motor al hacer `scan`. Solo hay cuatro señales con detector: `pages`, `tables`, `auth` y `endpoints` (abajo).
  - `manual`: no sale por patrones de ficheros. La marca el usuario, o tú por lo que te cuente: cambias el `state` del hito a `due` en `overview.json`.
- **Skill o agente** (`skill`): lo que se lanza cuando toca. Si no está instalada, `scan` y `show` dan el comando `npx @damiangilgonzalez/agent-harness@latest add <id>`.
- **Estados** (`state`): `pending` (aún no toca), `due` (toca ahora) y `done` (hecho, o no aplica; en ese caso `source` lo dice).

## Tabla

| id | Hito | Señal | kind | Skill o agente | Por qué |
|---|---|---|---|---|---|
| `redesign` | Cinco o más pantallas distintas | `pages` (umbral 5) | auto | `redesign` | Con pocas pantallas el diseño cabe en la cabeza; con cinco o más empiezan las incoherencias entre ellas, y rehacerlo cuesta más cuanto más tarde |
| `db-schema` | Primera tabla o migración | `tables` | auto | `db-migrations` | El esquema versionado desde la primera tabla evita migraciones a mano; con Supabase, la skill es `supabase` |
| `db-hardening` | Tablas con datos de verdad | `tables` | auto | `hardening` | Quién ve qué (RLS), copias y datos personales se arreglan barato al principio y caro con usuarios dentro |
| `api-security` | Primer endpoint | `endpoints` | auto | `security-scan` | Cada endpoint nuevo es superficie nueva: validación, permisos y errores se miran antes de que haya más |
| `auth-secure` | Login o autenticación | `auth` | auto | `secure-coding` | Sesiones, contraseñas y límites de intentos son lo primero que se ataca y lo más caro de cambiar después |
| `ai-eval` | Prompts o agentes | `ai` | manual | `agent-eval` | Sin casos de prueba nadie sabe si un cambio de prompt mejora o rompe; la señal no sale de un patrón de ficheros fiable |
| `listings-break` | Pantalla con listados | `listings` | manual | `break-ui` | Un listado con nombres larguísimos, cero filas o miles de filas se rompe donde nadie lo probó |
| `launch-review` | Antes de lanzar: la interfaz | `launch` | manual | `frontend-reviewer` | Una revisión de la web renderizada (accesibilidad, layout, texto, color) antes de que la vean usuarios |
| `launch-hardening` | Antes de lanzar: la seguridad | `launch` | manual | `hardening` | La auditoría completa por zonas, con lo que se haya ido acumulando desde `db-hardening` |
| `first-deploy` | Primer despliegue | `deploy` | manual | `deployment` | Variables de entorno, rollback y comprobaciones se piensan antes de la primera vez, no durante |

Si el proyecto usa otra skill para lo mismo, se cambia en su `overview.json`, como pasa con las `reviewSkills` de las zonas. Una fila nueva del proyecto lleva un `id` propio y su `kind`.

## Qué detecta el motor

| Señal | Se activa cuando |
|---|---|
| `pages` | Hay al menos el umbral (5 por defecto; el campo `threshold` de la fila lo cambia) de ficheros de página o de ruta de interfaz distintos: `app/**/page.*`, `pages/**` (menos `pages/api`, `_app` y `_document`), `src/routes/**/+page.*`, `**/screens/**` y `*.vue`, `*.svelte` o `*.astro` bajo `pages/`, `views/` o `routes/` |
| `tables` | Hay una tabla o migración sin cubrir (`uncoveredWeighty` de tipo `table`): `CREATE TABLE` o `ALTER TABLE`, carpetas de migraciones, `prisma/schema.prisma` |
| `auth` | Hay un archivo de auth sin cubrir (`uncoveredWeighty` de tipo `auth`) |
| `endpoints` | Hay un endpoint nuevo sin cubrir (`uncoveredEndpoints`) |

Un hito `auto` pasa a `done` cuando, después de pasar a `due`, se registra una revisión de su skill **con archivos** (`record`, o el hook al lanzarla). Lanzar la skill y no revisar nada no lo cierra: sigue `due`. Si ninguna zona revisa esa skill (`redesign`), no hay revisión que registrar: el hito lo cierra quien deja el resultado, cambiando su `state` a `done` en `overview.json` con `source` apuntando a ese resultado (`docs/redesign/<fecha>/informe.html`). Un hito `manual` solo cambia cuando lo cambias tú.

## Qué hacer con las filas que no aplican

Cada fila se cruza con las respuestas de `start`:

| Si… | Entonces |
|---|---|
| No hay pantallas ni frontend | Sin `redesign` ni `listings-break` |
| No hay base de datos | Sin `db-schema` ni `db-hardening` |
| No hay backend ni endpoints | Sin `api-security` |
| No hay login | Sin `auth-secure` |
| No hay prompts, agentes ni SDK de modelos | Sin `ai-eval` |

Una fila que no aplica nunca desaparece sin decirlo. Va al `roadmap[]` como `done` con `source: "no aplica: <motivo>"`, o se omite y se dice el motivo en el chat. Si el proyecto cambia y la fila pasa a aplicar, se vuelve a `pending`.
