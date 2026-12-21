---
name: implement
description: "Implements a piece of work from a spec or a set of tickets."
tags: ["implementation", "spec", "tickets"]
profiles: [core, ui, full]
origin: damiangil
upstream: "mattpocock/skills (MIT)"
---


Implementa el trabajo descrito por el usuario en la spec o los tickets.

Usa TDD (la skill `tdd`) donde sea posible, en las costuras (seams) acordadas de antemano.

- El rojo tiene que venir de la aserción. En TS/ESM, un import a un módulo que no existe falla al cargar y no prueba nada: crea antes el módulo con un stub (`export function total() { return 0 }`).
- Nunca debilites, borres ni te saltes un test para llegar a verde. Si el test está mal, dilo y pregunta.

Ejecuta el typechecking con regularidad, archivos de test sueltos con regularidad, y la suite de tests completa una vez al final.

Antes de decir que está hecho, ejecuta las comprobaciones (tests, typecheck, lint, lo que pida el repo) y enseña su salida. «Debería funcionar» o «el test pasaba antes» no son una comprobación: si no has visto la salida, no está hecho.

Si el trabajo cambia algo visible, no está hecho hasta que lo hayas mirado: adjunta una captura del entorno donde el usuario lo va a probar. Si no puedes abrirlo, dilo y no lo des por terminado.

Al terminar, usa /code-review para revisar el trabajo.

Si el trabajo sale de un issue, no lo cierres al acabar el código: se cierra cuando el cambio llega a la rama principal (regla completa en `pr`, «Cuándo se cierra un issue»).

Commitea tu trabajo en la rama actual. Si es `main`/`master` y nadie te ha pedido trabajar ahí, pregunta antes del primer commit: ¿rama o directo en main? Nunca abras una rama por tu cuenta.
