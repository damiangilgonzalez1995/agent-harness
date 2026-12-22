# Referencia técnica

Todo lo que el README resume en una imagen, aquí con detalle: la CLI completa, el onboarding por
dentro, cómo recomienda, los asistentes soportados, el formato de una skill y cómo contribuir.

[← Volver al README](../README.md) · [Catálogo de skills](catalogo.md)

---

## Instalar

```bash
npx @damiangilgonzalez/agent-harness@latest onboard
```

¿Prefieres el comando corto `agent-harness`? Instálalo una vez, de forma global:

```bash
npm install -g @damiangilgonzalez/agent-harness   # después, solo: agent-harness
```

¿Trabajas en el propio catálogo? Clona y enlaza:

```bash
git clone https://github.com/damiangilgonzalez1995/agent-harness.git ~/agent-harness
cd ~/agent-harness && npm install && npm link
```

> **Ejecútalo dentro del proyecto que vas a equipar, no dentro de este repo.** El `package.json`
> del catálogo se llama `@damiangilgonzalez/agent-harness`, así que `npx @damiangilgonzalez/agent-harness`
> *desde dentro de un clon de `agent-harness`* resuelve al bin local (sin enlazar) y muere con
> `sh: agent-harness: command not found`. Si trabajas en el catálogo, usa `node scripts/agent-harness.js …`, el
> `npm link` de arriba, o fija la versión publicada con `npx @damiangilgonzalez/agent-harness@latest …`.

Todo se queda **en el proyecto**, y los ficheros reales de cada skill se escriben **una sola vez**
en `.agent-harness/skills/<id>/`. Cada asistente que eliges recibe un enlace simbólico a esa base compartida:
ninguna copia se duplica entre IDEs. (Si el sistema de ficheros no admite enlaces, cae a una copia
real automáticamente.) En los asistentes con agentes en fichero se instalan también los agentes
base; los especialistas de stack siguen siendo selectivos. Los asistentes con comandos nativos
reciben solo las entradas cuya skill, agente o memoria local existe de verdad.

### La mascota de bienvenida

En una terminal interactiva, el asistente de instalación abre con la mascota de la web, la IA
naranja, saludando con el brazo (algo más de 1 s), y la muestra contenta al terminar de instalar.
Es pixel art en medios bloques, con color de 24 bits o de 256 colores según anuncie la terminal, y
cabe en 80 columnas. Sin TTY, con `NO_COLOR`, con `CI` o con `TERM=dumb` sale texto plano. Para
verla quieta, sin animación, usa `AGENT_HARNESS_NO_ANIMATION=1` o `--no-animation`. El dibujo se genera con
`node docs/design/fuentes/mascota-terminal.mjs`, que escribe `scripts/lib/mascot-frames.js`.

## El onboarding por dentro

```
$ agent-harness onboard
 ██████╗ ███████╗ ██████╗     ← logotipo con degradado animado
 ██╔══██╗██╔════╝██╔════╝
 ██████╔╝███████╗██║
  329 skills · one CLI · zero bloat

How technical should the conversation be?
How much accompaniment do you want?
What are you building or running?
What do you want this project to achieve?

AGENT_HARNESS_ONBOARDING_PLAN
Plan id: <sha256>
Selected: …
Deferred: …
Accept this exact harness plan?
```

La primera pasada pregunta **qué nivel técnico** quieres en la conversación, el nivel de
acompañamiento, para qué es el proyecto, su objetivo y los asistentes. Después enseña el plan
completo. Una web pequeña puede aplazar SDD, agentes y guardias de código; un harness de
operaciones no los recibe solo por vivir en un repositorio. Cada componente aplazado guarda la
evidencia que haría que agent-harness lo recomendara más adelante. `agent-harness reassess` informa de esa evidencia,
pero no puede instalar nada sin un plan aceptado de nuevo.

