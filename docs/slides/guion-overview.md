# Guion: `overview`, el estado de tu proyecto de un vistazo

**Duración estimada:** 20-25 minutos
**Audiencia:** gente que trabaja con agentes de IA, técnica o no
**Objetivo:** que entiendan para qué sirve `overview`, por qué existe, cómo funciona por dentro y qué flujo sigue, sin leer código

**Estilo visual para todas las figuras (pásalo a Claude Design):**
- Fondo claro, colores suaves (verde salvia, ámbar miel, rojo coral, gris piedra). Nada de pantalla de bolsa ni fondo negro.
- Personajes recurrentes:
  - **Ana**, la persona del equipo: ilustración amable, con portátil, gesto expresivo según la escena.
  - **El agente**: un robot pequeño y redondeado, con una pantalla por cara que cambia de expresión (curioso, concentrado, alerta).
  - **El proyecto**: una casa o un edificio por plantas, donde cada habitación es una zona (seguridad, base de datos, pantallas…).
- Los papeles que se guardan se dibujan como **fichas o tarjetas** con una huella dactilar (la «huella del contenido»).
- Flechas con etiqueta de lo que viaja por ellas. Lo que es automático, con un pequeño rayo; lo que decide la persona, con una mano.

---

## Slide 1 — Portada

**Título:** ¿Qué falta por revisar?
**Subtítulo:** `overview`: el estado de tu proyecto, de un vistazo y sin mentiras

**Figura:** Ana y el agente delante de un plano de su proyecto dibujado como una casa vista en corte. Cada habitación tiene un color: varias en verde, una en ámbar, una en rojo con un pequeño parpadeo, una gris con borde discontinuo. El agente señala la habitación roja con una linterna. Sin texto dentro de la figura.

---

## Slide 2 — El problema: lo revisado se queda viejo sin avisar

**Título:** Revisaste la seguridad en marzo. ¿Sigue revisada?

**Puntos:**
- Entra código nuevo cada día: endpoints, tablas, pantallas
- Las revisiones (seguridad, base de datos, documentación) se hacen una vez… y se olvidan
- Nadie nota que lo revisado ya no es lo que hay hoy
- El agujero aparece cuando ya es tarde

**Figura:** Una línea de tiempo horizontal. A la izquierda, un sello verde «Seguridad revisada ✓» pegado sobre tres archivos. Avanzando hacia la derecha, van llegando archivos nuevos (con chispas de «recién hecho») y uno de los revisados cambia de forma. El sello verde sigue ahí, sonriendo, pero ya solo tapa la mitad. Ana mira el sello tranquila; detrás de ella, una grieta en la pared.

**Nota del presentador:** «El peor estado no es "sin revisar". Es "creo que está revisado". Eso es lo que esta skill evita.»

---

## Slide 3 — El segundo problema: las preguntas de senior

**Título:** Lo que solo echas de menos cuando ya es tarde

**Puntos:**
- ¿Cada cliente ve solo sus datos?
- ¿Qué pasa si recargas a mitad de un pago?
- ¿Las sesiones caducan?
- ¿Se valida en el servidor o solo en el navegador?
- ¿Quién nos da las credenciales de la base de datos?

**Figura:** Ana empezando a construir una casa con ladrillos. Alrededor flotan bocadillos con interrogantes, transparentes, como fantasmas: «¿multitenant?», «¿CORS?», «¿quién paga el servidor?». Al fondo, la misma casa meses después con un andamio de reparaciones y Ana con cara de «ojalá lo hubiera preguntado antes».

**Nota del presentador:** «Un senior se hace estas preguntas el primer día. `overview` te las hace a ti.»

---

## Slide 4 — Para qué sirve, en una frase

**Título:** Un mapa del proyecto que te dice dónde mirar

**Texto grande:** «Qué zonas de tu proyecto piden revisión, con qué skill, y cuánto de lo revisado sigue siendo lo que hay hoy.»

