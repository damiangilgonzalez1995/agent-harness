# Guía de las skills de Claude — material para clase

> Documento base para preparar unas diapositivas.
> Público: personas NO técnicas. Objetivo: explicar para qué sirve cada skill y cómo se usan
> juntas, con palabras sencillas y muchos ejemplos.
>
> Cada apartado `##` está pensado como "una diapositiva o grupo de diapositivas".

---

## 1. Antes de empezar: ¿qué es una "skill"?

Una **skill** es una **receta de trabajo** que le damos a la inteligencia artificial (Claude). En
lugar de improvisar, Claude sigue unos pasos probados, igual que un cocinero sigue una receta o un
mecánico un manual.

- Sin skill: le pides algo y hace lo que buenamente entiende.
- Con skill: sigue un método ordenado, pensado por expertos, que da mejores resultados y más
  predecibles.

**En una frase:** una skill convierte a la IA de "ayudante que improvisa" en "profesional que
sigue un método".

---

## 2. La idea más importante: primero DECIDIR, luego CONSTRUIR

El error más común al hacer algo grande es ponerse a construir antes de tener claro **qué** se
quiere y **cómo** se va a hacer. Estas skills separan esas dos fases a propósito:

1. **Decidir**: despejar todas las dudas (qué queremos, cómo se llama cada cosa, qué herramienta
   usar, qué aspecto tendrá...).
2. **Construir**: solo cuando ya no queda nada que decidir, se pone uno a trabajar.

**Analogía:** construir una casa. Primero el arquitecto y los planos (decidir); solo después
llegan los albañiles (construir). Nadie levanta paredes sin planos.

### Y antes de todo: `/overview start`

Al empezar un proyecto, antes incluso de la primera tarea, se lanza **`/overview start`** (o se
dice «grill to start»). Claude pregunta por rondas lo que sale caro decidir tarde: qué pantallas
habrá, qué tipos de usuario y qué puede hacer cada uno, dónde se guardan las contraseñas, cómo se
hacen las copias de seguridad. Al terminar deja una **hoja de ruta**: qué skill toca en cada
momento del proyecto («cuando haya la primera tabla de datos, revisar la seguridad»). Cuando llega
ese momento, Claude lo avisa solo al abrir la sesión.

**Analogía:** la primera visita al arquitecto. Antes de hablar de una habitación concreta, te
pregunta cuánta gente vivirá en la casa, si habrá mascotas y si piensas ampliarla.

---

## 3. Mapa rápido de las skills principales

| Skill | En una frase (sencilla) | Analogía cotidiana |
|---|---|---|
| **`/overview start`** | Al empezar el proyecto, pregunta lo que conviene decidir pronto y deja una hoja de ruta. | La primera visita al arquitecto. |
| **`/grilling`** | Conversa contigo para descubrir qué quieres cuando la idea aún está verde. | Una charla con un arquitecto antes de pedir el plano. |
| **`/grill-with-docs`** | Te hace preguntas difíciles hasta que la idea está clara, y apunta cómo se llama cada cosa. | Un entrevistador exigente que toma notas. |
| **`/wayfinder`** | Planifica algo muy grande dividiéndolo en decisiones que se resuelven de una en una. | Organizar una boda: mil decisiones, se toman poco a poco. |
| **`/research`** | Busca información fiable sobre un tema mientras tú sigues con otra cosa. | Mandar a alguien a la biblioteca a buscar datos. |
| **`/to-spec`** | Coge todo lo hablado y lo pasa a limpio en un documento oficial. | El acta de una reunión. |
| **`/write-adr`** | Deja por escrito cada decisión importante y por qué se tomó. | El libro de actas de la comunidad de vecinos. |
| **`/to-tickets`** | Parte un trabajo grande en tareas pequeñas, marcando cuál depende de cuál. | El plano de obra con el orden de los trabajos. |
| **`/implement`** | Construye un trabajo pequeño, con su prueba primero. | El obrero que hace una reforma pequeña. |
| **`/implement-spec`** | Construye un trabajo grande repartiendo las tareas entre varios ayudantes a la vez. | El jefe de obra que coordina a varias cuadrillas. |
| **`tdd`** | Escribe primero la prueba que falla y después lo que la hace pasar. | Poner el listón antes de saltar. |
| **`diagnosing-bugs`** | Ante un fallo, primero lo reproduce y después busca la causa. | El médico que pide análisis antes de recetar. |
| **`/code-review`** | Revisa el trabajo terminado: ¿está bien hecho? ¿hace lo que se pedía? | Un corrector de exámenes. |
| **`/pr`** | Presenta el trabajo para que alguien decida si entra: qué cambia, la prueba de que funciona y el riesgo. | El parte de obra que firma el cliente. |

