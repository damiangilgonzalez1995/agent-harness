---
name: code-review
description: "Reviews changes from a fixed point (commit, branch, tag, or merge-base) along two axes — Standards (does the code follow the repo's documented coding standards?) and Spec (does the code match what the source issue/PRD asked for?). Runs both reviews in parallel sub-agents and reports them side by side. Use when the user wants to review a branch, a PR, work in progress, or asks to \\"review from X\\"."
tags: ["code-review", "standards", "spec-compliance"]
profiles: [core, ui, full]
origin: damiangil
upstream: "mattpocock/skills (MIT)"
---

Revisión en dos ejes del diff entre `HEAD` y un punto fijo que proporciona el usuario:

- **Estándares** — ¿el código se ajusta a los estándares de codificación documentados de este repo?
- **Spec** — ¿el código implementa fielmente el issue / PRD / spec de origen?

Ambos ejes se ejecutan como **sub-agentes paralelos** para que no contaminen el contexto del otro, y luego esta skill agrega sus hallazgos.

El issue tracker debería haberte sido proporcionado. Si falta `docs/agents/issue-tracker.md`, busca el spec de origen en las ubicaciones habituales del proyecto (`docs/`, `specs/`, `.scratch/`) o pregunta al usuario.

## Proceso

### 1. Fijar el punto fijo

Lo que diga el usuario es el punto fijo — un SHA de commit, nombre de rama, tag, `main`, `HEAD~5`, etc. Si no especifica ninguno, pregúntalo.

Captura el comando de diff una vez: `git diff <punto-fijo>...HEAD` (tres puntos, para que la comparación sea contra el merge-base). Anota también la lista de commits vía `git log <punto-fijo>..HEAD --oneline`.

Antes de seguir, confirma que el punto fijo resuelve (`git rev-parse <punto-fijo>`) y que el diff no está vacío. Una ref inválida o un diff vacío debe fallar aquí — no dentro de dos sub-agentes paralelos.

### 2. Identificar la fuente del spec

Busca el spec de origen, en este orden:

1. Referencias a issues en los mensajes de commit (`#123`, `Closes #45`, `!67` de GitLab, etc.) — recupéralas vía el flujo de `docs/agents/issue-tracker.md`.
2. Una ruta que el usuario haya pasado como argumento.
3. Un archivo PRD/spec bajo `docs/`, `specs/` o `.scratch/` que coincida con el nombre de la rama o la feature.
4. Si no encuentras nada, pregunta al usuario dónde está el spec. Si dice que no hay, el sub-agente de **Spec** se salta y reporta "no hay spec disponible".

Pasa al sub-agente la spec **más cada cambio de alcance que un humano aprobó después**. Sin esos cambios, una revisión legítima del alcance parece un hueco de la spec y sale un falso positivo con mucha seguridad.

### 3. Identificar las fuentes de estándares

Cualquier cosa en el repo que documente cómo debe escribirse el código, como `CODING_STANDARDS.md` o `CONTRIBUTING.md`. Mira también `CLAUDE.md` o `AGENTS.md` y lo que enlacen.

Si no encuentras ninguna, **no lo calles**: el eje de Estándares solo tendrá el smell baseline, y el reporte final debe decirlo en su primera línea ("Estándares: el repo no documenta estándares; solo se revisó el smell baseline"). Ofrece generar un `CODING_STANDARDS.md` inicial a partir de las convenciones que se observan en el repo (nombres, estructura, manejo de errores, tests). No lo escribas sin un sí del usuario.

Además de lo que el repo documente, el eje de Estándares siempre lleva el **smell baseline** de abajo — un conjunto fijo de code smells de Fowler (_Refactoring_, cap. 3) que aplica incluso cuando el repo no documenta nada. Dos reglas lo condicionan:

- **El repo manda.** Un estándar documentado del repo siempre gana; donde el repo avale algo que el baseline marcaría, suprime el smell.
- **Siempre es un juicio.** Cada smell es una heurística etiquetada ("posible Feature Envy"), nunca una violación dura — y, como cualquier estándar aquí, sáltate lo que el tooling ya imponga.

Cada smell se lee *qué es* → *cómo arreglarlo*; contrástalo con el diff:

- **Nombre misterioso (Mysterious Name)** — una función, variable o tipo cuyo nombre no revela qué hace o qué guarda. → renómbralo; si no sale un nombre honesto, el diseño está turbio.
- **Código duplicado (Duplicated Code)** — la misma forma de lógica aparece en más de un hunk o archivo del cambio. → extrae la forma compartida, llámala desde ambos.
- **Feature Envy** — un método que hurga en los datos de otro objeto más que en los suyos. → mueve el método a los datos que envidia.
- **Grupos de datos (Data Clumps)** — los mismos pocos campos o params viajan siempre juntos (un tipo que quiere nacer). → agrúpalos en un solo tipo, pasa ese.
- **Obsesión por primitivos (Primitive Obsession)** — un primitivo o string que hace de concepto de dominio que merece su propio tipo. → dale al concepto su propio tipo pequeño.
- **Switches repetidos (Repeated Switches)** — el mismo `switch`/cascada de `if` sobre el mismo tipo se repite por el cambio. → reemplázalo con polimorfismo, o un mapa que ambos sitios compartan.
- **Cirugía de escopeta (Shotgun Surgery)** — un cambio lógico obliga a ediciones dispersas en muchos archivos del diff. → reúne lo que cambia junto en un solo módulo.
- **Cambio divergente (Divergent Change)** — un archivo o módulo se edita por varias razones no relacionadas. → divídelo para que cada módulo cambie por una sola razón.
- **Generalidad especulativa (Speculative Generality)** — abstracción, parámetros o hooks añadidos para necesidades que el spec no tiene. → bórralo; vuelve a hacerlo inline hasta que aparezca una necesidad real.
- **Cadenas de mensajes (Message Chains)** — navegación larga `a.b().c().d()` de la que el llamante no debería depender. → oculta el recorrido tras un método del primer objeto.
- **Intermediario (Middle Man)** — una clase o función que casi solo delega hacia adelante. → córtala, llama al objetivo real directamente.
- **Herencia rechazada (Refused Bequest)** — una subclase o implementador que ignora o sobrescribe casi todo lo que hereda. → suelta la herencia, usa composición.

### Baseline de seguridad y de front

Cuando el diff toca una ruta, un endpoint, una tabla, un secreto, una sesión o un componente, el eje de Estándares lleva además este baseline. Es un juicio, no una violación dura, y un estándar documentado del repo lo supera. Pégalo completo en el prompt del sub-agente, que no tiene otro acceso a él:

- **Seguridad** (los 10 puntos de `secure-coding`, `references/pre-publish.md`). Una ruta nueva sin rate limit o sin validación en el servidor es un hallazgo `should-fix`, no un nit. Un secreto en el repo o con el prefijo público del framework es `blocker`. Mira también: tabla nueva sin RLS, CORS con `*` y credenciales, hash débil, sesión que no vence, consulta SQL construida a mano.
- **Front** (`react` y `nextjs`). Estado copiado desde props o derivado guardado en `useState`, `useEffect` que calcula en vez de sincronizar, dependencias que faltan, valores no deterministas en el primer render (`Date.now()`, `Math.random()`, `window`) que rompen la hidratación, `"use client"` demasiado arriba y secretos importados desde un componente de cliente.

Si el diff no toca nada de esto, no lo añadas.

### Regla del 80 %

Vale para los dos ejes. Pégala en ambos encargos:

- Si no estás al menos un 80 % seguro de que un hallazgo es real, rastrea el valor por el código o márcalo `question`.
- Sin `file:line` y sin escenario de fallo concreto (entrada → resultado incorrecto) es pregunta, no defecto.
- Descarta: comprobaciones que ya hace el llamante, lo que impone el framework, código tras un flag apagado (como mucho `nit`), exigir nivel producción a tests o a código generado, y el estilo que impone el linter.
- Gradúa por alcance × alcanzabilidad: a cuánta gente o datos afecta, y si una entrada real llega ahí. No infles la severidad.
- Cero hallazgos es un resultado válido.

### 4. Lanzar ambos sub-agentes en paralelo

Envía un único mensaje con dos llamadas a la herramienta `Agent`. Usa el subagente `general-purpose` para ambos.

**Contexto limpio.** Cada sub-agente recibe solo: el diff y la lista de commits, el SHA revisado (`git rev-parse HEAD`), la spec o los estándares, y el comando que corre los tests. **No** le pases la conversación ni tu borrador de veredicto: quien busca confirmación la encuentra. Pídele que lea el fichero entero de cada hunk, no solo el hunk, y que termine con la lista de lo que atacó. «Nada encontrado» sin decir dónde miró no vale.