**Tres cosas que te da:**
1. 🧭 **Al empezar:** las preguntas que hay que responder antes de construir
2. 📝 **Mientras trabajas:** apunta solo cada revisión que lanzas
3. 🚦 **Cuando lo pides:** un semáforo por zona y un panel para verlo

**Figura:** Tres viñetas de cómic en fila, mismo personaje en cada una:
- Viñeta 1: Ana y el agente sentados con una lista de preguntas, el agente con lápiz detrás de la oreja.
- Viñeta 2: Ana trabajando; detrás, el agente actuando como notario, poniendo un sello con huella en cada ficha que pasa.
- Viñeta 3: Ana mirando un panel con cuadrados de colores, el agente señalando uno rojo.

---

## Slide 5 — Cómo se divide el proyecto: las zonas

**Título:** Tu proyecto, por habitaciones

**Puntos:**
- El proyecto se reparte en **zonas**: endpoints, pantallas, base de datos, seguridad, secretos, documentación, pruebas, dependencias, IA, despliegue…
- Cada zona sabe **qué archivos son suyos**, **qué skill la revisa** y **cada cuánto** toca revisarla
- Las que no aplican se esconden (sin base de datos, no hay zona de base de datos)

**Figura:** La casa en corte, ahora grande y con etiquetas. Cada habitación es una zona con su icono:
- 🔌 Endpoints (un enchufe)
- 🖼️ Pantallas (un marco)
- 🗄️ Base de datos (un archivador)
- 🔒 Seguridad (una puerta blindada)
- 🔑 Secretos (una caja fuerte)
- 📚 Documentación (una estantería)
- 🧪 Pruebas (un laboratorio)
- 🤖 IA (un pequeño cerebro)

En la puerta de cada habitación, un cartelito: «La revisa: `security-scan` · cada 30 días». Una habitación vacía y tachada en el sótano: «IA — oculta: este proyecto no usa modelos».

**Nota del presentador:** «No hace falta configurarlo a mano: al arrancar, el agente mira tu proyecto y siembra las zonas que tienen sentido.»

---

## Slide 6 — La idea clave: la huella del contenido

**Título:** No importa *cuándo* revisaste. Importa *qué* revisaste.

**Puntos:**
- Cada revisión guarda una **huella** de cada archivo tal y como estaba
- Si el archivo cambia, la huella ya no coincide → **deja de contar como revisado**
- Da igual si la revisión fue ayer: si el archivo cambió, vuelve a pedir revisión
- Y al revés: una revisión antigua sobre un archivo que nadie ha tocado sigue valiendo

**Figura:** Dos escenas lado a lado.
- Izquierda: una ficha de revisión con la huella dactilar azul; al lado, el archivo con la misma huella. Una lupa encima y un check verde: «coincide».
- Derecha: la misma ficha, pero el archivo tiene una huella distinta (naranja) porque alguien le ha añadido líneas (se ve un lápiz). La lupa muestra una cruz: «ya no es lo que se revisó».

Debajo, una frase pequeña: «La huella es el *hash* de git del contenido del archivo (el blob sha, 40 caracteres)».

**Nota del presentador:** «Esto es lo que impide la falsa sensación de seguridad. Un sello no vale para siempre: vale para un contenido concreto.»

---

## Slide 7 — El flujo completo, de principio a fin

**Título:** Cuatro momentos

**Figura:** Un camino en forma de bucle (como un circuito de juego de mesa) con cuatro paradas grandes:

1. **🏁 Arrancar** (`start`) — Ana y el agente con una lista de preguntas; sale una carpeta `docs/overview/` con un documento dentro.
2. **📝 Revisar** (automático) — Ana lanza `/security-scan`; el agente-notario sella fichas con huella y las deja en un cajón «reviews».
3. **🔍 Escanear** (`scan`) — el agente con una lupa recorre la casa comparando huellas; cada habitación se pinta de su color.
4. **📊 Ver** (`show`) — se abre el panel de cuadrados en el navegador de Ana.