---

## 4. Las skills, una a una

### 4.1 `/grill-with-docs` — que la idea toque tierra

**En una frase:** antes de construir nada, te hace todas las preguntas incómodas hasta que tú y
Claude entendéis lo mismo, y va apuntando el vocabulario del proyecto.

**Analogía:** un entrevistador exigente. No te deja salir con "ya veremos": cada respuesta abre
la siguiente pregunta, y al final todo está claro.

**Cuándo se usa:** casi siempre, como primer paso, cuando ya hay un plan que endurecer. Si la idea
aún está muy verde, se empieza con `/grilling`, que solo conversa y no escribe documentos.

**Ejemplo:** "Quiero añadir avisos a mi aplicación." → ¿Qué es un aviso: un email, un mensaje en
el móvil? ¿Quién los recibe? ¿Se pueden desactivar? Al terminar, está claro.

---

### 4.2 `/wayfinder` — planificar algo enorme (con niebla)

**En una frase:** cuando el trabajo es tan grande que no cabe en una sola sesión y encima no ves
el camino, wayfinder dibuja un **mapa** y va resolviendo las dudas una a una hasta que el camino
queda claro.

**La clave:** wayfinder **decide, no construye**. Su trabajo es despejar la niebla.

**Analogía:** un explorador que avanza por un bosque con niebla. No ve el final, pero cada paso
que da despeja un poco más el camino y le deja ver el siguiente.

**Cuándo se usa:** proyectos grandes y confusos, donde ni siquiera tienes claro por dónde empezar.
En lugar de `grill-with-docs`.

**Ejemplo:** "Quiero rehacer todo el sistema de avisos." Esconde muchas decisiones: ¿avisos por
email, por móvil, o los dos? ¿el usuario puede elegir cuáles recibir? ¿qué aspecto tiene la
pantalla de avisos? Wayfinder pone cada duda como una "tarjeta de decisión" y las va resolviendo
de una en una.

---

### 4.3 `/research` — investigar con fuentes fiables

**En una frase:** manda a un ayudante a investigar un tema en **fuentes de confianza**
(documentación oficial, no rumores) mientras tú sigues trabajando, y te trae un resumen con las
fuentes citadas.

**Analogía:** pedirle a un bibliotecario que te busque datos serios mientras tú avanzas con otra
cosa; luego vuelve con la ficha y te dice de dónde sacó cada dato.

**Cuándo se usa:** cuando una decisión depende de un dato que no sabes y hay que buscarlo bien
(no vale "me suena que...").

**Ejemplo:** antes de decidir "¿qué servicio usamos para enviar los avisos al móvil?", research
compara las opciones oficiales, mira precios y limitaciones, y te trae un resumen para que decidas
con datos en la mano.

---

### 4.4 `/to-spec` — pasar a limpio en un documento

**En una frase:** coge **todo lo que ya se ha hablado** y lo convierte en un documento claro que
explica qué se va a hacer y por qué. **No te vuelve a preguntar nada**: solo ordena y resume lo
decidido.

("Spec" es simplemente ese documento: el "documento oficial" de la tarea. Solo se escribe en los
trabajos grandes; los pequeños pasan directamente de las preguntas a `/implement`.)

**Analogía:** el **acta de una reunión**. Todos hablaron; alguien pone por escrito lo acordado
para que quede claro y nadie lo interprete a su manera.

**Ejemplo:** después de decidir cómo serán los avisos, to-spec escribe el documento: "el usuario
podrá activar o desactivar cada tipo de aviso desde su perfil", con la lista completa de lo que
debe hacer y lo que queda fuera.

