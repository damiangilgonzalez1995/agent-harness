# ADR-003: el proyecto pasa a llamarse agent-harness

- **Estado**: Aceptada. Fase 1 y fase 2 hechas en la 1.4.0 (enmienda del mismo día: ver «D3» y «Migración automática»).
- **Fecha**: 2026-12-22
- **Decide**: Damián Gil González
- **Origen**: decisión del dueño del 2026-12-22 («cambia todo y déjalo fino»): el nombre tiene que decir qué es, servir
  el día que todo pase a inglés y llevar la palabra «agente».

## Contexto y problema

El proyecto tenía tres nombres a la vez: el repo `rsc-harness` (heredado del upstream de Eric Risco), el paquete npm
`@damiangilgonzalez/harness` y el comando `rsc`. «rsc» no le dice nada a quien llega (y en el mundo React es *React Server
Components*), «harness» solo es demasiado genérico para buscarlo, y el dueño ya lo llama «agente harness» al hablar de él.

## Decisión

**D1. Nombre único: `agent-harness`.**

| Qué | Antes | Ahora |
|---|---|---|
| Paquete npm | `@damiangilgonzalez/harness` | `@damiangilgonzalez/agent-harness` |
| Comandos (`bin`) | `harness`, `rsc`, `rsc-install` | `agent-harness` y `harness`. Los alias `rsc` y `rsc-install` se quitan en la fase 2 |
| Repo de GitHub | `damiangilgonzalez1995/rsc-harness` | `damiangilgonzalez1995/agent-harness` |
| Web | `damiangilgonzalez1995.github.io/rsc-harness` | `damiangilgonzalez1995.github.io/agent-harness` |

La versión salta a **1.4.0**: es la primera del paquete nuevo. La última del viejo es la 1.3.40.

**D2. Fase 1 (esta decisión, una PR): todo lo que se ve.** README, `docs/` versionado, la web, las skills y sus
referencias, los agentes, los mods, `SECURITY.md`, `THIRD_PARTY_NOTICES.md`, `package.json`, el manifest, los textos de la
CLI y de los hooks que leen la persona o el agente (los rótulos `===== agent-harness … =====`), la animación de arranque,
la comprobación de versión nueva (consulta `@damiangilgonzalez/agent-harness` en npm) y los textos que el instalador escribe
en los proyectos. La portada del README se vuelve a renderizar con el comando nuevo.

**D3. Fase 2: lo que vive en los proyectos de los usuarios.** Se planteó para más adelante, pero el dueño
decidió hacerla antes de publicar la 1.4.0, para no estrenar el paquete nuevo con el nombre viejo dentro. **Hecha en
la 1.4.0**, con la migración automática de abajo. Lo que se renombró:

- las carpetas y ficheros de estado: `.rsc/`, `.rsc.json`, `.claude/rsc-bootstrap.mjs`, `.codex/rsc/` y sus hermanos;
- las variables de entorno `RSC_*` y los `.no-*` de opt-out;
- las marcas con las que el instalador reconoce lo suyo: `<!-- rsc-suggest:start -->`, `rsc-memory:managed`,
  `rsc-knowledge:managed`, `# rsc-managed worktree cleanup`, la cabecera `# rsc local state` del `.gitignore`;
- la rama de intercambio `rsc/knowledge`;
- los nombres internos de módulos y funciones (`scripts/rsc.js`, `rscFixes`…).

Cambiar cualquiera de esas cosas sin migración deja huérfanas las instalaciones que ya existen: el instalador dejaría de
reconocer sus propios bloques y los duplicaría. Por eso la fase 2 lee el nombre viejo y escribe el nuevo:

| Antes (1.3.x) | Desde la 1.4.0 |
|---|---|
| `.rsc/`, `.rsc.json`, `.rsc-state.json` | `.agent-harness/`, `.agent-harness.json`, `.agent-harness-state.json` |
| `.claude/rsc-bootstrap.mjs` | `.claude/agent-harness-bootstrap.mjs` |
| `.codex/rsc/` y sus hermanos (`.gemini/rsc/`, `.windsurf/rsc/`…) | `.codex/agent-harness/`… |
| `rsc-suggest.md(c)`, `rsc-memory.mdc`, `.opencode/plugins/rsc-*.js` | `agent-harness-suggest.md(c)`, `agent-harness-memory.mdc`, `agent-harness-*.js` |
| `docs/.rscignore`, `docs/raw/worklog/.rsc-memory/`, `.git/rsc-memory/` | `docs/.agent-harness-ignore`, `…/.agent-harness-memory/`, `.git/agent-harness-memory/` |
| `RSC_*` | `AGENT_HARNESS_*` (las viejas se siguen leyendo, sin documentar; `RSC_HARNESS_DIR` pasa a `AGENT_HARNESS_DIR`) |
| `<!-- rsc-suggest:start -->`, `rsc-memory:managed`, `rsc-knowledge:managed`, `<!-- rsc:design-md`, `<!-- rsc:claude-md-shadow -->`, `# rsc-managed worktree cleanup`, `# rsc local state` | lo mismo con `agent-harness` |
| rama `rsc/knowledge` | `agent-harness/knowledge` |
| `scripts/rsc.js`, alias `rsc` y `rsc-install` | `scripts/agent-harness.js`; los alias desaparecen |

`origin: risco` en el frontmatter de las skills es la atribución al autor original y no se toca en ninguna fase.

## Compatibilidad

- **Comandos.** En la fase 1 `rsc` quedó como alias; la fase 2 lo quita junto con `rsc-install`. El paquete nuevo
  no se había publicado aún, así que nadie llegó a usarlos con el nombre nuevo.
- **Proyectos fijados a una versión vieja.** El aviso de `clone-bootstrap` da un comando con la versión del manifest
  (`npx <paquete>@<versión> sync`). Una versión anterior a la 1.4.0 solo existe con el nombre viejo, así que para esas el
  comando sigue pidiendo `@damiangilgonzalez/harness` (`packageFor` en `targets/clone-bootstrap.mjs`).
- **GitHub.** Al renombrar el repo, GitHub redirige las URLs web, los `git clone`/`fetch`/`push` y el API. Los marketplaces
  de plugins ya añadidos con `damiangilgonzalez1995/rsc-harness` siguen funcionando por esa redirección. La redirección se
  pierde si alguien crea después un repo llamado `rsc-harness` en la misma cuenta: no hacerlo.
- **GitHub Pages NO redirige.** `damiangilgonzalez1995.github.io/rsc-harness` dará 404 en cuanto se renombre el repo. Los
  enlaces viejos a la web (en redes, en vídeos) se rompen; todos los del repo ya apuntan a la URL nueva.
- **Instalaciones con el paquete viejo.** Consultan la última versión de `@damiangilgonzalez/harness`, que deja de
  crecer: no verán el aviso de actualización. Les llega el mensaje de `npm deprecate` la próxima vez que lancen `npx`, y la
  nota de arriba del README.

## Migración automática

Cualquier comando que toque un proyecto (`install`, `sync`, el comando sin argumentos que actualiza, `add`, `doctor`,
`repair`…) llama primero a `migrateIfNeeded` (`scripts/lib/legacy-layout.js`). Si encuentra `.rsc/`, `.rsc.json` o el
bootstrap viejo:

1. mueve `.rsc/` a `.agent-harness/` y `.rsc.json` a `.agent-harness.json` con todo su contenido (memoria, interruptores
   `.no-*`, copias de seguridad). Si ya existían las dos, se queda la nueva: lo que solo estaba en la vieja pasa a la
   nueva, y lo que chocaba se guarda en `.agent-harness/backups/rsc-<fecha>/` y se avisa;
2. mueve las carpetas de skills por asistente (`.codex/rsc/` → `.codex/agent-harness/`…), los inventarios
   `.rsc-state.json`, los ficheros con «rsc» en el nombre, y rehace los enlaces simbólicos que apuntaban a `.rsc/`;
