# ADR-001: las skills de terceros se descargan al instalar, fijadas a un commit y verificadas por hash

- **Estado**: Aceptada
- **Fecha**: 2026-12-21
- **Decide**: Damián Gil González
- **Origen**: issues #66 (entradas externas) y #62 (alternativa a superpowers, bloqueado por #66); respuestas del dueño del 2026-12-21 a las preguntas abiertas de la spec.

## Contexto y problema

Los alumnos usan en clase skills que no son nuestras (`gemini-frontend-design`, `modern-web-guidance`,
`stitch-extract-design-md`, `humanizer`, `ego-browser`, y las de mattpocock que sustituyen a superpowers) y hoy hay que
copiarlas a mano. Copiar su código dentro del paquete npm no es posible: cada una tiene su licencia, nadie vigilaría que
se mantenga al día y estaríamos publicando como nuestro un texto que el agente después obedece como instrucciones.

El catálogo, tal como está, solo conoce lo que hay en `skills/<id>/`: `ensureBase()` en `scripts/install-apply.js` copia
esa carpeta del paquete a `.rsc/skills/<id>` y `writeSkill()` la enlaza en cada asistente. Una skill cuyo contenido no
viaja en el paquete no tiene sitio. Para plugins de Claude Code y para MCP ya hay un patrón válido (declarar y avisar,
sin descargar nada nosotros), pero no sirve para skills, que son ficheros del proyecto.

## Decisión

**D1.** Una skill de terceros no se copia al repo ni al paquete. Se declara en `external/skills.json` (validado por
`schema/external.schema.json`) con `id`, `repo`, `commit` (SHA de 40 hex, nunca rama ni tag), `path`, `license`, una
`description` escrita por nosotros y la lista `files[]` con `path` y `sha256` por fichero. En el paquete viajan solo
esos metadatos.

**D2.** Se descarga al instalar, fichero a fichero, desde
`https://raw.githubusercontent.com/<repo>/<commit>/<path>/<file>`, con el `fetch` de Node: sin `git`, sin `tar`, sin
dependencias nuevas. Todos los ficheros se verifican contra su `sha256` antes de escribir nada; se escriben en una
carpeta temporal y se mueven a `.rsc/skills/<id>` solo si todo cuadra. Un hash que no cuadra, un 404, un fichero por
encima del límite de tamaño o un error de red dejan esa skill sin instalar y con un aviso
(`⚠️ no se pudo instalar <id>: <motivo>; reintenta con rsc add <id>`); el resto de la instalación sigue (fail-open).
No se ejecuta nada de lo descargado. `RSC_EXTERNAL_OFFLINE=1` salta las externas sin intentar la red; `--dry-run` las lista sin
llamar a `fetch`. Si una descarga falla y la skill ya estaba instalada, se queda la versión anterior ya verificada.

**D3.** La procedencia vive en `.rsc/external.lock.json` (`id → repo, commit, license`), no en el frontmatter: editar el
`SKILL.md` de terceros sería modificar su código. En `.rsc/.base-versions.json` la marca de una externa es
`ext:<commit>` y no la versión del CLI, así que solo se vuelve a bajar cuando cambia el commit fijado. `doctor` lee el
lock para no tratar una externa como «skill del usuario»; `uninstall` y `purge` limpian carpeta, enlace y entrada del lock.

**D4.** Las externas entran en el catálogo como cualquier otra: `manifest.json` las lista con `source: "external"`,
`upstream` (`repo@commit corto`) y `license`; cada id va en un dominio de `scripts/lib/domains.js`; un id externo no puede
coincidir con una carpeta de `skills/`. Y entran en los **perfiles de su dominio** (por ejemplo las de interfaz en `ui` y
`full`) mediante el campo `profiles` de su entrada, y en el **suelo del flujo de código** (`CODE_FLOW_FLOOR`) cuando el gate
las nombra: `rsc install` y `rsc update` las descargan igual que copian una propia. Nunca en el suelo por defecto
(`DEFAULT_SKILL_FLOOR`). Esto sustituye al «solo a petición» que proponía la spec original: mandan las decisiones del dueño
del 2026-12-21 («si están ahí es porque las necesito»).

**D5.** Plugins de Claude Code y MCP no pasan por el descargador. Siguen el patrón que ya existe: declarar en
`.claude/settings.json` y avisar con el comando exacto. Conectar un MCP es consentimiento individual (decisión del
2026-11-18, Context7 e Inspo).

**D6.** Subir de versión una externa es un PR humano. `node scripts/external-pin.js <id> <commit>` lista los ficheros de
esa carpeta en ese commit, los baja, calcula los hashes, enseña el diff de contenido respecto al commit anterior y la
licencia de la raíz del repo, y solo entonces reescribe la entrada. Es una herramienta de mantenedor: viaja en el paquete
porque `scripts/` entero viaja, pero nada del instalador la llama.