---

### 4.5 `/write-adr` — apuntar las decisiones importantes

**En una frase:** cada vez que se toma una decisión que costaría mucho deshacer, la deja por
escrito con sus motivos y con las alternativas que se descartaron.

**Analogía:** el libro de actas de una comunidad de vecinos. Dentro de dos años alguien preguntará
"¿por qué pintamos la fachada de este color?", y la respuesta estará escrita.

**Ejemplo:** "Los avisos al móvil se envían con el servicio X y no con Y, porque Y no funciona en
iPhone antiguos."

---

### 4.6 `/to-tickets`, `/implement` e `/implement-spec` — construir

**En una frase:** lo **pequeño** se construye directamente con `/implement`; lo **grande** se
parte primero en tareas con `/to-tickets` y se construye con `/implement-spec`, que reparte las
tareas entre varios ayudantes a la vez.

**Idea importante:** primero se escribe la **prueba** ("el aviso tiene que llegar") y después se
construye lo que la hace pasar. De eso se encarga la skill **`tdd`**. Y si algo se rompe, la skill
**`diagnosing-bugs`** obliga a reproducir el fallo antes de tocar nada: nada de arreglos a ciegas.

**Hecho quiere decir "aquí está la prueba".** Antes de decir que algo funciona, Claude ejecuta las
comprobaciones y enseña lo que salió. "Debería funcionar" no cuenta.

**Analogía:** el plano de obra con el orden de los trabajos. 1) cimientos, 2) paredes (necesita
el paso 1), 3) tejado (necesita el paso 2). Las tareas que no dependen de otras se hacen a la
vez, y el aparejador comprueba cada fase.

---

### 4.7 `/code-review` — revisar antes de dar por terminado

**En una frase:** revisa el trabajo terminado con dos preguntas: **¿está bien hecho?** y **¿hace
lo que pedía el documento?**

**Analogía:** un corrector de exámenes que mira la letra y la ortografía, pero sobre todo si has
contestado a lo que se preguntaba.

**Ejemplo:** el código de los avisos está limpio, pero no deja desactivarlos desde el perfil. La
revisión lo caza, porque el documento lo pedía.

Después, **`/pr`** presenta el trabajo: una historia corta de qué faltaba y por qué cambia, la
prueba de que funciona y lo que podría salir mal al aceptarlo. Una persona lo lee y decide.

---

## 5. Cómo se encadenan: el pipeline

La gracia es que **se usan en cadena**, cada una recoge el trabajo de la anterior:

```
                    /overview start   (una vez, al empezar el proyecto)
                               |
            +------------------+------------------+
            v                                     v
   idea PEQUEÑA (una sesión)              idea GRANDE (varias sesiones)
            |                                     |
            v                                     v
   /grilling (idea verde)                /grill-with-docs  o  /wayfinder
   o /grill-with-docs (hay plan)                  |
            |                                     v
            |                            /to-spec  (+ /write-adr)
            |                                     |
            |                                     v
            |                            /to-tickets  (tareas con orden)
            |                                     |
            v                                     v
       /implement                         /implement-spec  (en paralelo)
       (con tdd)                          (con tdd en cada tarea)
            |                                     |
            +------------------+------------------+
                               v
                 comprobar y enseñar la salida
                               v
                         /code-review      (¿bien hecho? ¿lo pedido?)
                               v
                             /pr           (alguien decide si entra)
```

Si algo se rompe por el camino: **`diagnosing-bugs`** (reproducir primero, arreglar después). Y
un cambio de una sola línea (una errata) se hace sin más, sin pasar por la cadena.

**Regla de oro que comparten todas:** trabajar **de una en una**. Una decisión cada vez, una tarea
cada vez. Nada de hacerlo todo a la vez y liarse.

---

## 6. Ejemplo completo, de principio a fin

Idea inicial: **"Quiero añadir avisos a mi aplicación."** (El proyecto ya pasó por
`/overview start` el primer día.)