Del paso 4 sale una flecha de vuelta al paso 2: «¿Algo en rojo? Lanza la skill que te recomienda». En el centro del bucle, Ana sigue programando: el circuito gira a su alrededor sin molestarla.

**Nota del presentador:** «Solo el arranque es una conversación larga. Lo demás pasa casi solo.»

---

## Slide 8 — Momento 1: Arrancar (`start`)

**Título:** Antes de construir, cerrar lo que está en el aire

**Qué pedir:** «empezar proyecto», «bájame esto a tierra», o `/overview start`

**Qué hace, en orden:**
1. **Lee** todos los documentos del proyecto (specs, emails, notas)
2. **Comprueba antes de preguntar:** ¿hay credenciales?, ¿conecta la base de datos?, ¿responde la API? (solo lectura, nunca enseña secretos)
3. **Siembra las zonas** según lo que ha encontrado
4. **Cruza el banco de preguntas** de senior con lo que ya sabe
5. **Pregunta por rondas**, máximo 7 por ronda, con su recomendación en cada una
6. **Abre la puerta** de construcción solo cuando lo necesario está decidido

**Figura:** Un embudo vertical. Arriba entran papeles desordenados (PDFs, emails, notas adhesivas, una servilleta con un dibujo). En medio, el agente con gafas de lectura y una lupa, probando llaves en una cerradura (comprobar accesos). Abajo sale una sola carpeta ordenada con una etiqueta `overview.json`. Al lado del embudo, Ana con un bocadillo pequeño respondiendo solo a las preguntas que le llegan en una bandeja numerada (1, 2, 3…).

**Nota del presentador:** «El agente hace el trabajo de leer y comprobar. Tú solo decides. Los hechos no te los pregunta: los averigua.»

---

## Slide 9 — Los siete estados de cada pregunta

**Título:** No es lo mismo «lo dice un documento» que «lo he comprobado»

| Estado | Qué significa | Icono sugerido |
|---|---|---|
| **Comprobado** | El agente lo ha ejecutado y tiene la prueba | ✅ lupa con check |
| **Documentado** | Un documento lo afirma (se cita cuál) | 📄 papel |
| **Contradicción** | Dos fuentes dicen cosas distintas | ⚔️ dos papeles chocando |
| **Propuesta** | Recomendación del agente, pendiente de tu sí | 💡 bombilla |
| **Externo** | Lo tiene que responder otra persona o empresa | 📮 buzón |
| **Abierto** | Lo tienes que decidir tú | ❓ interrogante |
| **Decidido** | Lo has dicho tú, o quien manda lo dejó por escrito | 🤝 apretón de manos |

**Figura:** Un tablero de corcho con siete columnas, una por estado, y tarjetas clavadas con chinchetas de colores. El agente mueve una tarjeta de «Propuesta» a «Decidido» mientras Ana asiente. En la columna «Externo» hay un sobre cerrado con un sello: «mensaje único al cliente».

**Nota del presentador:** «"Tenemos acceso a la base de datos" en un email es Documentado. Hasta que el agente no se conecta, no es Comprobado.»

---

## Slide 10 — La puerta de construcción

**Título:** ¿Ya podemos empezar a programar esta parte?

**Se abre cuando:**
- Los accesos que necesita esa parte están **Comprobados**
- El alcance, los perfiles, el flujo y el stack están **Decididos**
- Lo que depende de terceros tiene responsable, fecha y plan B

**Si no se cumple:** el agente te dice qué falta. La decisión de empezar igualmente es tuya.

**Figura:** Una puerta de jardín con tres candados. Dos están abiertos (verdes, con un check). El tercero sigue cerrado y lleva una etiqueta colgando: «credenciales de producción — las da el cliente, viernes». El agente señala ese candado; Ana tiene la mano en el pomo, dudando, con un pequeño bocadillo: «¿empiezo igual?».

---

## Slide 11 — Momento 2: Revisar (se apunta solo)

**Título:** Tú lanzas la revisión. `overview` toma nota.

