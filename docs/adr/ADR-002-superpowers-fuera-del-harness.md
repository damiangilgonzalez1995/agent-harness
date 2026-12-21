# ADR-002: superpowers sale del harness; el motor de construir es uno solo, el de mattpocock/skills

- **Estado**: Aceptada
- **Fecha**: 2026-12-21
- **Decide**: Damián Gil González
- **Origen**: issue #62 (la cadena de construir dependía de un plugin que el harness activaba pero no instalaba); #66 (entradas externas, [ADR-001](./ADR-001-entradas-externas-en-el-catalogo.md)); decisión del dueño del 2026-12-21 («Superpowers fuera del harness… no hay elección de motor»); spec y tickets de la retirada en `.scratch/quitar-superpowers/`.

## Contexto y problema

La fase de construcción del harness dependía del plugin `superpowers@claude-plugins-official`. El onboarding lo declaraba en
`.claude/settings.json` de cada proyecto con flujo de software, pero activar no es instalar: sin un `claude plugin install`
aparte, las referencias `superpowers:*` apuntaban a nada. Esas referencias estaban en el gate de cada turno, en `suggest`, en
el bloque corto de los asistentes sin hooks y en unas quince skills propias.

El resto de la cadena (`grill-with-docs`, `to-spec`, `to-tickets`, `implement`, `implement-spec`, `code-review`, `pr`…) ya
viene de [mattpocock/skills](https://github.com/mattpocock/skills), cuyo `implement` original llama a `tdd`, no a superpowers.
Había dos motores mezclados: uno que llegaba con el harness y otro que dependía de que alguien instalara un plugin.

## Decisión

**D1.** Superpowers sale del harness por completo: ni plugin declarado, ni aviso de `plugin-check`, ni referencias
`superpowers:*` en el gate, en `suggest`, en las skills, en el onboarding ni en la documentación. No hay elección de motor.

**D2.** Lo sustituyen tres skills de mattpocock/skills, entradas externas fijadas a un commit (ADR-001):
`tdd`, `diagnosing-bugs` y `codebase-design` (la que `tdd` llama cuando la forma de la interfaz está en duda). Van en los
perfiles con flujo (`core`, `ui`, `full`) y en el suelo del flujo de código (`CODE_FLOW_FLOOR`), de modo que llegan con el
onboarding, con `rsc install` y con `rsc update`. Licencia MIT comprobada en el commit fijado; el aviso va en
`THIRD_PARTY_NOTICES.md` («not distributed here»).

**D3.** Tabla de sustitución:

| Skill de superpowers | Sustituto |
|---|---|
| `brainstorming` | `grilling` (idea verde; el `/grill-me` de la persona la llama) o `grill-with-docs` (hay plan) |
| `test-driven-development` | `tdd` |
| `systematic-debugging` | `diagnosing-bugs` |
| `verification-before-completion` | regla en línea («antes de decir que está hecho, ejecuta las comprobaciones y enseña la salida») en el gate, `implement` e `implement-spec` |
| `using-git-worktrees` | aislamiento nativo del subagente en `implement-spec`; fuera de Claude Code, `git-workflow` |
| `requesting-code-review` | `code-review` |
| `finishing-a-development-branch` | `pr` y `git-workflow` |
| `writing-skills` | `author-skill` y `writing-for-agents` |
| `writing-plans`, `executing-plans`, `subagent-driven-development` | `to-tickets` e `implement-spec` (ya estaban fuera de la cadena) |
| `dispatching-parallel-agents`, `using-superpowers` | texto propio en `llm-pipeline`; `orient` y `suggest` |

**D4.** El gate nombra la skill solo si está instalada. `tdd` y `diagnosing-bugs` llegan por descarga, que puede fallar o
saltarse sin red; si una no está, el gate dice la regla en llano («escribe primero el test que falla», «reproduce el fallo con
un comando antes de tocar nada») en vez de nombrar algo que no existe. Es el mismo patrón que ya seguía `flujo-interfaz`.

**D5.** El gate nombra `grilling` y no `grill-me`: `grill-me` lleva `disable-model-invocation: true` (es el comando que escribe
la persona) y el gate tiene que poder encadenar la skill él solo; `grill-me` llama a `grilling` de todos modos.

**D6.** Migración de los proyectos que ya tienen el plugin activado:

- `superpowers@claude-plugins-official` pasa a `RETIRED_PLUGINS`. El siguiente install o update lo quita de `enabledPlugins`
  del proyecto aunque el recibo del onboarding, que está protegido por hash y no se reescribe, lo siga trayendo en
  `policy.plugins`; el filtro va donde la política se consume.
- `plugin-check` deja de pedir instalarlo.
- El update escribe una línea con el comando para desinstalarlo a nivel usuario. Es una sugerencia: **el harness no toca
  `~/.claude`** ni ejecuta nada.
- Un proyecto que lo tenía activado a mano, no por el harness, lo pierde igual del `settings.json` del proyecto: no se
  distingue. Se acepta por esta decisión y la línea del update lo explica.

**D7.** Guardia: `tests/no-superpowers.test.js` recorre los ficheros versionados y falla si el nombre vuelve a aparecer fuera
de una lista cerrada y razonada de excepciones (la historia de `docs/superpowers/`, el id del plugin retirado, los tests que
prueban la retirada). Una excepción nueva hay que justificarla en ese fichero.

## Consecuencias

- Se gana: un solo motor. El gate, `suggest` y las skills nombran una sola cosa, y lo que nombran llega con el harness
  (descarga verificada por hash), no depende de que alguien instale un plugin.
- Se gana: el ticket 14 de #66 (elegir motor en el onboarding) queda obsoleto, y el 13 queda cubierto por esta decisión.
- Cuesta: `tdd` exige acordar las costuras con la persona antes del primer test, así que pregunta más. En `implement-spec`,
  con subagentes en paralelo, eso podía bloquear: el prompt del implementador dice que las costuras ya vienen en el ticket
  («Tests a escribir primero»).
- Cuesta: instalar `tdd` y `diagnosing-bugs` necesita red. Sin ella el gate da la regla en llano y el siguiente update las
  descarga.
- Cuesta: el hash fija **qué** se instala, no que sea seguro. La barrera es la revisión humana al fijar o subir el commit
  (`node scripts/external-pin.js` enseña el diff y la licencia).
- Cuesta: se pierde, sin sustituto, la verificación como skill dedicada (queda la regla de una línea), la disciplina de
  responder a una revisión (`receiving-code-review`; hoy no la nombraba nadie) y el brainstorming que propone dos o tres
  enfoques y escribe un diseño: `grill-me` interroga pero no propone alternativas.
- Cuesta: quien mantenga superpowers a nivel usuario tendrá `tdd` y `test-driven-development` compitiendo por las mismas
  peticiones. No es un fallo del harness; la línea del update lo dice.
- Cuesta: las imágenes del README y de `docs/img/` (`00`, `01`, `02`, `05` y `readme-16-plugins`) son diseños hechos a partir
  de un brief y siguen enseñando el texto anterior hasta que se vuelvan a diseñar; los `.mmd` y el brief ya están al día.
- Protegido por: `tests/no-superpowers.test.js`, `tests/gate-skill-flags.test.js` (el gate nombra solo lo que existe y da la
  regla en llano si falta), `tests/profile-nesting.test.js` (`superpowers:x` es un id muerto), `tests/retire-superpowers.test.js`
  (migración de punta a punta), `tests/external-mattpocock.test.js` y `tests/external-onboarding.test.js`.

## Alternativas descartadas

- **Dejar superpowers y avisar si falta** (lo que ya hacía `plugin-check`): el aviso no arregla que el gate nombre skills que
  pueden no existir, y mantiene dos motores.
- **Elegir motor en el onboarding** (ticket 14 de #66): duplicaba gates, tests y documentación para dos caminos que se activan
  con las mismas peticiones.
- **Copiar `tdd` y compañía dentro de `skills/`**: lo descarta ADR-001 (licencias ajenas y un fork que nadie vigila).
- **Escribir skills propias de verificación y de responder a revisiones**: fuera de alcance; si hace falta se abre aparte.