Los adaptadores de terminal y de chat producen las mismas respuestas normalizadas y el mismo id de
plan. Si la evidencia del proyecto cambia entre la vista previa y la aceptación, agent-harness devuelve
`AGENT_HARNESS_PLAN_CHANGED` y no escribe nada. Tras aplicar un plan aceptado verifica el recibo y el estado
gestionado antes de imprimir `AGENT_HARNESS_ONBOARDING_READY`. Ese veredicto exige además que exista el suelo
del harness: `01-TOOLS/_TEMPLATE/` y `docs/wiki/harness/`. Si falta, la instalación se aplica pero
imprime `AGENT_HARNESS_ONBOARDING_INCOMPLETE` con cada ruta que falta y la acción que la crea.

Si el proyecto ya tiene una skill propia con el nombre de una del catálogo, el plan la lista en
**Your own skills this plan replaces**: avisa antes de aceptar; renombrar tu carpeta y regenerar el
plan conserva la tuya.

### Para un agente sin modo interactivo

```bash
npx @damiangilgonzalez/agent-harness@latest onboard --technical-level mixed --accompaniment L1 \
  --project-kind software --goal "small compound-interest website" \
  --software-scope small --target codex
# Cuando la persona acepte el plan impreso:
npx @damiangilgonzalez/agent-harness@latest onboard --technical-level mixed --accompaniment L1 \
  --project-kind software --goal "small compound-interest website" \
  --software-scope small --target codex --accept-plan PRINTED_SHA256_ID
```

- **Elegir asistentes sin preguntas:** añade `--target claude` (separados por comas para varios).
- **¿Dos asistentes ya instalados?** agent-harness pregunta en vez de adivinar. `--target` lo zanja.
- **Ya instalado, solo refrescar skills y hooks:** `agent-harness sync`.
- **Añadir una skill por id:** `agent-harness add <id>` · **explorar:** `agent-harness consult "<lo que quieres>"` o `agent-harness list`.

## La CLI completa

Los proyectos nuevos entran por `agent-harness onboard`. Las formas directas `add` e `install --profile` son
controles de mantenimiento para proyectos que ya tienen un `.agent-harness.json`; no se saltan el onboarding
en una carpeta nueva.

```bash
agent-harness onboard                         # onboarding en lenguaje llano (recomendado)
agent-harness reassess                        # revisa los disparadores de lo aplazado; nunca instala solo
agent-harness add fastapi postgresdb           # instala skills concretas, por nombre
agent-harness add youtube-api remotion-video   # …crecer un canal, editar con Remotion
agent-harness add fastapi --target claude,codex   # en varios asistentes a la vez
agent-harness add <id> --dry-run               # qué haría, y qué skills externas descargaría, sin tocar nada ni la red
agent-harness install --profile minimal        # la base: orient + suggest + bro + unslop + show-me + eli5 + harness + init + teach + tunel-ngrok + hardening + no-me-rayes + overview + sweep + redesign + pr + retro + copypasta
agent-harness install --profile core           # la base + el flujo SDD completo + seguridad (security-scan, secure-coding, agent-safety)
agent-harness install --profile full           # todo (las 329 skills)
agent-harness install --profile full --without go
agent-harness consult "I want to launch a SaaS"  # solo recomienda, no instala
agent-harness registry refresh                 # escribe .agent-harness/skill-registry.{json,md}
agent-harness list                             # skills, agentes y comandos instalados
agent-harness capabilities                    # superficies instaladas/disponibles + modo de memoria
agent-harness recipes list                    # las plantillas del recetario CopyPasta-Kitchen; `show <id>` la lee, `get <id> --to <dir>` la copia
agent-harness doctor                           # salud, respaldo, hooks y memoria local; sale con 1 si algo falla
agent-harness repair                           # devuelve el harness a lo declarado (--dry-run para ver sin escribir)
agent-harness memory status                    # full / assisted / unsupported / degraded
agent-harness memory save --session handoff    # fuerza un checkpoint local determinista
agent-harness memory resume                    # imprime la continuación de esta rama/worktree
agent-harness memory learn --text "…" --evidence "…" --confidence 0.8 --approve
agent-harness memory off                       # apaga hooks, comandos e inyección en todo el proyecto
agent-harness knowledge-sync status            # ¿se sincronizan 01-TOOLS/ y docs/ por agent-harness/knowledge? y si no, por qué
agent-harness knowledge-sync off               # deja de sincronizar el conocimiento en todo el proyecto (queda en .agent-harness.json)
agent-harness sync --target claude,codex       # refresca skills/hooks gestionados desde la versión actual
agent-harness backups                          # lista las instantáneas locales del proyecto
agent-harness restore latest --dry-run         # previsualiza restaurar la más reciente
agent-harness restore <snapshot-id>            # restaura una instantánea
agent-harness upgrade --dry-run                # muestra los comandos npm + sync
agent-harness uninstall postgresdb --dry-run   # previsualiza una desinstalación
agent-harness worktrees new login              # fetch y .claude/worktrees/login en la rama login desde la rama por defecto de origin
agent-harness worktrees new login --branch feat/login
agent-harness worktrees                        # lista los worktrees cuyo trabajo ya está fusionado
agent-harness worktrees reap --merged          # lista todos los worktrees fusionados y limpios…
agent-harness worktrees reap --merged --confirm   # …y los borra de una vez (branch -d, nunca -D)
```