**Puntos:**
- Lanzas una skill de revisión como siempre: `/security-scan`, `/code-review`…
- Un **hook** (un vigilante que salta solo) mira si esa skill revisa alguna zona: lo dice `overview.json` (los `reviewSkills` de cada zona), no una lista fija
- Salta **al lanzar** la skill, no cuando termina
- Guarda una **ficha** con: qué skill, cuándo, en qué rama y commit, qué zonas y la huella de cada archivo que cubrió
- **Una ficha por revisión**, cada una en su propio archivo: `docs/overview/reviews/<fecha>-<skill>-<commit>.json`
- El hook es un script de Node, **sin IA**: no lanza agentes, no escribe en el chat y, si falla, se calla
- Las skills de revisión no saben que `overview` existe: él las observa desde fuera y no guarda su informe, solo la ficha

**Figura:** Una cadena de montaje simpática:
1. Ana pulsa un botón grande que dice `/security-scan`.
2. Un pequeño vigilante con gorra (el hook) levanta la vista al oír el botón.
3. El agente-notario toma una tarjeta en blanco, escribe «security-scan · 10 nov · rama feat/pedidos» y le estampa varias huellas, una por archivo.
4. La tarjeta cae en un cajón archivador etiquetado `docs/overview/reviews/`.

Al lado, en pequeño: «Si escribes `/security-scan` en el chat, también lo pilla».

**Nota del presentador:** «Nadie tiene que acordarse de apuntar nada. Si dependiera de apuntarlo a mano, en dos semanas estaría desactualizado.»

---

## Slide 12 — ¿Qué archivos cuenta cada revisión?

**Título:** Revisión de rama o revisión de todo

| Si estás… | Cuenta como… | Qué archivos entran |
|---|---|---|
| En una rama de trabajo, o hay una PR | Revisión **de PR** | Solo los que cambiaste frente a la rama principal |
| En la rama principal, o lo pides | Revisión **global** | Todos los archivos de las zonas de esa skill |

**Nunca entran:** los `.env`, lo ignorado por git, ni las propias fichas de `overview`.

**De dónde sale la lista de cada zona:** de los patrones de archivos (`paths`) de esa zona en `overview.json`. En una PR, «cambiados» son los del diff frente al punto donde la rama salió de la principal, más lo que aún no está en un commit.

**Figura:** Dos lupas. La pequeña enfoca solo tres archivos resaltados dentro de una carpeta (los cambiados en la rama), con una etiqueta «PR #41». La grande cubre la casa entera, con etiqueta «global». Debajo, una papelera con un candado donde está un archivo `.env`: «esto nunca se fotografía».

---

## Slide 13 — Varias ramas a la vez, sin líos

**Título:** Dos personas, dos ramas, cero conflictos

**Puntos:**
- Rama A pasa seguridad; rama B no
- Al juntarlas en la principal: los archivos de A salen **cubiertos**, los nuevos de B salen **pendientes**
- Como cada revisión es su propia ficha, **nunca chocan** al mergear
- Aunque se aplasten los commits (squash), la huella del contenido sigue valiendo

**Figura:** Dos ríos (las ramas) que bajan y se juntan en uno (la principal). En el río A navega una barca con fichas selladas en verde. En el río B, una barca con archivos nuevos sin sello. En la desembocadura, el agente con la lupa los clasifica: los de A a un muelle verde, los de B a uno rojo con un cartel «pendiente de `security-scan`». No hay ninguna colisión entre barcas.

**Nota del presentador:** «Esto era el punto delicado: que una rama no herede el "revisado" de otra.»

---

## Slide 14 — Momento 3: Escanear (`scan`)

**Título:** El agente recorre la casa con la lupa

**Qué pedir:** «estado del proyecto», «qué falta por revisar», o `/overview scan`

