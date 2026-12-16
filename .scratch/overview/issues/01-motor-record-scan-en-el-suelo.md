# 01 — Skill `overview` en el suelo con motor de registro y cobertura

**Qué construir:** la bala trazadora. Existe la skill `overview`, que se instala siempre (suelo), con un motor Node sin dependencias que hace dos cosas:

- **`record`:** en un proyecto con `docs/overview/overview.json`, dada una skill y un scope, escribe un archivo nuevo en `docs/overview/reviews/` con los archivos cubiertos y su blob sha. Según el scope:
  - `pr`: los archivos cambiados frente al merge-base con la rama principal, más los cambios sin commitear;
  - `global`: todos los archivos de las zonas de esa skill.

  Sin `overview.json`, no hace nada.
- **`scan`:** lee la configuración y las revisiones, calcula por zona la cobertura del contenido actual, la antigüedad frente a la cadencia y el color (`green`/`amber`/`red`/`never`) según el diseño, y escribe `.rsc/overview/state.json`. Tiene un modo rápido.

Los dos funcionan por CLI y como módulo. El SKILL.md es mínimo pero válido: frontmatter completo y los modos `scan` y `record` descritos (`start` y `show` se completan en otros tickets). Los evals llevan el mínimo que exige eval-lint.

Lee:
- la spec, en `D:/Usuario/Documents/GitHub/rsc-harness/.scratch/overview/spec.md`;
- el diseño, en `D:/Usuario/Documents/GitHub/rsc-harness/docs/superpowers/specs/2026-11-07-overview-design.md` (está sin commitear en el checkout principal, así que léelo por esa ruta absoluta);
- las notas de cableado, en `C:/Users/Usuario/AppData/Local/Temp/claude/127669ac3ef6ec85/7c777c00-458c-4935-8e4d-25dd540e0ac3/scratchpad/overview-notes/wiring.md`.

**Bloqueado por:** Ninguno — puede empezar de inmediato.

**Estado:** ready-for-agent

- [ ] `record` escribe un archivo por revisión con nombre único; si dos ramas registran por separado y se mergean, no hay conflicto de git.
- [ ] Un archivo modificado tras la revisión deja de contar como cubierto.
- [ ] Test con repo git temporal y dos ramas, una con revisión de seguridad y otra sin ella: tras un merge normal y tras un squash merge, los archivos de la rama revisada salen cubiertos y los nuevos de la otra salen pendientes.
- [ ] Una zona sin revisiones sale `never`; una zona intacta con revisión vieja no pasa de `amber`; una zona con archivos nuevos sin cubrir sale `red`.
- [ ] Los nombres de skill se validan con `^[a-z0-9:_-]+$`, git se invoca sin shell, y `.env*` y los ficheros ignorados quedan fuera de `files`.
- [ ] `overview` se añade a `DEFAULT_SKILL_FLOOR` con todo lo que eso arrastra (tests, recuentos y docs que listan el suelo), igual que se hizo con `no-me-rayes`.
- [ ] `npm run manifest`, `npm run validate`, `npm test` y `bash scripts/eval-lint.sh` en verde.