**D7.** Respuestas del dueño a las preguntas abiertas de la spec: entran **todas** las skills que lista #66, también
`humanizer` y `ego-browser`; una licencia que no se pueda confirmar en el commit fijado se anota en el PR y se para esa
entrada, no el resto; superpowers sale del harness y lo sustituyen las skills de mattpocock (`tdd`, `diagnosing-bugs` y
las que cubran el resto), sin elección de motor en el onboarding. La pregunta de si los plugins de terceros se fijan a un
commit queda sin respuesta explícita: se sigue la recomendación (fijarlos si Claude Code lo admite en
`extraKnownMarketplaces`; si no, aceptar que sigan su rama principal y decirlo en el catálogo).

**D8.** Cierre de la tanda de #66 (2026-12-21). (a) `external-pin` admite `--exclude carpeta,otra`: deja fuera de `files`
carpetas de la skill que no se usan y lo guarda en la entrada (`exclude`) para repetir el mismo corte al subir de commit;
el instalador no lo mira. Hizo falta porque `modern-web-guidance` trae 217 guías que la skill sirve por `npx`
(el paquete npm lleva su propio corpus) y el esquema admite 100 ficheros por skill. (b) Los plugins de terceros
(`OPTIONAL_PLUGINS` en `targets/claude.js`) no van siempre como los mods: se declaran si alguna de sus `withSkills` está
en la instalación, o si el plan los pide por nombre. Claude Code admite fijar un marketplace de GitHub a un commit
(`extraKnownMarketplaces.<m>.source.ref` con el SHA completo, desde la v2.1.324), así que se fijan; los tres llevan el plugin
por ruta relativa dentro de su marketplace, de modo que fijar el marketplace fija también el plugin. Queda así
respondida la pregunta 4 de la spec: se fija, no se sigue la rama. (c) El MCP de Chrome DevTools sigue el patrón de Context7
e Inspo: el harness imprime el comando con la versión exacta y nunca escribe `.mcp.json`; opt-out de máquina
`.no-chrome-devtools`.

## Consecuencias

- Se gana: el catálogo ofrece skills de terceros sin copiar su código ni publicar licencias ajenas; un commit
  reescrito, un CDN alterado o un repo comprometido no cuelan nada porque cada fichero tiene su hash.
- Se gana: ningún cambio en `writeSkill()`, así que valen todos los asistentes y no hay camino de instalación aparte.
- Cuesta: instalar una externa necesita red y GitHub arriba. Sin ellos esa skill se salta con aviso y se reintenta con
  `rsc add <id>`. Una skill de perfil que no se pudo bajar no deja huecos en el resto.
- Cuesta: el hash fija **qué** se instala, no que sea seguro. La barrera real es la revisión humana al fijar o subir el
  commit, que `external-pin` facilita pero no sustituye.
- Cuesta: cada subida de versión es un PR y un diff a leer. Es deliberado: ninguna externa se actualiza sola.
- Protegido por: `tests/external-catalog.test.js` (esquema y reglas del catálogo, y que `npm run validate` lo vigila),
  `tests/external-fetch.test.js` (descargador con red simulada; quitar la comprobación del hash pone un test en rojo),
  `tests/external-install.test.js` (instalar, marca `ext:<commit>`, fallo abierto, `--dry-run`, perfiles y suelo del flujo),
  `tests/external-manifest.test.js` y `tests/domains.test.js` (cada id externo en el manifest y en un dominio),
  `tests/external-lifecycle.test.js` (`doctor`, `uninstall` y `purge`) y `tests/external-pin.test.js` (el script de mantenedor).

## Alternativas descartadas

- **Copiar el código en `skills/`**: obliga a publicar licencias ajenas, a mantener un fork que nadie vigila y a
  mezclar texto de terceros con el propio; además `origin:` y la procedencia dejarían de ser fiables.
- **`git clone` o tarball del repo**: exige `git` o descompresión (dependencia o proceso externo), en Windows falla con
  más frecuencia, baja mucho más de lo que se instala y no permite verificar por fichero lo que queda en disco.
- **Fijar solo el commit, sin hash por fichero**: confía en que el CDN y el repo no cambian el contenido bajo un SHA
  conocido y no detecta un fichero alterado en tránsito. El hash por fichero es barato y cierra esa puerta.
- **Marcar la procedencia en el frontmatter (`origin:`)**: obliga a modificar el `SKILL.md` de terceros, y entonces el
  hash ya no corresponde al original.
- **Solo a petición, nunca por perfil** (propuesta de la spec): descartada por el dueño; las skills que se usan en clase
  tienen que llegar con el perfil de su dominio.