### Worktrees

`agent-harness worktrees new <nombre>` ejecuta `git fetch origin` y corta la rama nueva desde
`origin/<por defecto>` (leída de `origin/HEAD`, o `main`/`master` si no hay), nunca desde un `main`
local que puede ir muy atrás. Un worktree nace solo con lo que git versiona: los `.env` y las
dependencias **no** se copian. Para preparar cada worktree nuevo, versiona un hook en
`scripts/dev/preparar-worktree.sh` (se ejecuta con `bash`) o `scripts/dev/preparar-worktree.mjs`
(con `node`); corre con el worktree nuevo como directorio de trabajo y `AGENT_HARNESS_MAIN_WORKTREE` apuntando
al checkout principal, por ejemplo `cp "$AGENT_HARNESS_MAIN_WORKTREE/.env" . && npm ci`. Un fichero idéntico
byte a byte al del checkout principal no bloquea la limpieza; uno editado dentro del worktree sí.
`reap --merged` nunca se lleva un worktree con cambios, uno con un fichero que no está en ningún
commit, ni uno cuya rama no se ha fusionado.

### Actualizar a mano

```bash
npm install -g @damiangilgonzalez/agent-harness@latest   # instalación global: trae el catálogo nuevo
agent-harness sync                                           # refresca skills + hooks (detecta tu asistente)
agent-harness upgrade --dry-run                              # enseña los comandos sin escribir nada
```

Con `npx` no hay nada que actualizar: `npx @damiangilgonzalez/agent-harness@latest` siempre trae el
último catálogo publicado. Cada `sync` hace antes una instantánea del proyecto, así que una
actualización mala siempre se puede deshacer con `agent-harness backups` y `agent-harness restore`.

## Memoria de sesión

En los asistentes locales soportados, agent-harness guarda un checkpoint del estado observable del
repositorio en momentos seguros: rama, worktree, HEAD, rutas cambiadas, commits y estado del
registro SDD. Cuando se abre una sesión nueva en el mismo checkout, ese estado se inyecta antes de
la primera acción del agente. Una edición terminada se conserva aunque el cliente anterior se
cerrara antes de su evento normal de fin de sesión.

- **Completa:** Claude Code, Codex, Gemini CLI y OpenCode. Codex pide revisar y confiar en el hook
  del proyecto una vez con `/hooks`; hasta entonces `doctor` avisa de que falta esa confianza.
- **Asistida:** Cursor de escritorio. Su hook de arranque no espera, así que agent-harness instala además una
  regla local siempre activa que hace la lectura antes de actuar.
- **Nunca en la nube:** Cursor Cloud, Codex Cloud, agentes remotos, almacenamiento en la nube y
  sincronización no están soportados a propósito. La memoria no hace ninguna petición de red.

El diario nunca guarda prompts, respuestas, salidas de herramientas, contenido de ficheros ni
secretos. Vive en una ruta local excluida de git, se queda 30 días e inyecta como mucho 4.096
bytes. `agent-harness memory off` apaga toda la memoria del proyecto; `agent-harness memory on` la vuelve a encender.

