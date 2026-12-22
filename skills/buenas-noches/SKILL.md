---
name: buenas-noches
description: "Use when the user says buenas noches (good night) or wants Claude to build alone, unattended overnight, an already closed plan and spec: checks first, with the user present, that nothing will need asking, then one subagent per task, one-line reports, a log file and nothing irreversible. NOT writing the spec (that is `to-spec`), NOT running tickets with the user around (that is `implement-spec`), NOT a handoff document (that is `handoff`)."
tags: [unattended, overnight, autonomy, subagents, orchestration]
recommends: [to-spec, to-tickets, implement-spec, tdd, handoff]
profiles: [minimal, core, ui, full]
origin: damiangil
---

# Buenas noches

El usuario tiene un plan y un spec claros y se va a dormir. Claude desarrolla todo por su cuenta, delegando en subagentes y gastando los mínimos tokens posibles en el agente principal.

## Fase 1 · Comprobación antes de que el usuario se vaya (con él delante)

Antes de empezar nada, comprueba que se puede trabajar sin preguntar a nadie. Revisa:

1. **Plan y spec**: existen, están escritos en el repo y no tienen decisiones abiertas ni contradicciones.
2. **Criterio de «hecho»**: está claro cómo se da por bueno el desarrollo.
3. **Tests**: existen los tests (o está definido cuáles hay que escribir) y se sabe qué tienen que pasar con el nuevo desarrollo. Los tests actuales se ejecutan y su estado de partida es conocido.
4. **Entorno**: dependencias, variables de entorno, credenciales, datos y servicios necesarios están disponibles.
5. **Permisos**: nada del plan exige una aprobación que nadie va a poder dar de noche.

Si falta algo, díselo al usuario en una lista corta, del tipo «Antes de irte: desarróllame / decídeme esto», y no arranques hasta que quede resuelto. Si lo que falta es algo que Claude puede hacer ahora con el usuario delante (por ejemplo, escribir los tests de aceptación), propónlo y hazlo primero.

Cuando todo esté en verde, confirma en una línea y arranca.

## Fase 2 · Desarrollo desatendido

- **Delega cada tarea del plan en un subagente**. El agente principal solo orquesta: no lee código ni salidas largas y no resume lo que hacen los subagentes.
- **Comunicación mínima**: cada subagente devuelve una sola línea: `OK <tarea>` o `FALLO <tarea>: <motivo en pocas palabras>`. El agente principal no añade nada más.
- **El detalle va a un fichero, no a la conversación**: cada subagente apunta lo que hizo, las decisiones que tomó y los problemas en un registro del repo (por ejemplo, `NOCHE.md`).
- **Nada es «hecho» sin tests**: una tarea solo es `OK` si pasan sus tests y no se rompe ninguno de los que ya pasaban.
- **Si algo falla**: el subagente lo reintenta un número limitado de veces. Si sigue bloqueado, lo apunta en el registro, lo marca como `FALLO` y se pasa a la siguiente tarea independiente. No se inventan requisitos para desbloquearse.
- **Nada irreversible**: trabaja en una rama y haz commits por tarea. No hagas push a main, despliegues, borrados de datos ni cambios en servicios externos.

## Fase 3 · Por la mañana

Deja al final del registro un resumen breve: tareas OK, tareas con fallo y por qué, tests en verde o en rojo, decisiones que tomaste solo y que el usuario debería revisar. En la conversación, solo una línea que apunte a ese resumen.
