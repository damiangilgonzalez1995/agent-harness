# ADR-003: el proyecto pasa a llamarse agent-harness

- **Estado**: Aceptada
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
| Comandos (`bin`) | `harness`, `rsc`, `rsc-install` | `agent-harness` y `harness` (los que se documentan); `rsc` y `rsc-install` quedan como alias sin documentar |
| Repo de GitHub | `damiangilgonzalez1995/rsc-harness` | `damiangilgonzalez1995/agent-harness` |
| Web | `damiangilgonzalez1995.github.io/rsc-harness` | `damiangilgonzalez1995.github.io/agent-harness` |

La versión salta a **1.4.0**: es la primera del paquete nuevo. La última del viejo es la 1.3.40.

**D2. Fase 1 (esta decisión, una PR): todo lo que se ve.** README, `docs/` versionado, la web, las skills y sus
referencias, los agentes, los mods, `SECURITY.md`, `THIRD_PARTY_NOTICES.md`, `package.json`, el manifest, los textos de la
CLI y de los hooks que leen la persona o el agente (los rótulos `===== agent-harness … =====`), la animación de arranque,
la comprobación de versión nueva (consulta `@damiangilgonzalez/agent-harness` en npm) y los textos que el instalador escribe
en los proyectos. La portada del README se vuelve a renderizar con el comando nuevo.

**D3. Fase 2 (otra PR, más adelante): lo que vive en los proyectos de los usuarios.** No cambia ahora:

- las carpetas y ficheros de estado: `.rsc/`, `.rsc.json`, `.claude/rsc-bootstrap.mjs`, `.codex/rsc/` y sus hermanos;
- las variables de entorno `RSC_*` y los `.no-*` de opt-out;
- las marcas con las que el instalador reconoce lo suyo: `<!-- rsc-suggest:start -->`, `rsc-memory:managed`,
  `rsc-knowledge:managed`, `# rsc-managed worktree cleanup`, la cabecera `# rsc local state` del `.gitignore`;
- la rama de intercambio `rsc/knowledge`;
- los nombres internos de módulos y funciones (`scripts/rsc.js`, `rscFixes`…).

Cambiar cualquiera de esas cosas sin migración deja huérfanas las instalaciones que ya existen: el instalador dejaría de
reconocer sus propios bloques y los duplicaría. La fase 2 necesita leer el nombre viejo y escribir el nuevo durante un tiempo.

`origin: risco` en el frontmatter de las skills es la atribución al autor original y no se toca en ninguna fase.

## Compatibilidad

- **Comandos.** `rsc` sigue funcionando como alias del mismo `scripts/rsc.js`; quien lo tenga en los dedos no nota nada.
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
- **Renombrar todo de golpe, incluidas `.rsc/` y las marcas.** Rompe las instalaciones existentes sin una migración que
  aún no existe. Se hace en la fase 2, con lectura del nombre viejo.
- **Quitar el alias `rsc`.** No cuesta nada mantenerlo y evita que un comando de una guía vieja deje de funcionar.