## Sincronización del conocimiento

El diario se queda en tu máquina; el conocimiento del proyecto viaja. Encendida por defecto,
`01-TOOLS/`, `docs/wiki/` y `docs/attachments/` se comitean al acabar cada turno y suben en
segundo plano a la rama `agent-harness/knowledge` de `origin` (con `[skip ci]`). Antes de cada mensaje, lo
que han subido los compañeros baja a tu rama de trabajo. Llega a `main` dentro de las PRs normales
y nunca se comitea en una rama principal cerrada para el agente (CI, despliegue o equipo). Nunca
sube código, un commit que no sea suyo ni el perfil personal. Es un hook aparte de la memoria:
`agent-harness memory off` no la apaga, y `agent-harness knowledge-sync off` la apaga para todo el proyecto.
«Recuerda esto» guarda el hecho en su página de `docs/wiki/` y dice la ruta. Guía completa:
[la memoria del harness](como-funciona/memoria.md).

## Estado del proyecto: `overview`

`overview` es parte del suelo. `overview start` recorre por rondas de 7 como mucho un banco de
preguntas y comprobaciones senior por zona (multitenant, sesiones que caducan, refresh a mitad de
flujo, los 10 puntos de seguridad…), comprueba accesos antes de preguntar y deja el resultado en
`docs/overview/overview.json`: zonas con sus globs, skills de revisión y cadencia, y cada pregunta
con uno de siete estados. Cada revisión es un archivo propio en `docs/overview/reviews/` con el
blob sha de los archivos cubiertos, así que un cambio posterior deja el archivo sin cubrir y las
ramas en paralelo se suman sin conflictos. `scan` calcula la cobertura del contenido actual y
el color por zona en `.agent-harness/overview/state.json`, fuera de git. Sin `overview.json` no hace nada.

El color mira dos ejes: cobertura y fallos (`findings`). Una comprobación de `checks[]` en `fail`
pone la zona en rojo aunque esté revisada entera, y una verificación con `ok: false` (los docs no
cuadran), en ámbar como mínimo. El fallo solo se cierra cuando la comprobación pasa a `pass` o
`na`, o cuando una verificación posterior da `ok: true`; volver a revisar los archivos no lo cierra. El KPI `openFindings` los cuenta.

Al abrir sesión (solo con `source=startup`), el hook de SessionStart lanza un scan rápido en un
hilo aparte y, si alguna zona está en rojo (también por un fallo), añade una línea: «overview: 2 zonas en rojo (api,
database) — `/overview scan`». El scan rápido no escribe nada en disco. Si tarda más del tope, el
aviso se calla. El tope es de 800 ms y se cambia con `AGENT_HARNESS_OVERVIEW_BUDGET_MS` (en milisegundos),
por ejemplo en una máquina lenta o en los tests.

## Cómo recomienda

Dos caras, un catálogo (`manifest.json`):

- **En la terminal:** `agent-harness` y `agent-harness consult` puntúan el catálogo contra tus palabras (TF-IDF
  multilingüe combinado con pesos exactos de tags e ids y sinónimos de intención), lo mezclan con lo
  que detectan en tu repo y lo amplían con el `recommends` de cada skill.
- **En el chat:** `agent-harness-suggest` es una skill mínima siempre activa. Cuando una tarea se beneficiaría
  de una skill que no tienes, la nombra y, con una confirmación de una palabra, ejecuta
  `agent-harness add <id>` por ti. Es parte del suelo: se instala con todos los perfiles.

La detección del repo asocia señales reales a skills: `package.json` + `next` → `nextjs`;
`go.mod` → `go`; `pyproject.toml` → `fastapi`; `*.sql`/`prisma/` → `postgresdb`;
`Dockerfile`/`.github/` → `docker`/`github-actions`; etcétera. Un repo vacío simplemente pregunta
en lenguaje llano.

## Asistentes soportados

`skills/<name>/` es la fuente del catálogo. Al instalar, los ficheros reales caen **una vez** en
`.agent-harness/skills/<id>/`; cada asistente elegido recibe un enlace (o un fichero convertido) a esa base.
El asistente pregunta cuáles; `--target a,b` lo hace sin preguntas.