3. reescribe rutas y marcas en `.claude/settings.json`, `settings.local.json`, `.codex/hooks.json`, `.cursor/hooks.json`,
   `.gemini/settings.json`, `.gitignore`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` y el resto de ficheros de reglas, en
   `.git/info/exclude` y en el hook `post-merge`;
4. reescribe también los scripts ya instalados en `.agent-harness/`, para que sigan siendo coherentes con la carpeta
   nueva hasta que el `sync` los sustituya;
5. dice una línea por stderr: «Migrado .rsc → .agent-harness» (stdout se queda limpio para `--json`).

Es idempotente: en un proyecto ya migrado no encuentra nada y no dice nada. `--dry-run` solo avisa («Se migraría…»).

**Los hooks nunca quedan rotos**, en ninguno de los tres momentos:

- *Antes de migrar.* Los hooks del proyecto apuntan al bootstrap viejo y a `.rsc/`, que siguen en su sitio: todo es de
  la 1.3.x y funciona igual. Actualizar el paquete con `npx` no toca el proyecto.
- *Un compañero trae con `git pull` los hooks nuevos pero aún tiene su `.rsc/`.* El bootstrap nuevo, si no encuentra
  `.agent-harness/<script>`, prueba `.rsc/<script>` y delega en él (`otherLayout` en `targets/clone-bootstrap.mjs`). También
  lee `.rsc.json` si no hay `.agent-harness.json`.
- *Una sesión de Claude Code abierta antes de migrar.* Claude Code guarda los hooks al arrancar, así que esa sesión sigue
  llamando a `.claude/rsc-bootstrap.mjs` con rutas `.rsc/`. La migración deja en ese nombre una copia del bootstrap
  nuevo, que traduce `.rsc/` a `.agent-harness/`. Esa copia se borra sola en el primer comando que corre pasado un día,
  cuando ningún settings la nombra.

Fuera de la migración, quien reconoce lo suyo acepta también la forma vieja: los bloques `rsc-suggest` de `AGENTS.md`
(y se reescriben con la marca nueva), la cabecera vieja del `.gitignore`, `rsc-memory:managed`/`rsc-knowledge:managed`,
la cabecera de los `DESIGN.md` descargados, el hook `post-merge` y su `post-merge.rsc-local` encadenado, y los hooks que
apuntan a `.rsc/` (`hookWiringOf` los lee como los actuales, así que se sustituyen en vez de duplicarse).

La rama de conocimiento: si el remoto ya tiene `rsc/knowledge` y no `agent-harness/knowledge`, se sigue usando la vieja
(`exchangeBranch` en `targets/knowledge-sync.mjs`). Así un equipo a medio actualizar no se parte en dos ramas. En cuanto
alguien crea la nueva, todos pasan a ella.

Lo único que ya no se migra: las variables `RSC_*` se leen como respaldo, pero no se documentan; quien las tenga en su
entorno puede renombrarlas cuando quiera. Los tests están en `tests/legacy-migration.test.js`.

## Pasos manuales del dueño, en este orden

1. **Fusionar esta PR** cuando esté revisada.
2. **Renombrar el repo** antes de publicar, para que las URLs nuevas que lleva el paquete ya existan:
   `gh repo rename agent-harness` (desde el clon). Después, en el clon local:
   `git remote set-url origin https://github.com/damiangilgonzalez1995/agent-harness.git`.
3. **Revisar GitHub Pages**: Settings → Pages tiene que enseñar `https://damiangilgonzalez1995.github.io/agent-harness/`
   y la web tiene que cargar ahí.
4. **Publicar el paquete nuevo** siguiendo `docs/wiki/harness/publicar-version.md`, con tres cambios en ese procedimiento:
   - el clon de WSL sale de `https://github.com/damiangilgonzalez1995/agent-harness.git`;
   - `npm view` pregunta por `@damiangilgonzalez/agent-harness`. La primera vez da 404 (el paquete aún no existe) y
     `PUB` queda vacío: la versión sale de `package.json`, 1.4.0. **Esa primera vez no se hace `npm version patch`**, para
     publicar la 1.4.0 tal cual;
   - la comprobación final mira `https://registry.npmjs.org/-/package/@damiangilgonzalez%2fagent-harness/dist-tags`.

   Después, actualizar `publicar-version.md` con el nombre nuevo.
5. **Marcar el paquete viejo como obsoleto** (desde la misma terminal con la llave de seguridad):
   `npm deprecate @damiangilgonzalez/harness "Ahora se llama @damiangilgonzalez/agent-harness: npx @damiangilgonzalez/agent-harness@latest"`
6. **Etiqueta y release** `v1.4.0` como siempre.

## Alternativas descartadas

- **Quedarse en `harness`.** Es el nombre del concepto, no del proyecto: imposible de buscar y choca con otros paquetes.
- **Renombrar todo de golpe, incluidas `.rsc/` y las marcas, sin migración.** Rompe las instalaciones existentes. La fase 2 lo hace con migración y lectura del nombre viejo.
- **Quitar el alias `rsc`.** Descartado en la fase 1: no costaba nada mantenerlo. Revisado en la fase 2: el paquete
  nuevo aún no se había publicado, así que nadie usa el alias con el nombre nuevo, y quitarlo es lo que deja el
  proyecto sin «rsc».