**Qué hace:**
1. **Un script** (sin IA) compara, zona por zona, la huella de hoy de cada archivo con las fichas guardadas
2. El mismo script busca lo que pesa: **endpoints nuevos**, **tablas o migraciones**, **archivos de login o permisos** sin revisar
3. El agente lanza un **ayudante de solo lectura** (un subagente) que mira lo que los patrones no ven: ¿la documentación cuadra con el código?, ¿se cumplen las comprobaciones de senior? Recibe `overview.json` y devuelve solo un JSON con lo que ha visto; el agente principal lo apunta y vuelve a escanear
4. El agente te lo cuenta: **primero los fallos**, luego qué zonas piden revisión y con qué skill

El ayudante solo sale en el escaneo completo; el rápido del arranque de sesión no lo usa.

**Figura:** Una máquina de comparar huellas (el script) recorriendo la casa por plantas, dejando un color en cada puerta. Detrás, un segundo robot más pequeño con gafas y un libro (el ayudante) comparando el manual de instrucciones (README) con lo que hay realmente en una habitación; en una página tiene un post-it: «el README dice `npm run dev`, pero no existe».

**Nota del presentador:** «Primero lo que está roto, después lo que falta revisar. Nunca dice "todo verde" si hay un fallo abierto.»

---

## Slide 15 — El semáforo: qué significa cada color

**Título:** Dos preguntas por zona: ¿está revisado? ¿hay fallos?

| Color | Cuándo | Ejemplo |
|---|---|---|
| 🟢 **Verde** | Casi todo revisado con el contenido de hoy, dentro de plazo y sin fallos | Pantallas: revisadas hace 10 días, nadie las ha tocado |
| 🟡 **Ámbar** | Falta algo de revisión, la revisión caducó, o la documentación no cuadra | Cambió un CSS, o pasaron 40 días con cadencia de 30 |
| 🔴 **Rojo** | Una comprobación falla, o hay algo de peso sin revisar | Un endpoint nuevo sin `security-scan`, una tabla nueva sin revisar |
| ⚪ **Gris discontinuo** | Esa zona no se ha revisado nunca | Pruebas: nadie ha pasado `code-review` todavía |

**Regla de oro:** el tiempo solo no te pone en rojo. **Lo que cambia sin revisar, sí.**

**Figura:** Cuatro habitaciones de la casa, cada una con su luz:
- Verde: habitación ordenada, una planta, el sello con huella brillando.
- Ámbar: habitación casi ordenada, un calendario en la pared con la hoja pasada, y un cuadro torcido (la doc que no cuadra).
- Rojo: una puerta nueva recién puesta, sin cerradura, con una luz de alarma suave.
- Gris: habitación con sábanas sobre los muebles y telarañas, borde discontinuo.

---

## Slide 16 — Momento 4: Ver (`show`)

**Título:** El panel: un cuadrado por zona

**Qué pedir:** «enséñame el overview», o `/overview show`

**Qué ves:**
- **Arriba, los números clave:** salud global (0-100), fallos abiertos, zonas que piden revisión, archivos sin revisar, preguntas abiertas, última PR cubierta
- **En medio, la cuadrícula:** un cuadrado de color por zona; las más urgentes y grandes ocupan 2×2
- **Abajo, dos gráficas:** la salud frente al código nuevo semana a semana, y las revisiones de este mes por skill
- **Pulsas un cuadrado** y ves su detalle: fallos, archivos sin cubrir, endpoints nuevos, historial y la skill que toca

**Figura:** Una maqueta del panel en una pantalla de portátil, fondo claro:
- Fila de seis tarjetas con números grandes y etiquetas pequeñas.
- Una cuadrícula de cuadrados: uno grande 2×2 en rojo («Endpoints · 3 fallos»), otro grande en ámbar, y el resto pequeños en verde y gris.
- Dos gráficas sencillas debajo (una línea suave y unas barras).
- Ana pulsando el cuadrado rojo; se abre un panel lateral con una lista: «3 endpoints nuevos sin revisar → `security-scan`».

Etiqueta pequeña: «Un solo archivo HTML, generado por un script. Doble clic y se abre, sin instalar nada».