| Target | Destino de la skill (→ `.agent-harness/skills/<id>/`) | Detector siempre activo |
| --- | --- | --- |
| `claude` | `.claude/skills/<id>/` → enlace (copia en Windows) | hook SessionStart en `.claude/settings.json` |
| `codex` | `.codex/agent-harness/<id>/` → enlace | bloque en `AGENTS.md` |
| `copilot` | `.github/agent-harness/<id>/` → enlace | bloque en `.github/copilot-instructions.md` |
| `cursor` | `.cursor/rules/<id>.mdc` (convertido) | regla always-apply |
| `gemini` | `.gemini/agent-harness/<id>/` → enlace | bloque en `GEMINI.md` |
| `windsurf` | `.windsurf/agent-harness/<id>/` → enlace | regla en `.windsurf/rules/agent-harness-suggest.md` |
| `cline` | `.clinerules/agent-harness/<id>/` → enlace | regla en `.clinerules/agent-harness-suggest.md` |
| `antigravity` | `.antigravity/agent-harness/<id>/` → enlace | bloque en `.antigravity/AGENTS.md` |
| `zed` | `.zed/agent-harness/<id>/` → enlace | bloque en `AGENTS.md` |
| `continue` | `.continue/agent-harness/<id>/` → enlace | regla en `.continue/rules/agent-harness-suggest.md` |
| `roo` | `.roo/agent-harness/<id>/` → enlace | regla en `.roo/rules/agent-harness-suggest.md` |
| `amp` | `.amp/agent-harness/<id>/` → enlace | bloque en `AGENTS.md` |
| `opencode` | `.opencode/agent-harness/<id>/` → enlace | bloque en `AGENTS.md` |
| `jules` | `.jules/agent-harness/<id>/` → enlace | bloque en `AGENTS.md` |
| `junie` | `.junie/agent-harness/<id>/` → enlace | bloque en `.junie/guidelines.md` |
| `kiro` | `.kiro/agent-harness/<id>/` → enlace | documento en `.kiro/steering/agent-harness-suggest.md` |
| `aider` | `.aider/agent-harness/<id>/` → enlace | bloque en `CONVENTIONS.md` |

> `codex`, `zed`, `amp`, `opencode` y `jules` comparten el mismo `AGENTS.md` raíz; el bloque es
> idempotente, así que elegir varios lo escribe una sola vez.

Las superficies más ricas son, a propósito, más estrechas que el soporte de skills:

| Asistentes | Agentes de stack | Comandos nativos | Continuación de sesión local |
| --- | --- | --- | --- |
| Claude Code | sí | entradas de agente y memoria; las skills ya se invocan solas | completa |
| Codex | sí | sin superficie de comandos de proyecto | completa tras confiar en `/hooks` |
| Cursor de escritorio | sí | sí | asistida |
| Gemini CLI, OpenCode | sí | sí | completa |
| GitHub Copilot | sí | sí | no soportada |
| Junie, Kiro | sí | no soportado | no soportada |
| Windsurf, Cline, Roo | no soportado | sí | no soportada |
| Antigravity, Zed, Continue, Amp, Jules, Aider | no soportado | no soportado | no soportada |

`manifest.json` es el inventario público generado: 36 agentes (6 base + 30 especialistas
selectivos) y 43 entradas de comando (10 fijas + 33 alias de stack). "No soportado" significa que
agent-harness no escribe nada para esa superficie; no imita una función del proveedor con un fichero sin
verificar.

## Formato de una skill

Cada skill es una carpeta en `skills/<name>/` cuyo frontmatter de `SKILL.md` controla tanto cuándo
se activa como lo que recomienda el instalador:

```yaml
---
name: my-skill
description: Use when [specific triggers]… Triggers: 'phrase', 'frase'. NOT x (that is sibling).
tags: [keyword, keyword]        # sobre lo que busca el consult
recommends: [sibling-skill]     # lo que el sistema ofrece instalar después
profiles: [core, full]          # opcional: pertenencia a perfiles
origin: risco
---
```