**Formato de salida, en ambos encargos.** Cada sub-agente termina con un bloque ` ```json findings `: una lista de objetos con `lens` (`standards` o `spec`), `severity` (`blocker`|`should-fix`|`nit`|`question`), `file`, `line`, `claim`, `failure_scenario`, `evidence` y `criterion` (el id del criterio de la spec, o vacío). Sin ese bloque el paso 5 no puede consolidar.

**Prompt del sub-agente de Estándares** — incluye:

- El comando de diff completo y la lista de commits.
- La lista de archivos-fuente de estándares que encontraste en el paso 3, **más el smell baseline del paso 3 pegado completo, y el baseline de seguridad y de front cuando aplique** — el sub-agente no tiene otro acceso a él.
- El encargo: "Reporta — por archivo/hunk donde proceda — (a) cada lugar donde el diff viola un estándar documentado: cita el estándar (archivo + la regla); y (b) cualquier smell del baseline que detectes: nómbralo y cita el hunk. Distingue violaciones duras de juicios — las infracciones de estándar documentado pueden ser duras, pero los smells del baseline son siempre juicios, y un estándar documentado del repo prevalece sobre el baseline. Sáltate lo que el tooling imponga. Aplica la regla del 80 %. Termina con la lista de lo que atacaste y el bloque `json findings`. Menos de 400 palabras."

**Prompt del sub-agente de Spec** — incluye:

- El comando de diff y la lista de commits.
- La ruta o el contenido recuperado del spec.
- El encargo: "Reporta: (a) requisitos que el spec pedía y que faltan o están parciales; (b) comportamiento en el diff que no se pidió (scope creep); (c) requisitos que parecen implementados pero cuya implementación parece incorrecta; (d) por cada criterio de aceptación, su evidencia concreta: un test que fallaría sin el cambio o una salida observable. Sin evidencia, el criterio queda «no verificado»; «lo he leído en el código» no es evidencia; (e) tests o comportamiento que ningún criterio pidió. Una exclusión aprobada a propósito no es hallazgo; (f) si los tests del diff ejercitan la rama nueva y fallarían sin el cambio: señala aserciones sobre mocks, tests de solo camino feliz y aserciones borradas o debilitadas. Cita el id del criterio (`CA-3`, como numera `to-spec`) en el campo `criterion`. Aplica la regla del 80 %. Termina con la lista de lo que atacaste y el bloque `json findings`. Menos de 400 palabras."

Si falta el spec, sáltate el sub-agente de Spec y anótalo en el reporte final. Si faltan las fuentes de estándares, lanza igual el de Estándares con el baseline, y anótalo también junto con la oferta del `CODING_STANDARDS.md`.

### 5. Verificar los graves antes de presentarlos

Un sub-agente que busca problemas puede exagerar uno. Antes de agregar, **dentro de cada eje
por separado** (nunca mezclando Estándares con Spec):

1. **Agrupar.** Cada reporte trae su bloque ` ```json findings ` (esquema en el paso 4). Guarda
   cada reporte y ejecuta `npx @damiangilgonzalez/agent-harness review consolidate <reporte>`. Junta los
   duplicados y baja a pregunta un blocker o should-fix sin `file:line` o sin escenario de fallo.
2. **Verificar.** Cada hallazgo que marque `verify` va al agente **`finding-verifier`** (si el
   proyecto no lo tiene, a un `general-purpose` con esa misma postura): contexto limpio, parte de que
   el hallazgo es falso y devuelve **CONFIRMED** (con la prueba), **REFUTED** (cita lo que lo hace
   imposible) o **UNPROVEN** (pasa a pregunta). Solo CONFIRMED se presenta como grave.

Di la cuenta con honestidad ("7 reportados → 5 únicos → 2 confirmados") y lista lo refutado y por qué.

### 6. Agregar

Presenta los dos reportes bajo los encabezados `## Estándares` y `## Spec`, verbatim o ligeramente limpiados. **No** fusiones ni reordenes los hallazgos — los dos ejes son deliberadamente separados (ver _Por qué dos ejes_).

Termina con un resumen de una línea: total de hallazgos por eje, y el peor problema _dentro de cada eje_ (si lo hay). No elijas un único ganador entre ejes — eso es el reordenamiento que la separación existe para evitar.

Cierra con **un único veredicto**:

- **APPROVE** — ningún hallazgo que bloquee. Siguiente paso: `pr`.
- **APPROVE WITH NITS** — solo `nit` o `question`. Se puede abrir el PR y arreglarlos después.
- **CHANGES REQUESTED** — al menos un blocker CONFIRMED por `finding-verifier` e introducido por este diff.

Solo bloquea lo CONFIRMED que causó este cambio. Lo que ya estaba antes es real, pero se anota aparte, bajo «Preexistente», y no bloquea. El veredicto no mezcla los ejes: sigue mostrando cada uno por separado.

## Por qué dos ejes

Un cambio puede pasar un eje y fallar el otro:

- Código que sigue todos los estándares pero implementa lo equivocado → **Estándares pasa, Spec falla.**
- Código que hace exactamente lo que pedía el issue pero rompe las convenciones del proyecto → **Spec pasa, Estándares falla.**

Reportarlos por separado evita que un eje enmascare al otro.