**Nota del presentador:** «Si no queréis abrir el panel, el agente os dice lo mismo en el chat.»

---

## Slide 16 bis — El informe: lo que está mal, contado por un amigo

**Título:** Si no quieres mirar cuadrados, te lo cuentan

**Qué pedir:** «hazme el informe del proyecto»

**Qué ves:** una página para leer de un tirón, con un titular y cuatro apartados:
- **Lo que me preocupa**: los fallos que ya muerden
- **Lo que me escama**: lo que huele raro
- **Lo que está bien hecho**: solo lo comprobado
- **Donde no he mirado**: lo que nadie ha revisado

**Cada hallazgo en tres tiempos:** lo que vi → «esto es lo que va a pasar si…» → «arreglarlo sirve para…», con la skill que lo arregla. Cierra con «Si yo fuera tú, esta semana haría esto».

**Cómo se hace:** el agente rellena una plantilla HTML (`informe.html`) con los datos del escaneo; se guarda en `.rsc/overview/informe.html`.

**Figura:** El agente sentado frente a Ana con una taza, contándole algo con las manos; entre los dos, una hoja con un titular grande y cuatro bloques de colores (coral, ámbar, salvia, gris).

---

## Slide 17 — El aviso al abrir sesión

**Título:** Una línea. Una vez. Solo si hay algo rojo.

**Puntos:**
- Al abrir el agente, `overview` hace un escaneo rápido
- Si alguna zona está en rojo, te lo dice en **una sola línea**, con el comando para verlo
- Si todo va bien, **no dice nada**
- No se repite al continuar la sesión: solo sale cuando la sesión arranca de cero, no al compactar, reanudar ni limpiar
- Lo hace el hook de arranque de sesión, con un tope de unos 800 ms: si tarda más, se calla antes que retrasarte

**Figura:** Ana llegando por la mañana con un café y abriendo el portátil. El agente, en la esquina de la pantalla, levanta un pequeño cartel: «2 zonas en rojo (endpoints, base de datos) — `/overview scan`». En una segunda viñeta, otro día, todo verde: el agente solo saluda con la mano, sin cartel.

---

## Slide 18 — Qué se guarda y dónde

**Título:** Lo que se comparte y lo que se recalcula

**Figura:** Un dibujo de dos cajones, uno al lado del otro:

**Cajón 1 — En git (se comparte con el equipo)** 📦
- `docs/overview/overview.json` — las zonas, las preguntas y sus respuestas, las comprobaciones
- `docs/overview/reviews/` — una ficha por revisión, con sus huellas

**Cajón 2 — En tu ordenador (se recalcula siempre)** 💻
- `.rsc/overview/state.json` — el último escaneo
- `.rsc/overview/history.json` — una foto por semana para las gráficas
- `.rsc/overview/overview.html` — el panel
- `.rsc/overview/informe.html` — el informe

Entre los dos, una flecha con un engranaje: «`scan` lee el cajón 1 y rellena el cajón 2».

**Ilustración:** el cajón 1 con un candado de equipo (varias manitas sobre él); el cajón 2 con una sola mano y un símbolo de reciclar.

**Nota del presentador:** «Lo que vale la pena compartir va en git. Lo que se puede volver a calcular, no.»

---

## Slide 18 bis — Por dentro: quién hace qué

**Título:** Tres vigilantes, un script, un ayudante

| Pieza | Qué es | Cuándo actúa | ¿Usa IA? |
|---|---|---|---|
| Hook de skill | `PostToolUse` sobre la herramienta `Skill` | Cuando el agente lanza una skill | No |
| Hook de mensaje | `UserPromptSubmit` | Cuando escribes `/security-scan` en el chat | No |
| Aviso de arranque | Dentro del hook `SessionStart` | Al abrir una sesión nueva | No |
| Motor (`overview.mjs`) | Script de Node sin dependencias | `record`, `scan`, `render`, `show` | No |
| Ayudante de lectura | Subagente de solo lectura | En cada escaneo completo | Sí |
| Agente principal | La conversación | `start` (sin subagentes), contar el resultado, escribir el informe | Sí |