La especificación completa de las Agent Skills está en
[agentskills.io/specification](https://agentskills.io/specification).

## Estructura del repo y cómo contribuir

`skills/<name>/` es la **única fuente de verdad**: cada skill se escribe ahí, una vez. Después de
editar cualquiera:

```bash
npm run manifest      # regenera manifest.json desde skills/*/SKILL.md
npm run validate      # valida el frontmatter con ajv y la integridad de recommends
npm test              # tests unitarios y de integración
bash scripts/eval-lint.sh   # valida cada skills/*/evals/cases.yaml
```

`manifest.json` se genera, nunca se edita a mano; el CI ejecuta `npm run manifest:check` y falla si
está desactualizado o si el número de skills no cuadra. Añadir una skill es: crear
`skills/<id>/SKILL.md` con `tags` y `recommends`, ejecutar `npm run manifest` y listo. La rúbrica
con la que se mide es `scripts/skill-rubric.md`.

Los bugs, por las [issues de GitHub](https://github.com/damiangilgonzalez1995/agent-harness/issues);
las PRs que arreglan patrones de detección, endpoints de proveedores o erratas son bienvenidas.

## Skills externas (descargadas, no copiadas)

Hay skills de terceros que el paquete **no lleva dentro**: `external/skills.json` guarda solo de dónde salen
(`repo`, un `commit` completo, la lista de ficheros y el `sha256` de cada uno), una descripción escrita aquí y
su licencia. Al instalarlas, `agent-harness add`, `agent-harness install` y `agent-harness update` las bajan de `raw.githubusercontent.com`
por ese commit, verifican cada fichero contra su hash y solo entonces las dejan en `.agent-harness/skills/<id>`; un hash
que no cuadra, un 404 o un corte de red saltan esa skill con un aviso
(`⚠️ no se pudo instalar <id>: …; reintenta con agent-harness add <id>`) y el resto sigue.

- Llegan por los perfiles de su dominio (campo `profiles` de su entrada) y por el suelo del flujo de código
  cuando el gate las nombra; nunca por el suelo por defecto. `agent-harness catalog` y `agent-harness list` las marcan con
  `externa · repo@commit · licencia`.
- La procedencia queda en `.agent-harness/external.lock.json`; `agent-harness doctor` la lee (no son «skills tuyas»), avisa de un commit
  desfasado y de una carpeta que falta, y `agent-harness uninstall` / `agent-harness purge` no dejan rastro.
- `AGENT_HARNESS_EXTERNAL_OFFLINE=1` las salta sin intentar la red.
- Para fijar o subir una (solo mantenedores): `node scripts/external-pin.js <id> <commit-de-40> --repo owner/name --path carpeta --license MIT --description "…"`.
  Baja los ficheros, calcula los hashes, enseña la licencia de la raíz del repo y el diff contra el commit anterior,
  y no escribe nada si algo falla. Una subida de commit es siempre un PR revisado por una persona.

La decisión y lo que se descartó: [ADR-001](adr/ADR-001-entradas-externas-en-el-catalogo.md).

## Skills de terceros

Casi todo el catálogo se escribe aquí. Estas no, y conservan el crédito de su autor:

| Skills | Origen | Licencia |
| --- | --- | --- |
| `design-eng` · `animate` · `animate-expo` · `review-animations` · `improve-animations` · `find-animation-opportunities` · `animation-vocabulary` · `apple-design` · `prototype` · `pick-ui-library` · `write-swift` · `ask-sonner` | [emilkowalski/skills](https://github.com/emilkowalski/skills), de Emil Kowalski, commit `d23d7f8` | MIT |
| parte del corpus de señales de IA en `design` | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | MIT |

Adaptadas, no copiadas: cada una lleva frontmatter de agent-harness, evals de enrutado, traspasos a sus
hermanas y, donde declara una regla obligatoria, un comprobador con su test. El nivel de oficio es
del autor original. Si quieres la fuente del material de movimiento y no esta adaptación, ve a
[animations.dev](https://animations.dev/).
