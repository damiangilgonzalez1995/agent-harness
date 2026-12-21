# 1 · Planificar

Todo lo que pasa **antes de escribir código**. Sale una spec y unos tickets, no una idea.

Sigue el método *spec-driven development*: la fuente de verdad es un documento escrito, no un
mensaje de chat. Las fases de bajar a tierra, especificar, aclarar y planificar caen todas aquí.

![Flujo de la fase de planificar](../img/01-planificar.png)

---

## `/overview start` — antes de la primera tarea

Al empezar un proyecto, `/overview start` (o decir «grill to start») mira lo que ya hay y pregunta
por rondas lo que sale caro decidir tarde: pantallas, perfiles y permisos, plataformas, multitenant,
sesiones, secretos y copias de seguridad. Deja en `docs/overview/overview.json` un **roadmap** con
la skill que toca en cada momento; al abrir sesión, el harness avisa cuando un hito se enciende.
`init` lo ofrece al acabar de instalar. Detalle en el
[README](../../README.md#antes-de-empezar-un-proyecto-overview-start).

---

## `claude-project-setup` — una vez por proyecto

Equivale a la **constitución**: los principios que gobiernan el proyecto. Inicializa
`CLAUDE.md`, reglas, comandos y agentes.

Lee una guía privada de Notion del autor, así que no viene en ningún perfil: se instala a mano con
`add`. Sin acceso a esa página, el arranque lo hacen `init` y `harness`.

No se repite en cada tarea. Se hace al abrir el repo y se retoca cuando cambian las
convenciones.

---

## Bajar a tierra: `grilling`, `grill-with-docs` o `wayfinder`

La primera pregunta es si el trabajo **cabe en una sesión** (pequeño) o no (grande). El mapa
completo está en el [índice](README.md#el-mapa-de-implementación).

### `grilling` — trabajo pequeño con la idea aún verde

**Cuándo.** Todavía no sabes bien qué quieres. Tú la lanzas escribiendo `/grill-me`; el agente la
encadena solo por `grilling`.

**Qué hace.** Te interroga sin tregua, ronda a ronda, con su respuesta recomendada en cada pregunta.
Saca la idea; `grill-with-docs` la endurece cuando ya hay plan. Interroga, pero no propone dos o tres
enfoques con pros y contras ni escribe un diseño: eso, si lo necesitas, lo pides tú. En trabajo
pequeño, de aquí se pasa directo a `implement`.

### `grill-with-docs` — lo normal

**Cuándo.** Una idea verde, una pregunta abierta, o un plan entero que nadie ha atacado.

**Qué hace.** Interroga el plan sin tregua y **va escribiendo el glosario** mientras lo hace.
Es `grilling` + `domain-modeling`, y es la que conviene usar por defecto: una sesión de
`grilling` a secas resuelve el plan y se evapora.

> `grill-me` y `domain-modeling` están instaladas pero casi nunca hace falta invocarlas: la primera es
> el atajo que escribes tú para lanzar `grilling`, y la segunda la usa `grill-with-docs`.

### `wayfinder` — solo si no cabe en una sesión

**Cuándo.** El esfuerzo es grande: varios días, varias personas, algo que atraviesa media
aplicación.

**Qué hace.** Convierte el trabajo en un mapa de tickets de **decisión**, no de tareas. Cada
ticket es una pregunta que hay que cerrar, y se resuelven de uno en uno. El tracker son GitHub
Issues.

**Qué viene después.** El trabajo que sale de `wayfinder` se construye con `to-tickets` →
`implement`, ticket a ticket, en vez de con un plan aparte.

```
/wayfinder

Quiero rehacer el sistema de notificaciones.
```

---

## Cerrar un hueco: tres caminos según qué falte

Mientras bajas la idea a tierra aparecen huecos. Una spec con huecos produce código con huecos.
Cuál usar depende de **por qué** está el hueco:

| El hueco es… | Skill |
|---|---|
| Un dato que no sé y está documentado en algún sitio | `research` |
| Algo que no puedo saber yo: lo sabe el cliente, el comercial, producto | `to-questionnaire` |
| Una decisión de diseño que no se resuelve discutiendo, hay que verla | `prototype` |

Los tres **vuelven al interrogatorio** y, al final, a la spec. No son fases sueltas: son maneras
de cerrar un hueco para poder escribir el documento.

### `research`

Investiga contra fuentes primarias y deja el hallazgo como Markdown en el repo, fechado. La
próxima vez que surja la duda, la respuesta ya está.

### `to-questionnaire`

Convierte la decisión en un cuestionario en Markdown para que lo rellene quien sí sabe. Evita el
bloqueo de "esto no lo sé" y su alternativa mala, que es decidirlo tú y descubrir en la demo que
estaba mal.

### `prototype`

Prototipo **desechable** para responder una pregunta concreta de diseño. Si acaba en producción,
no era un prototipo.

---

## Escribir la spec: `to-spec` (trabajo grande)

**Cuándo.** Trabajo grande, y ya está claro qué quieres construir. Antes de tocar código.

**Qué hace.** Convierte la idea en una spec: qué se construye, qué queda fuera, qué
comportamiento se espera y qué decisiones están cerradas. Pasa a limpio lo decidido sin volver a
preguntar. Después viene `to-tickets`.

**Por qué importa.** Una spec escrita es lo que permite revisar después si lo construido es lo
pedido. Sin ella, "está terminado" es una opinión.

```
/to-spec

Los técnicos tienen que poder anotar la solución desde el móvil, con foto,
y que eso cierre la incidencia.
```

**Sale de aquí:** un fichero en el repo, no un mensaje en el chat.

---

## `write-adr` — cada decisión difícil de revertir

**Cuándo.** Aparece una decisión que costaría deshacer: una base de datos, un formato, una
frontera entre módulos, una dependencia.

**Qué hace.** Escribe un ADR en `docs/adr/ADR-NNN-titulo.md`, con el contexto, las alternativas
descartadas y las consecuencias. Si existe `docs/adr/README.md`, sigue su numeración y formato.

**Por qué importa.** Dentro de seis meses nadie recuerda por qué se eligió X. Sin el ADR, la
decisión se vuelve a discutir, o peor, se deshace sin saber el motivo.

---

## `to-tickets` — trocear el trabajo grande

Descompone el trabajo en tickets accionables, cada uno resoluble de una sentada y revisable de un
vistazo. Es lo que evita el PR de cuarenta ficheros.

**Separa lo que se ve de lo que no.** Una tarea que junta endpoint y pantalla se revisa mal:
mezcla criterios de correctitud con criterios de interfaz. Pártela, y deja cerrado el contrato de
la API antes de tocar la pantalla.

---

**Siguiente:** [2 · Implementar](2-implementar.md) · **Índice:** [README](README.md)