1. **`/grill-with-docs`** — Preguntas hasta que está claro:
   - ¿Qué servicio usamos para enviar avisos? → lo mira **`/research`**.
   - ¿El usuario podrá elegir qué avisos recibir? → se decide preguntando.
   - ¿Qué aspecto tiene la pantalla de avisos? → se hace una maqueta rápida con **`/prototype`**.
2. **`/to-spec`** — Con las dudas resueltas, se escribe el documento oficial: qué avisos habrá,
   quién los recibe, qué puede configurar el usuario. La elección del servicio queda en un
   **`/write-adr`**.
3. **`/to-tickets`** — El documento se parte en tareas (guardar preferencias → enviar email →
   pantalla de configuración), cada una con lo que la bloquea.
4. **`/implement-spec`** — Se construyen las tareas, varias a la vez cuando no dependen entre sí,
   cada una con su prueba primero (**`tdd`**). Un email que no llega se investiga con
   **`diagnosing-bugs`**.
5. **Comprobar** — Claude ejecuta las pruebas y enseña la salida.
6. **`/code-review`** — Se revisa que esté bien hecho y que haga lo que decía el documento.
7. **`/pr`** — Se presenta el trabajo y una persona decide si entra.

Resultado: se pasó de una frase difusa a algo construido y comprobado, **sin atascos**, porque
cada paso preparó el terreno al siguiente.

---

## 7. Otras skills de apoyo (más breve)

| Skill | Para qué sirve (sencillo) | Analogía |
|---|---|---|
| **`/prototype`** | Hace una maqueta rápida y tosca para ver si la idea "se siente bien". | Una maqueta de cartón. |
| **`/to-questionnaire`** | Prepara las preguntas para quien sí sabe la respuesta. | El formulario que mandas al cliente. |
| **`/handoff`** | Resume todo para que otra persona (u otra sesión) continúe el trabajo. Opcional. | Pasar el testigo en una carrera de relevos. |
| **`/teach`** | Explica un tema de forma didáctica, paso a paso. | Un profesor particular. |
| **`/muscle-memory`** | Gimnasio de ejercicios de práctica para no perder la forma. | Ir al gimnasio a entrenar. |
| **`/wait-what`** | Para y pide que te lo vuelvan a explicar más claro. | Levantar la mano en clase. |

---

## 8. Resumen: una frase por skill (para una diapositiva final)

- **`/overview start`**: al empezar el proyecto, las preguntas que tocan y la hoja de ruta.
- **`/grilling`**: descubre qué quieres cuando la idea aún está verde.
- **`/grill-with-docs`**: pregunta hasta que la idea está clara.
- **`/wayfinder`**: planifica lo enorme resolviendo dudas una a una.
- **`/research`**: busca datos fiables mientras tú sigues.
- **`/to-spec`**: pasa a limpio lo hablado en un documento.
- **`/write-adr`**: apunta cada decisión importante y su porqué.
- **`/to-tickets` → `/implement-spec`**: parte lo grande en tareas y las construye en paralelo.
- **`/implement`**: construye lo pequeño, con la prueba primero.
- **`tdd`**: la prueba primero. **`diagnosing-bugs`**: reproducir el fallo antes de arreglarlo.
- **`/code-review`**: revisa que esté bien hecho y que sea lo pedido.
- **`/pr`**: presenta el trabajo para que alguien decida si entra.
- Apoyo: **prototype** (maqueta), **to-questionnaire** (preguntar a quien sabe), **handoff**
  (pasa el testigo).

---

## 9. Ideas para montar las diapositivas (opcional)

Un posible guion de slides, una idea por diapositiva:

1. Portada: "Cómo trabaja la IA con un método: las skills".
2. ¿Qué es una skill? (la receta).
3. La idea grande: primero decidir, luego construir (la casa y los planos).
4. Las protagonistas (la tabla del apartado 3).
5–11. Una diapositiva por skill (frase + analogía + ejemplo).
12. El pipeline (el dibujo del apartado 5).
13. Ejemplo completo de los avisos (apartado 6).
14. Skills de apoyo (tabla del apartado 7).
15. Cierre: una frase por skill (apartado 8).

**Consejo para clase:** en cada skill, cuenta primero la analogía cotidiana y solo después el
ejemplo. La analogía "engancha" y el ejemplo "aterriza".