`overview` es **una sola skill con cinco modos**: `start`, `record`, `scan`, `show` e `informe`.

```mermaid
flowchart LR
    U([Lanzas /security-scan]) --> H1[Hook de mensaje]
    A([El agente usa la skill]) --> H2[Hook de skill]
    H1 --> M[Motor: record]
    H2 --> M
    M --> F[(Ficha en<br/>docs/overview/reviews/)]
    F --> S[Motor: scan]
    S --> V[Ayudante<br/>solo lectura]
    V --> S
    S --> D[Panel HTML]
    S --> I[Informe]
```

**Nota del presentador:** «Todo lo que se repite lo hace un script, que no se equivoca ni cuesta tokens. La IA solo entra donde hay que leer y juzgar.»

---

## Slide 19 — Las comprobaciones de senior

**Título:** La lista que un senior repasa sin pensar

**Ejemplos de seguridad (los 10 puntos, cada mes y antes de lanzar):**
- Límite de intentos en el login
- Claves fuera del código
- Validar en el servidor, no solo en el navegador
- Cada usuario ve solo sus datos
- Contraseñas guardadas con hash
- Sesiones que caducan
- CORS solo con tu dominio

**Cada comprobación tiene:** una **skill** que la revisa y una **prueba** concreta. «Parece que está bien» no cuenta.

**Estados:** sin mirar · pasa (con prueba) · falla (con dónde) · no aplica (con por qué)

**Figura:** Un portapapeles con una lista de casillas. Unas tienen un check verde con un clip que sujeta una foto-prueba («petición repetida → 429»). Una tiene una cruz roja y una nota adhesiva: «/api/pedidos no comprueba de quién es el pedido». El agente sostiene el portapapeles; a su lado, un cartel: «Sin prueba, no hay check».

---

## Slide 20 — Lo que `overview` NO hace

**Título:** Un coordinador, no un revisor

**No hace:**
- ❌ No lanza las revisiones solo: te recomienda la skill y la lanzas tú
- ❌ No sustituye a `security-scan`, `hardening` ni `code-review`: las coordina y las apunta
- ❌ No bloquea merges ni la CI
- ❌ No necesita servidor, base de datos ni instalar nada
- ❌ No guarda los informes de las otras skills: solo la ficha con las huellas

**Figura:** El agente vestido de director de orquesta con una batuta, señalando a varios músicos-robot que son otras skills (uno con un escudo: `security-scan`; otro con unas gafas: `code-review`; otro con un casco: `hardening`). El director no toca ningún instrumento.

---

## Slide 21 — Resumen

**Título:** De la incertidumbre al mapa

**Figura:** El bucle de cuatro paradas del Slide 7, esta vez con los comandos escritos:

```
🏁 Arrancar   → /overview start   (preguntas, comprobaciones, zonas)
📝 Revisar    → automático         (cada skill de revisión deja su ficha)
🔍 Escanear   → /overview scan    (huellas de hoy vs fichas guardadas)
📊 Ver        → /overview show    (el panel de cuadrados)
```

**Texto grande al pie:** «Un sello vale para un contenido, no para siempre.»

---

## Slide 22 — Cómo empezar hoy

**Título:** Tres frases para decirle al agente

1. **Proyecto nuevo o una spec por aterrizar:**
   «Empecemos el proyecto con `overview`»
2. **Proyecto en marcha:**
   «¿Qué falta por revisar?»
3. **Antes de una reunión o de lanzar:**
   «Enséñame el overview»

**Figura:** Tres tarjetas grandes con iconos (una bandera de salida, una lupa, un panel de cuadrados), cada una con la frase escrita en un bocadillo de Ana y el agente respondiendo con un pulgar arriba.

---

## Anexo: diagramas para generar en Claude Design

### Diagrama A — La casa del proyecto (Slides 1 y 5)
«Casa vista en corte, estilo ilustración cálida y plana. Cada habitación es una zona con su icono: enchufe (endpoints), marco (pantallas), archivador (base de datos), puerta blindada (seguridad), caja fuerte (secretos), estantería (documentación), laboratorio (pruebas). Cada puerta con un color suave: verde salvia, ámbar miel, rojo coral, gris con borde discontinuo. Un robot pequeño y redondeado con linterna señala la habitación roja. Una persona con portátil a su lado. Fondo claro.»

### Diagrama B — La huella del contenido (Slide 6)
«Dos escenas lado a lado. Izquierda: una ficha con una huella dactilar azul y un archivo con la misma huella; una lupa encima con un check verde. Derecha: la misma ficha, pero el archivo tiene una huella naranja distinta y un lápiz que lo está editando; la lupa muestra una cruz. Estilo limpio, fondo claro, sin texto dentro salvo 'coincide' y 'cambió'.»

### Diagrama C — El bucle de cuatro momentos (Slides 7 y 21)
«Circuito en bucle tipo juego de mesa con cuatro paradas grandes: bandera de salida (arrancar), sello con huella (revisar), lupa (escanear), panel de cuadrados de colores (ver). Flecha de vuelta de 'ver' a 'revisar'. En el centro, una persona programando tranquila. Un pequeño rayo en las paradas automáticas y una mano en las que decide la persona.»

### Diagrama D — El embudo del arranque (Slide 8)
«Embudo vertical. Arriba caen papeles desordenados: PDF, emails, notas adhesivas, una servilleta. En medio, un robot con gafas de lectura prueba llaves en una cerradura. Abajo sale una carpeta ordenada. A un lado, una persona recibe una bandeja con tarjetas numeradas 1, 2, 3 (las preguntas por rondas).»

### Diagrama E — El notario automático (Slide 11)
«Cadena de montaje simpática en cuatro pasos: persona pulsa un botón grande; un vigilante con gorra levanta la vista; un robot-notario sella una tarjeta con varias huellas; la tarjeta cae en un cajón archivador. Flechas etiquetadas: 'lanza la skill', 'detecta la revisión', 'apunta archivos y huellas', 'guarda la ficha'.»

### Diagrama F — Las dos ramas (Slide 13)
«Dos ríos que se juntan en uno. En el río A, una barca con fichas selladas en verde. En el río B, una barca con archivos nuevos sin sello. En la desembocadura, un robot con lupa los clasifica en un muelle verde y otro rojo con un cartel 'pendiente'. Ninguna colisión. Estilo mapa ilustrado.»

### Diagrama G — El semáforo de habitaciones (Slide 15)
«Cuatro habitaciones en fila. Verde: ordenada, con planta y sello brillante. Ámbar: casi ordenada, calendario con la hoja pasada y un cuadro torcido. Rojo: una puerta nueva sin cerradura con una luz de alarma suave. Gris: muebles con sábanas y telarañas, borde discontinuo.»

### Diagrama H — El panel (Slide 16)
«Portátil con un panel de fondo claro: fila de seis tarjetas con números grandes; debajo, una cuadrícula de cuadrados de colores, uno grande 2×2 en rojo con '3 fallos', otro grande en ámbar, el resto pequeños verdes y grises; abajo, una línea suave y unas barras. Una mano pulsa el cuadrado rojo y se abre un panel lateral con una lista.»

### Diagrama I — Los dos cajones (Slide 18)
«Dos cajones de archivador. El primero, 'En git', con varias manos encima (equipo) y dos carpetas: overview.json y reviews. El segundo, 'En tu ordenador', con una sola mano y un símbolo de reciclar, con tres papeles: estado, historia, panel. Una flecha con engranaje va del primero al segundo.»

### Diagrama J — El director de orquesta (Slide 20)
«Un robot director de orquesta con batuta, sin instrumento. Delante, tres músicos-robot: uno con escudo, otro con gafas, otro con casco. El director señala a uno para que toque. Fondo claro, estilo amable.»
