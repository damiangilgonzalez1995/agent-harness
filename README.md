<div align="center">

**🌐 [Visita la web del proyecto →](https://damiangilgonzalez1995.github.io/agent-harness/)**

![agent-harness: un agente dentro de un arnés de cinco cintas (memoria, herramientas, conocimiento, reglas y método)](docs/img/readme/readme-00-portada.png)

**Tú decides qué construir. agent-harness construye el arnés de tu agente:**
le da el método, la memoria y los reflejos.

[![npm](https://img.shields.io/npm/v/@damiangilgonzalez/agent-harness?color=63d68a&labelColor=12161c&label=npm)](https://www.npmjs.com/package/@damiangilgonzalez/agent-harness)

```bash
npx @damiangilgonzalez/agent-harness@latest onboard
```

</div>

> **Antes se llamaba rsc-harness / `@damiangilgonzalez/harness`.** Si ya lo tienes instalado, actualiza
> con `npx @damiangilgonzalez/agent-harness@latest` desde la raíz del proyecto. Se migra solo: `.rsc/` pasa a
> `.agent-harness/` y `.rsc.json` a `.agent-harness.json`, con todo lo que había dentro, y los hooks siguen
> funcionando. Verás una línea «Migrado .rsc → .agent-harness»; haz commit de los ficheros renombrados.

---

## Qué hay aquí

| Quiero… | Ve a |
|---|---|
| Instalarlo | [1. Instalar](#1-instalar) |
| Actualizarlo, compartirlo con el equipo o arreglarlo | [2. Actualizar y mantener](#2-actualizar-y-mantener) |
| Empezar un proyecto con las preguntas que tocan | [`/overview start`](#antes-de-empezar-un-proyecto-overview-start) |
| Ver cómo es el trabajo de principio a fin, con un ejemplo | [Cómo trabajamos](#cómo-trabajamos-de-principio-a-fin) |
| Entender cómo se trabaja (spec primero, test primero) | [3. La metodología](#3-la-metodología) |
| Diseñar pantallas | [4. Interfaz (UX/UI)](#4-interfaz-uxui) |
| Tener ideas de diseño de webs reales | [Inspo](#antes-de-diseñar-de-dónde-salen-las-ideas-inspo) |
| Saber qué recuerda el agente | [5. La memoria](#5-la-memoria) |
| Las skills que más se usan | [6. Skills útiles](#6-skills-útiles) |
| Limpiar el contexto que ya no es verdad | [`sweep`](#sweep--barrer-el-contexto-que-ya-no-es-verdad) |
| Traer una plantilla de código ya probada (API, agente, login) | [7. Plantillas de código (CopyPasta)](#7-plantillas-de-código-copypasta) |
| Saber qué me exige el AI Act y revisar mi producto | [8. Normativa europea de IA (AI Act)](#8-normativa-europea-de-ia-ai-act) |
| Ver qué deja en mi proyecto | [9. Qué se instala](#9-qué-se-instala) |

---

## Qué es

![El modelo es el cerebro; el harness es todo lo demás: memoria, conocimiento, método, reglas y herramientas](docs/img/readme/readme-01-que-es.png)

El modelo es el cerebro. El harness es todo lo demás.
Si esas piezas se añaden a ratos, sale un harness **Frankenstein**: reglas duplicadas, skills que no
vienen a cuento y hooks antes de tiempo.

![El mismo encargo sin harness y con harness](docs/img/readme/readme-02-antes-despues.png)

Mismo modelo. Distinto resultado.

---

## 1. Instalar

![Instalar: un comando, cuatro preguntas y un plan que apruebas](docs/img/readme/readme-08-instalacion.png)

Cuatro preguntas (nivel técnico, acompañamiento, tipo de proyecto, objetivo) y un plan exacto.
Lee solo la raíz del proyecto y **no escribe nada antes de que aceptes**.

```bash
npx @damiangilgonzalez/agent-harness@latest onboard
```

¿Usas un agente? Pega esto en el chat:

```text
Lee https://github.com/damiangilgonzalez1995/agent-harness y prepara agent-harness para este proyecto.
Hazme las preguntas del onboarding, enséñame el plan exacto y espera a que lo acepte antes de escribir.
```

<details>
<summary>Para agentes: el mismo flujo sin modo interactivo</summary>

Pasa las preguntas a la persona; no inventes ni rellenes sus respuestas. La primera pasada
no escribe nada e imprime un id de plan; solo se repite con `--accept-plan` cuando la persona lo acepta.

```bash
npx @damiangilgonzalez/agent-harness@latest onboard --technical-level mixed --accompaniment L1 \
  --project-kind software --goal "small compound-interest website" \
  --software-scope small --target claude
# Cuando la persona acepte el plan impreso:
npx @damiangilgonzalez/agent-harness@latest onboard --technical-level mixed --accompaniment L1 \
  --project-kind software --goal "small compound-interest website" \
  --software-scope small --target claude --accept-plan PRINTED_SHA256_ID
```

</details>

¿Proyecto nuevo? Al terminar, `init` te ofrece `/overview start`: unas cuantas preguntas antes de la
primera línea de código ([qué pregunta](#antes-de-empezar-un-proyecto-overview-start)).

### Qué perfil elegir

![Cuatro perfiles concéntricos: minimal, core, ui y full](docs/img/readme/readme-10-perfiles.png)

Empiezas pequeño. El resto se carga bajo demanda: el harness te propone una skill cuando la tarea
la pide, con la evidencia que lo justifica.

```bash
agent-harness install --profile minimal   # la base: orient + suggest + bro + unslop + show-me + eli5 + harness + init + teach + tunel-ngrok + hardening + no-me-rayes + overview + sweep + redesign + pr + retro + copypasta + buenas-noches + eval-agentes + presentaciones-web
agent-harness install --profile core      # la base + el método completo + seguridad (security-scan, secure-coding, agent-safety)
agent-harness install --profile ui        # core + todo lo de interfaz
agent-harness install --profile full      # ui + el resto de dominios (110 de las 329); lo demás, con `agent-harness add <id>`
```

---

## 2. Actualizar y mantener

![Un update y todos tus proyectos al día](docs/img/readme/readme-11-actualizar.png)

En un proyecto que ya tiene harness, el mismo comando ofrece *Update this project*.
Respeta lo que quitaste a mano y hace una copia antes de tocar nada.

```bash
npx @damiangilgonzalez/agent-harness@latest
```

### ¿Algo raro?

![¿Algo raro? doctor y repair](docs/img/readme/readme-14-doctor.png)

`doctor` diagnostica; `repair` devuelve el harness a lo declarado. Enseña lo que va a tocar,
guarda una copia y nunca toca las skills que escribiste a mano.

```bash
npx @damiangilgonzalez/agent-harness doctor
npx @damiangilgonzalez/agent-harness@latest repair --dry-run
```

### Compartirlo con el equipo

![Compartir con el equipo: commit, clone y sync a la versión fijada](docs/img/readme/readme-12-equipo.png)

Tres ficheros llevan el harness por git. **Súbelos los tres:**
`.agent-harness.json` (lo que decidió el equipo), `.claude/settings.json` (el cableado) y
`.claude/agent-harness-bootstrap.mjs` (el que detecta, en un clon, que falta lo demás).

Quien clona abre el proyecto y el asistente te lo dice en el primer mensaje: qué falta y el
comando exacto, con la versión fijada (el `catalogVersion` de `.agent-harness.json`). Pregunta; no instala solo.

```bash
npx @damiangilgonzalez/agent-harness@<catalogVersion> sync
```

Nunca `@latest` a escondidas: quien clone dentro de tres meses tendrá lo mismo que tú.
Un `git pull` no escribe nada en tu máquina; `agent-harness doctor` te dice qué ya no cuadra.

> `.claude/agent-harness-bootstrap.mjs` es código que se ejecuta en cada sesión. Revisa los cambios a ese
> fichero como revisarías un workflow de CI.

**Skills propias.** Las que escribe tu equipo viven en el repo y funcionan al clonar.
agent-harness nunca las instala, actualiza ni sobrescribe: su versión es el commit.

### Una rama, una copia de trabajo

![Una rama, una copia de trabajo](docs/img/readme/readme-18-worktrees.png)

Cada rama en su worktree, cortada siempre desde `origin`.

```bash
agent-harness worktrees new avisos
agent-harness worktrees reap --merged --confirm   # borra los ya fusionados, nunca los que tienen cambios
```

---

## 3. La metodología

![Tira cómica: petición, preguntas, test primero y PR](docs/img/readme/readme-03-tira-comica.png)

Pides algo, te pregunta lo que falta, escribe el test primero y te entrega una PR con evidencia.
Son dos ideas encadenadas:

- **Spec primero (SDD, *spec-driven development*).** Antes de tocar código, lo que se quiere queda
  escrito: glosario, spec, decisiones y tickets. La fuente de verdad es lo escrito, no el chat.
- **Test primero (TDD).** Al implementar, el test que falla va antes que el código que lo arregla.
  `implement` lo pide con `tdd` (la skill de mattpocock/skills que se descarga al instalar) donde sea
  posible, en las costuras (seams) que se acuerdan de antemano.

### Cómo trabajamos, de principio a fin

Así es un proyecto con el harness, contado con un ejemplo: quieres una app para que los socios de
un club reserven pista.

1. **Antes de escribir código, preguntas.** Lanzas `/overview start` (o dices «grill to start»).
   El agente lee lo que ya hay y te pregunta por rondas lo que sale caro decidir tarde: qué
   perfiles hay (socio, monitor, administrador), si habrá varios clubes en la misma app, cómo
   duran las sesiones, dónde van los secretos. Al acabar deja un **roadmap**: qué skill toca en
   cada momento del proyecto. [Más abajo, el detalle](#antes-de-empezar-un-proyecto-overview-start).
2. **Pides la primera pieza y el agente elige el camino por el tamaño.** «Que el socio vea las
   pistas libres» cabe en una sesión: `grilling` o `grill-with-docs` para aclararla e `implement`
   para construirla. «El sistema de reservas con pagos y avisos» no cabe: pasa por `to-spec`,
   `to-tickets` e `implement-spec`. Un cambio de una línea se hace sin más, y el agente lo dice.
   [La tabla de caminos](#la-cadena-depende-del-tamaño).
3. **Las decisiones difíciles de deshacer quedan escritas.** Elegir Postgres o cobrar con Stripe va
   a un ADR con `write-adr`, en `docs/adr/`. Dentro de seis meses alguien preguntará por qué.
4. **Si toca pantalla, manda una skill de diseño.** `flujo-interfaz` dice cuál; la sección
   [4. Interfaz](#4-interfaz-uxui) cuenta el resto.
5. **Se construye con el test primero.** `tdd`: primero el test que falla, luego el código que lo
   pone en verde. Si algo se rompe, `diagnosing-bugs`: reproducirlo con un comando antes de tocar nada.
6. **«Hecho» quiere decir «aquí está la salida».** El agente ejecuta los tests y las comprobaciones
   y te enseña lo que salió. «Debería funcionar» no vale.
7. **Revisión y PR.** `code-review` mira el cambio contra los estándares del repo y contra lo que
   se pidió; `pr` abre la PR con la historia, la evidencia y el peligro al fusionar. Tú lees la PR y
   decides si se fusiona. Cada tarea va en su rama y su copia de trabajo
   ([una rama, una copia de trabajo](#una-rama-una-copia-de-trabajo)).

Lo que hace el harness solo, sin que lo pidas:

| Cuándo | Qué hace |
|---|---|
| En cada mensaje tuyo | Le recuerda al agente la cadena por tamaño (el *gate*), para que no se ponga a programar antes de tener claro qué. |
| Al abrir una sesión | Le cuenta dónde lo dejaste, las lecciones aprobadas y, si un hito del roadmap ya toca, lo avisa: «toca ahora `hardening`». |
| Al final de cada turno | La brújula (`orient`) te sitúa: dónde estás, qué ha pasado y cuál es el siguiente paso, como pregunta. |
| Antes de un comando peligroso | Rechaza un commit sin gitmoji, para antes de volver a `main` sin abrir la PR y, si no eres perfil técnico, pide confirmación antes de un `rm -rf` o un `git push --force`. [Qué se instala](#9-qué-se-instala). |

### Antes de empezar un proyecto: `/overview start`

![/overview start: mira el código, pregunta por rondas (producto y arranque técnico) y deja las zonas a revisar y un roadmap de qué skill toca y cuándo](docs/img/readme/readme-39-overview-start.png)

> [!IMPORTANT]
> **Lo que no se decide al principio sale caro después.** Antes de escribir código, lanza
> `/overview start` o di **«grill to start»**. Te pregunta por rondas lo que conviene decidir pronto
> y te deja apuntado qué skill toca en cada momento del proyecto.

Primero mira lo que ya se ve en el código y no te pregunta lo que ya sabe. Luego pregunta en dos tandas:

| Tanda | Qué pregunta |
|---|---|
| **El producto** | Qué pantallas hay, qué perfiles de usuario y qué puede hacer cada uno, en qué plataformas (web, móvil, escritorio), qué formularios y con qué servicios externos se conecta. |
| **El arranque técnico** | Si hay varios clientes en la misma app (multitenant), cómo duran las sesiones, quién accede a qué, dónde van los secretos y cómo se hacen las copias de seguridad. |

Al terminar deja un **roadmap**: una lista de momentos con la skill que toca en cada uno («con la
primera tabla, `hardening`; antes de lanzar, `frontend-reviewer`»). No lleva fechas: cada hito se
enciende cuando el código da la señal.

`init` te lo ofrece al acabar de instalar, con una pregunta; no lo lanza solo. El detalle, en
[`overview`](#overview--qué-está-revisado-qué-está-mal-y-qué-hacer-primero).

### La cadena depende del tamaño

![Mapa de implementación: la cadena depende del tamaño de la tarea](docs/img/readme/readme-04-metodo.png)

El agente la encadena solo; no hace falta escribir cada comando. Y una regla vale para toda la cadena:
**nada está hecho sin la salida que lo demuestra** (el test en verde, el comando que pasa). «Debería
funcionar» no cuenta.

| Tamaño | Cadena |
|---|---|
| Una línea (errata, config) | Hazlo sin más |
| Pequeño (una sesión, un ticket) | `grilling` (la idea aún está verde) o `grill-with-docs` → `implement` |
| Grande (varias sesiones, muchas piezas) | `grill-with-docs` o `wayfinder` → `to-spec` → `to-tickets` → `implement-spec` |
| Algo se rompe y no sabes por qué | `diagnosing-bugs`: primero reproducirlo, luego las hipótesis |
| Una decisión difícil de revertir (base de datos, proveedor, estructura) | `write-adr`: queda escrita en `docs/adr/` |
| La tarea toca pantalla | `flujo-interfaz`: dice qué skill de diseño manda |
| Siempre, al construir | `tdd`: el test que falla, primero |
| Siempre, al final | `code-review` → `pr` |

![El trabajo grande paso a paso, con lo que deja cada paso](docs/img/readme/readme-05-cadena-grande.png)

Cada paso deja un documento: glosario, spec, ADR, tickets, rama y PR.

![implement-spec: un grafo de tickets resuelto por varios subagentes a la vez](docs/img/readme/readme-06-tickets-en-paralelo.png)

`implement-spec` coge los tickets libres y los reparte entre subagentes, cada uno en su worktree
y cada uno con su test primero. Todo confluye en una rama de integración.

![Revisar antes de fusionar: estándares del repo y lo que pedía la spec](docs/img/readme/readme-17-revision.png)

`code-review` revisa contra los estándares del repo y contra la spec. `pr` abre la PR con
resumen, evidencia y peligro de fusión.

La guía fase a fase: [`docs/skills/`](docs/skills/).

### Seguridad dentro de la cadena

La cadena no cambia: ni pasos nuevos ni comandos nuevos. Lo que cambia es que dos pasos que ya
existían ahora piden seguridad y front **cuando el cambio los toca** (auth, un endpoint, una tabla,
un secreto o una pantalla):

| Cuándo | Qué pasa |
|---|---|
| Al iniciar sesión | Un aviso corto según el proyecto. Con backend, API o `.env`: los 10 puntos de seguridad. Con react, next, vue, svelte o astro: el modelo mental del front. Sin ninguno de los dos, no sale nada. |
| `to-spec` | La spec lleva una sección «Decisiones de seguridad y de front»: qué puntos aplican y cuáles quedan fuera a propósito. |
| `code-review` | El eje de Estándares suma un baseline: una ruta sin rate limit o sin validación en el servidor es `should-fix`; un secreto en el repo es `blocker`. |
| Antes de publicar | `secure-coding` trae la lista con una prueba por punto. Es un punto de partida; la auditoría es `hardening`. |

Los 10 puntos: rate limiting, claves fuera del código, secretos de producción en la plataforma,
límites por IP, entradas validadas, validación en el servidor, RLS, contraseñas con hash y datos
cifrados, sesiones que vencen y CORS solo con tu dominio. Se apaga con `.agent-harness/.no-stack-hints`.

---

## 4. Interfaz (UX/UI)

Hay más de treinta skills de diseño y se solapan. No hace falta aprenderlas: para rehacer una
interfaz entera hay **una sola orden**.

![Una orden, todo el rediseño](docs/img/readme/readme-23-redesign-una-orden.png)

### Antes de diseñar: de dónde salen las ideas (Inspo)

> [!IMPORTANT]
> **Sin referencias, el agente diseña de memoria, y su memoria es la plantilla media de IA.**
> [Inspo](https://inspomcp.dev) le da **832 webs reales** (2.320 pantallas) para buscar por estilo,
> por color o por sección antes de dibujar nada. Es gratis, no pide cuenta ni clave, y se conecta
> **una vez por máquina**.
>
> **Instala el MCP antes que nada.** Si no lo tienes, `/redesign` y cualquier diseño de pantalla te
> lo piden lo primero, antes de empezar.

![De dónde salen las ideas: Inspo, 800+ webs reales](docs/img/readme/readme-29-inspo-de-donde.png)

Las referencias salen de aquí: [inspomcp.dev](https://inspomcp.dev), un archivo curado de webs en
producción que tu agente consulta por MCP.

![La portada de inspomcp.dev: webs reales como inspiración para tu agente](docs/img/readme/readme-inspo-captura-portada.png)

![El archivo: cada tarjeta es una web real que el agente puede citar y abrir](docs/img/readme/readme-inspo-captura-archivo.png)

**Cómo se activa, en tres pasos:**

1. En Claude Code, escribe esto. El `!` lo ejecuta en la propia sesión:

   ```bash
   ! claude mcp add --transport http --scope user inspo https://inspomcp.dev/api/mcp
   ```

2. Cierra Claude Code y vuelve a abrirlo, porque los MCP se cargan al arrancar.
3. Escribe `/mcp`: tiene que salir `inspo` como conectado.

![Activar Inspo en tres pasos](docs/img/readme/readme-31-inspo-activar.png)

Si no lo tienes, el agente te avisa antes que nada la primera vez que va a diseñar en un proyecto
de front. Si dices que no, crea `.agent-harness/.no-inspo` y no vuelve a preguntar.

**Cómo se usa:** hablando normal, sin comandos.

| Dices | El agente busca |
|---|---|
| «No se me ocurre cómo hacer esta pantalla» | 3–5 webs reales; eliges una antes de que dibuje |
| «Algo tipo fintech oscuro y tranquilo» | por estilo (`search_screens`) |
| «Ya tengo estos colores» | webs que funcionan con tu paleta (`find_by_color`) |
| «Enséñame heros, pricings o footers buenos» | por sección (`find_examples_for_macrostructure`) |
| `/redesign` | la galería basa sus tres direcciones de estilo en webs de Inspo |

![Tres formas de buscar referencias](docs/img/readme/readme-30-inspo-buscar.png)

![La página del MCP: pantallas, componentes de referencia y un DESIGN.md por web](docs/img/readme/readme-inspo-captura-mcp.png)

### Depurar la página en vivo: Chrome DevTools MCP

Para ver la consola, la red y las trazas de rendimiento de una página abierta, el agente puede usar el MCP de
[Chrome DevTools](https://github.com/ChromeDevTools/chrome-devtools-mcp) (BSD-3-Clause). **El harness no lo
conecta por ti**: en un proyecto de front, la primera vez que hay que depurar o medir una página te da el
comando, con la versión fijada (nunca `@latest`), y lo ejecutas tú:

```bash
claude mcp add --scope user chrome-devtools -- npx -y chrome-devtools-mcp@1.17.0
```

Reinicia Claude Code y comprueba con `/mcp`. Si dices que no, crea `.agent-harness/.no-chrome-devtools` y no vuelve a preguntar.

### Sin diseño propio: la colección DESIGN.md de marcas reales

[awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (licencia MIT) reúne 134 `DESIGN.md`
extraídos de webs reales: colores, escala tipográfica, radios y componentes ya medidos. **No se instala nada
ni viene dentro del paquete:** el harness fija la colección a un commit y baja solo el fichero que elijas,
comprobando su hash.

```bash
npx @damiangilgonzalez/agent-harness design-md list --filtro "dev tool"   # qué hay, sin red
npx @damiangilgonzalez/agent-harness design-md get linear.app             # lo baja a .agent-harness/design-md/
npx @damiangilgonzalez/agent-harness design-md check linear.app           # mide el contraste: ok, falla o ilegible
```

Lo usa el propio agente cuando el proyecto no tiene diseño y en la galería de `/redesign` (como mucho una de
sus tres direcciones). De una marca se toma el **lenguaje visual**, nunca el nombre, el logo ni los textos;
las fuentes de pago se sustituyen por una de Google Fonts; `claude`, `anthropic` y otras tres con el mismo
aire crema + serif no se ofrecen salvo que las pidas; y lo que sale queda marcado `propuesto` hasta que lo
confirmes.

Va con una regla: **primero estático, después movimiento.** No se anima nada hasta que la pantalla
quieta está aprobada.

### `/redesign`: el rediseño completo, en cascada

Escribes `/redesign` en el proyecto y el agente encadena todo lo demás. Tú solo decides dos cosas:
qué estilo quieres y si el prototipo te convence.

![Siete pasos, dos decisiones tuyas](docs/img/readme/readme-24-redesign-flujo.png)

1. **Contexto.** Si faltan `PRODUCT.md` (para quién es y qué hace) o `DESIGN.md` (el sistema visual
   actual), los crea leyendo el código. No te pregunta.
2. **Capturas del antes.** Fotografía las pantallas principales para compararlas al final.
3. **Cinco análisis a la vez.** Lanza cinco ayudantes en paralelo, cada uno con su especialidad.
4. **Eliges el estilo** entre tres direcciones. ✋
5. **Prototipo** navegable con el estilo elegido, sin tocar todavía el código real.
6. **Antes y después**, lado a lado. Sin tu sí, no sigue. ✋
7. **Programa** el rediseño con las skills de pulido y de movimiento.

![Los cinco ayudantes y lo que entrega cada uno](docs/img/readme/readme-25-redesign-cinco-agentes.png)

| Ayudante | Entrega |
|---|---|
| Crítica | Los problemas de UX, ordenados por importancia |
| Tipografía | Fuentes y escala de tamaños |
| Color | Paleta nueva y sus tokens, con modo oscuro |
| Movimiento | Qué animar, qué quitar y con qué curvas (skills de Emil Kowalski) |
| Galería | Tres direcciones de estilo con referencias |

Los cinco solo analizan: no tocan el código.

![Tres direcciones de estilo, eliges una](docs/img/readme/readme-26-redesign-elige-estilo.png)

![El antes y el prototipo, lado a lado](docs/img/readme/readme-27-redesign-antes-despues.png)

**Necesita `impeccable`** (`npx impeccable install`): de sus capítulos leen los ayudantes.

### ¿Solo quieres cambiar una cosa?

`/redesign` es para la interfaz entera. Para un problema concreto, ve directo a su skill:

![Toda la interfaz o una sola cosa](docs/img/readme/readme-28-redesign-o-una-skill.png)

| Noto que… | Skill |
|---|---|
| Quiero animar algo | `animar` |
| La animación va a trompicones | `animation-performance` |
| Hay demasiado movimiento | `remove-animations` |
| Parece hecho por IA | `tastemaker` |
| Quiero pulirla antes de publicar | `revision-interfaz` |
| Los datos raros la rompen | `break-ui` |
| Quiero una revisión entera antes de lanzar | el agente `frontend-reviewer` (sigue `revision-interfaz`, no edita) |
| Parece una web en el móvil | `mobile-native` |

Para una pantalla nueva desde cero, `flujo-interfaz` decide qué skill lidera en cada paso.

### Presentaciones, imágenes y profundidad

Tres skills propias para lo que no es una pantalla de app. Van en los perfiles `ui` y `full`.

| Skill | Para qué |
|---|---|
| `presentaciones-web` | Un deck en un solo HTML para **vender** o para **enseñar**, con fondos y diagramas que se mueven (y se quedan quietos si el sistema pide menos movimiento). Con `--design-md` toma los colores y las fuentes del `DESIGN.md` del proyecto y comprueba que se lean. |
| `nano-banana` | Genera imágenes, separa una imagen en capas o cambia el color de una capa con Gemini. Necesita `GEMINI_API_KEY` en tu `.env`; nunca la enseña y te dice el coste antes de llamar. |
| `web-capas-parallax` | Capas que se mueven a distinta velocidad al hacer scroll, para dar profundidad. Solo CSS cuando se puede, y quieto con `prefers-reduced-motion`. |

### Cuándo se ejecuta `/impeccable init`

`/redesign` ya lo cubre. Si trabajas sin él: una vez por proyecto, antes de diseñar la primera
pantalla, guarda `PRODUCT.md` y el resto de comandos lo leen. Si ya hay interfaz y no hay
`DESIGN.md`, `/impeccable document`. Al iniciar sesión en un proyecto de front sin `PRODUCT.md`,
el agente te lo ofrece una vez (`.agent-harness/.no-stack-hints` lo apaga).

### De dónde vienen

| Qué | Cómo entra |
|---|---|
| **Skills de Emil Kowalski** (13, MIT): `emil-design-eng`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `remove-animations`, `choreograph`, `animation-performance`, `animate-expo`, `break-ui`, `mobile-native`, `ask-sonner`, `pick-ui-library`, `write-swift` | Dentro del catálogo (perfiles `ui` y `full`). Sus equivalentes en español (`animar`, `diseno-apple`, `vocabulario-animacion`) se quedan. |
| **`impeccable`** (pbakaus, Apache-2.0): `critique`, `audit`, `polish`… | **No** viene en el catálogo: trae su propio motor y hooks. Se instala con `npx impeccable install`. |

Detalle: [`docs/skills/3-interfaz.md`](docs/skills/3-interfaz.md).

---

## 5. La memoria

![Los cuatro niveles de memoria y qué pasa en cada mensaje](docs/img/readme/readme-19-memoria-niveles.png)

El agente empieza cada conversación en blanco. Lo que recuerda está en cuatro sitios, y cada uno
responde a una pregunta distinta:

| Nivel | Qué guarda | Dónde | Quién lo escribe |
|---|---|---|---|
| **1. Wiki del proyecto** | Lo que el proyecto *sabe*: decisiones, stack, hechos del negocio | `docs/wiki/` (en git) | El agente cuando dices «recuerda que…» |
| **2. Diario de sesión** | *Dónde lo dejaste*: rama, ficheros tocados, commits | `.agent-harness/memory/` (solo tu máquina, 30 días) | Los hooks, solos |
| **3. Lecciones aprobadas** | Reglas cortas para cada sesión de este proyecto | `.agent-harness/memory/lessons/` (solo tu máquina) | Tú, con `agent-harness memory learn … --approve` |
| **4. Memoria de Claude Code** | *Cómo te gusta trabajar a ti* | `~/.claude/projects/` (fuera del repo) | Claude, cuando le hablas de ti |

![Quién escribe cada nivel, cómo se activa y cuándo se lee](docs/img/readme/readme-20-memoria-quien-cuando.png)

**Nada guarda tus conversaciones.** Solo se recuerda lo que alguien escribe en uno de los cuatro
sitios:

| Nivel | ¿Cómo se escribe? | ¿Qué haces tú? | ¿Cuándo lo lee el agente? |
|---|---|---|---|
| **1. Wiki** | El agente, cuando se lo pides, o una skill que documenta su trabajo (`harness`, `continuous-learning`…) | Decir «recuerda que…» | Cuando la tarea lo pide: `CLAUDE.md` le dice que existe `docs/wiki/index.md` |
| **2. Diario** | Automático: los hooks, en cada evento | Nada | Automático, al abrir sesión |
| **3. Lecciones** | Solo con un comando, y solo con `--approve` | `agent-harness memory learn --text "…" --approve` | Automático, al abrir sesión |
| **4. Memoria de Claude** | Claude Code, cuando le cuentas algo de ti | Decir «recuerda que prefiero…» | Automático, al abrir sesión (`MEMORY.md`) |

«Recuerda que…» sobre el proyecto va al nivel 1, y el agente te dice la ruta de la página. Si no
te da una ruta dentro de `docs/wiki/`, no lo ha guardado en el proyecto.

**Qué pasa en cada mensaje** (no al abrir rama ni sesión: en cada mensaje):

1. Envías un mensaje.
2. Antes de que el agente lo lea, un hook trae a **tu rama actual** lo nuevo de la rama
   `agent-harness/knowledge` del remoto (solo `docs/wiki/`, `docs/attachments/` y `01-TOOLS/`) y te avisa
   con una línea `📥 Traídos…`.
3. El agente responde con la wiki al día.
4. Al terminar, otro hook sube a `agent-harness/knowledge` lo que cambió en esas carpetas.

`agent-harness/knowledge` es una rama de intercambio, no una PR: lo que escribe un compañero te llega sin
revisión, y llega a `main` dentro de vuestras PRs normales. Nunca trae código, nunca pisa un
fichero que estás editando y nunca comitea en una `main` cerrada. Trabajando solo, sirve para que
lo que anotas en una rama aparezca en las demás. Lo que se trae es lo que se descargó en el
mensaje anterior; si la última descarga tiene más de 3 minutos, descarga antes (3 s como mucho).

![Memoria entre sesiones: cada sesión retoma donde lo dejó la anterior](docs/img/readme/readme-13-memoria.png)

El diario (nivel 2) nunca guarda prompts, respuestas ni secretos, y no sale de tu máquina.

```bash
npx @damiangilgonzalez/agent-harness memory resume            # lo que recibirá el agente al abrir sesión
npx @damiangilgonzalez/agent-harness knowledge-sync status    # ¿se sincroniza la wiki? y si no, por qué
npx @damiangilgonzalez/agent-harness memory off               # apaga el diario y las lecciones
npx @damiangilgonzalez/agent-harness knowledge-sync off       # apaga la sincronización (todo el proyecto)
```

Guía completa: [la memoria del harness](docs/como-funciona/memoria.md).

---

## 6. Skills útiles

La base (`minimal`) trae unas cuantas que se notan desde el primer día. Casi todas se activan solas;
también puedes pedirlas por su nombre.

### `no-me-rayes` — respuestas cortas, no muros de texto

A la IA le gusta hablar: cuenta lo que hizo, lo que pensó, lo que podría haber hecho y lo que hará
después, y la respuesta importante queda enterrada. Esta skill se aplica **en cada respuesta que
cuenta trabajo** y fija la forma: viñetas cortas, una idea por línea, cada bloque con su emoji.

```text
✅ Hecho        — qué se terminó
🔄 Ahora        — qué está haciendo
⛔ Bloqueos     — qué le impide seguir
📌 Resumen      — la conclusión, en una línea
```

### `pr` — la PR que se entiende sin leer el diff

Cuenta en lenguaje llano qué faltaba o estaba roto y por qué cambia, con un resumen visual, evidencia
de antes y después, el **peligro de fusión** (puerta de un sentido o de dos, radio de impacto) y un
título comprobado contra la regla de CI del repo antes de `gh pr create`. Es el último paso de la
cadena, tras `code-review`.

### `retro` — qué cambiar para que la próxima sesión salga mejor

Al cerrar una sesión larga, hace una retrospectiva: busca qué del entorno del agente (navegación,
comprobaciones, estándares, ficheros de instrucciones, herramientas) hay que cambiar para que la
siguiente vaya mejor. El resultado son cambios concretos, no una charla.

### `sweep` — barrer el contexto que ya no es verdad

> [!IMPORTANT]
> **El contexto viejo sigue pareciendo una orden.** Un TODO ya hecho, un ticket ya fusionado o una
> página de la wiki que el código contradice mandan al agente a hacer trabajo que nadie pidió.
> `/sweep` los encuentra, los prueba contra git y los archiva **solo si dices que sí**.

![El contexto viejo sigue pareciendo una orden](docs/img/readme/readme-32-sweep-problema.png)

**Cómo se usa:** escribe `/sweep` cada pocas semanas, antes de una feature grande o cuando notes que
el agente hace cosas que no le has pedido. También salta sola si lo dices con tus palabras («limpia
los TODOs viejos»).

**El proceso, en cinco fases:**

1. **Escanear:** TODO/FIXME del código, tickets de `.scratch/*/issues`, `docs/wiki`, lecciones y
   `CLAUDE.md`. Saca una afirmación comprobable de cada uno.
2. **Pruebas en git:** `git log -S`, `git blame` y el `status:` del ticket.
3. **Verificador a ciegas:** un agente con contexto limpio (`finding-verifier`) recibe solo la
   afirmación, nunca tu conclusión, e intenta demostrar que sigue vigente. Ante la duda, no se toca.
4. **Tres cajas** (abajo).
5. **Archivar con permiso:** «¿archivo estas 9?». Se mueve a `docs/archive/` con `git mv`. Nunca se
   borra.

![Las cinco fases de /sweep](docs/img/readme/readme-33-sweep-proceso.png)

| Caja | Qué es | Ejemplo | Qué hace `/sweep` |
|---|---|---|---|
| **Obsoleto** | Git demuestra que ya no es verdad | TODO «validar email», y ya existe `validateEmail` | Propone archivarlo |
| **Conflicto** | Dos fuentes se contradicen | La spec dice JWT, el código usa sesiones | Te enseña las dos y decides tú |
| **Sin pruebas** | Parece viejo, pero git no lo demuestra | TODO «añadir caché» que nadie ha hecho | No toca nada: viejo no es falso |

![Las tres cajas, el archivo cerrado y quién manda](docs/img/readme/readme-34-sweep-cajas.png)

**El archivo queda cerrado al agente.** El hook `archive-guard` le impide leer o buscar en
`docs/archive/`, para que no vuelva a obedecer lo archivado. Tú puedes abrirlo cuando quieras, y
`.agent-harness/.no-archive-guard` lo apaga en un proyecto.

**Quién manda, la spec o el código.** Los tickets de `to-tickets` llevan `status:`. Mientras están
`not_started` o `in_progress`, manda la spec; cuando pasan a `completed`, manda el código. Ante un
conflicto, el agente para y pregunta.

### `overview` — qué está revisado, qué está mal y qué hacer primero

Te dice el estado del proyecto de un vistazo: qué zonas (seguridad, base de datos, frontend, docs…) están revisadas **con el contenido que tienen hoy**, qué fallos hay abiertos y qué skill lanzar para cada cosa.

| Modo | Para qué |
|---|---|
| `/overview start` | Al empezar un proyecto: te pregunta por rondas lo que conviene decidir pronto (multitenant, sesiones, accesos, secretos, backups…) y siembra las zonas y un roadmap de qué skill toca en cada momento. Antes de preguntar, mira lo que ya se ve en el código. También se lanza con «grill to start». |
| `/overview scan` | Qué zonas piden revisión ahora, con los fallos primero y la skill que toca para cada una. |
| `/overview show` | Abre el dashboard: un HTML local, sin servidor. |
| `/overview informe` | Te cuenta lo que está mal como te lo contaría un amigo: qué ha visto, qué pasa si no lo arreglas y para qué sirve arreglarlo. |

**El registro es automático.** Cada vez que lanzas una skill de revisión (`code-review`, `security-scan`, `secure-coding`…), apunta qué archivos se revisaron y con qué contenido. Si un archivo cambia después, deja de contar como revisado. El registro va en git, en `docs/overview/`, así que funciona con ramas en paralelo y merges.

**El roadmap dice qué skill toca ahora.** `/overview start` deja en `overview.json` una lista de hitos con la señal que los dispara y la skill o el agente que toca: con cinco o más pantallas, `redesign`; con la primera tabla, `db-migrations` y `hardening`; antes de lanzar, `frontend-reviewer`. El scan marca como «toca ahora» los que ya ve en el código, el dashboard los enseña arriba y, al abrir sesión, sale una línea solo cuando un hito pasa a tocar. No lleva fechas: ordena por señal, no por calendario.

#### El dashboard

![Dashboard de overview: salud global, fallos abiertos y una zona por cuadrado](docs/img/readme/readme-21-overview.png)

Cada cuadrado es una zona; las más urgentes salen más grandes.

- **Verde**: revisada con el contenido de hoy y sin fallos abiertos.
- **Ámbar**: se va quedando atrás, o los docs no cuadran con el código.
- **Rojo**: una comprobación ha fallado (por ejemplo, no hay límite de peticiones), o hay un endpoint, una tabla o un archivo de autenticación sin revisar.
- **Nunca**: nadie la ha revisado.

Revisada no quiere decir que esté bien: si la revisión encontró un fallo, el cuadrado dice «N fallos» hasta que la comprobación pase. Volver a revisar los archivos no lo borra.

Al pulsar un cuadrado se abre el detalle de la zona: primero los fallos abiertos, luego la skill recomendada, los archivos sin cubrir, la última verificación de los docs y el historial de revisiones.

![Panel de detalle de una zona: fallos abiertos, skill recomendada, comprobaciones e historial](docs/img/readme/readme-22-overview-panel.png)

#### El informe

Cuando quieres saber qué está mal sin leer un dashboard, pide el informe. Es una página que se lee como una carta: el veredicto en una frase, y cada problema contado en tres tiempos (**lo que vi → qué pasa si… → para qué sirve arreglarlo**) con la skill que lo arregla. Termina con «si yo fuera tú, esta semana haría esto». Lo que no se comprobó va aparte, en «donde no he mirado», nunca en «bien».

![Informe de overview: veredicto, recuento y un problema contado con su consecuencia](docs/img/readme/readme-23-overview-informe.png)

Se guarda en `.agent-harness/overview/informe.html`; si tu asistente puede publicar artifacts, además te da un enlace.

#### Al abrir sesión

Si alguna zona está en rojo, sale una sola línea: `overview: 2 zonas en rojo (security, database) — /overview scan`.

### Otras de la base

| Skill | Para qué |
|---|---|
| `orient` | Cierra cada turno situándote: dónde estás, qué pasó y el siguiente paso, como pregunta. |
| `suggest` | Detecta que una skill que no tienes te ayudaría y, con un «sí», la instala. |
| `bro` | Reescribe un texto para que suene humano y natural. |
| `unslop` | Audita un texto contra la lista de tics de IA (relleno, «no solo X sino Y»…) y los corrige. |
| `show-me` | Explica con el visual más pequeño que sirva: árbol de llamadas, diagrama Mermaid, un diff. |
| `eli5` | Explica un tema desde cero, con analogías y sin jerga. |
| `teach` | Te enseña un concepto a lo largo de varias sesiones. |
| `hardening` | Auditoría de seguridad antes de publicar. |
| `buenas-noches` | Te vas a dormir y la IA sigue sola con un plan ya cerrado: antes comprueba contigo que no le falta nada y por la mañana te deja un resumen. |
| `eval-agentes` | Al crear o cambiar un agente de IA, primero prepara con qué medir si funciona y después toca los prompts. |
| `presentaciones-web` | Hace una presentación web en un solo HTML, con animaciones por clic, para vender una propuesta o dar una clase. |

**`lector-masivo`**, un agente que va en todos los proyectos: lee ficheros grandes, logs largos o
carpetas enteras con un modelo barato (Haiku en Claude) y contesta solo a lo que se le pregunta, con
fichero y línea. No edita nada. Así el agente principal no gasta su contexto en leer.

---

## 7. Plantillas de código (CopyPasta)

![No inventes la estructura: tráela del recetario. Sin recetario, cada proyecto tiene una estructura nueva; con recetario, la misma estructura probada](docs/img/readme/readme-35-copypasta-que-es.png)

Cuando el agente monta una pieza nueva (una API, un agente, el login), no se inventa la
estructura: la trae de un **recetario**. [CopyPasta-Kitchen](https://github.com/damiangilgonzalez1995/CopyPasta-Kitchen)
son 18 plantillas sacadas de proyectos reales, cada una con sus tests y con un `RECIPE.md` que
cuenta cuándo usarla, qué decisiones trae tomadas y cómo adaptarla.

Viene dentro del harness: no hay nada más que instalar.

### ¿Tengo que activarlo?

No. Funciona solo, en tres capas:

| Capa | Qué hace | Tú |
|---|---|---|
| **Instalación** | La skill `copypasta` va en la base: la recibe todo proyecto con el harness, sea cual sea el perfil. Un proyecto que ya tenía el harness la recibe al actualizar (`npx @damiangilgonzalez/agent-harness@latest`). | Actualizar, si el proyecto es anterior |
| **Aviso al abrir sesión** (Claude Code) | Con la skill instalada, cada sesión arranca con un recordatorio para el agente: *antes de crear una pieza nueva, mira el recetario y ofrécele al usuario la receta que encaje*. | Nada |
| **Tu sí** | El agente te propone la receta en una línea («Para esto hay `fastapi-base`: API base con errores, CORS y `/health`. ¿La traigo?»). Solo copia si dices que sí. | Decir sí o no |

El aviso existe porque una skill se dispara cuando la petición se parece a su descripción, y
«añade rate limit» no suena a «tráeme una plantilla». Con el aviso, el agente mira el recetario
aunque no menciones plantillas. En otros asistentes (Codex, Cursor…) no hay aviso: la skill está
igual, pero se activa cuando la pides o cuando tu petición habla de plantillas.

Para comprobarlo o ajustarlo:

```bash
npx @damiangilgonzalez/agent-harness list            # sale copypasta si está instalada
npx @damiangilgonzalez/agent-harness add copypasta   # si no sale (por ejemplo, en un proyecto antiguo)
```

- **Llamarla a mano:** «usa copypasta» en el chat, o `/copypasta` en Claude Code.
- **Apagar el aviso** (la skill sigue disponible): crea el fichero vacío `.agent-harness/.no-copypasta-hint`
  en tu proyecto. Es una decisión del proyecto: queda en `.agent-harness.json` y le llega a todo el equipo.

### Cómo se usa

![Mirar, leer, copiar, adaptar: recipes list, recipes show, recipes get y sustituir los marcadores](docs/img/readme/readme-36-copypasta-flujo.png)

Lo normal es **no escribir ningún comando**. Pides la pieza y la skill `copypasta`, que va en la
base, mira primero si hay receta:

> «¿Qué plantillas hay?» · «Móntame una API con FastAPI» · «Tráeme la receta de memoria del agente»

A mano son tres pasos, siempre en este orden: mirar, leer y copiar.

```bash
npx @damiangilgonzalez/agent-harness recipes list                      # 1. qué recetas hay, una línea cada una
npx @damiangilgonzalez/agent-harness recipes list --category frontend  #    o filtradas: --category, --tag, --json
npx @damiangilgonzalez/agent-harness recipes show fastapi-base         # 2. leer una receta antes de traerla
npx @damiangilgonzalez/agent-harness recipes get fastapi-base --to backend --with-requires   # 3. copiarla
```

- **`--to`** es la carpeta de destino: la raíz del backend o del frontend.
- **`--with-requires`** trae también las recetas de las que depende la que pides.
- **Nunca pisa un fichero que ya existe.** Avisa con «ya existía, no se toca» y decides tú;
  `--force` solo si de verdad quieres sobrescribir.
- Al terminar te dice qué marcadores `{{...}}` quedan por sustituir (por ejemplo `{{app_name}}`).

![Nunca pisa lo que ya tienes: los ficheros nuevos se copian y pytest.ini, que ya existía, no se toca](docs/img/readme/readme-37-copypasta-nunca-pisa.png)

Después de copiar: sustituye los marcadores, sigue los pasos de «Cómo adaptarla» de la receta y
pasa los tests que trae antes de tocar nada más.

### Qué recetas hay

| Zona | Recetas |
|---|---|
| Backend | `project-settings`, `fastapi-base`, `auth-verifier`, `agent-chat-api`, `rag-retriever`, `observability`, `voice-providers`, `rate-limit-quota`, `conversation-history`, `agent-feedback` |
| Agentes | `langchain-agent`, `langgraph-graph`, `agent-memory` |
| Frontend | `vite-react-base`, `react-agent-chat`, `react-supabase-auth`, `react-app-router`, `playwright-e2e` |

La lista al día la da siempre `recipes list`.

### La versión va fijada

![Las recetas que recibes son las que se probaron con tu harness: de CopyPasta-Kitchen al paquete npm v0.1.0 y al harness con versión exacta](docs/img/readme/readme-38-copypasta-version-fijada.png)

El recetario es un paquete npm aparte, [`@damiangilgonzalez/copypasta`](https://www.npmjs.com/package/@damiangilgonzalez/copypasta),
y el harness depende de **una versión exacta**. Las recetas que recibes son las que se probaron
con tu versión del harness; una receta nueva llega con una versión nueva del harness, no sola.

Sin el harness funciona igual, con los mismos comandos:

```bash
npx @damiangilgonzalez/copypasta list
```

---

## 8. Normativa europea de IA (AI Act)

Si tu producto lleva IA y tiene usuarios en la UE, el Reglamento (UE) 2024/1689 te pide cosas
concretas, y algunas ya son exigibles. La skill `ai-act` te dice **cuáles te tocan a ti y desde
cuándo**, revisa tu código y te deja los documentos empezados.

> [!IMPORTANT]
> **Es una guía de ingeniería, no asesoría jurídica.** Cumple quien pone el producto en el mercado
> o lo usa, no la skill. Una clasificación de alto riesgo o una evaluación de impacto las firma un
> especialista.

### Cómo se usa

No va en la base: se instala cuando la necesitas.

```bash
npx @damiangilgonzalez/agent-harness add ai-act
```

Después se le habla normal:

> «¿Qué me exige el AI Act para este chatbot?» · «¿Mi producto es de alto riesgo?» ·
> «Revisa el proyecto contra el AI Act» · «Hazme la documentación técnica del anexo IV»

### Qué hace, en cinco pasos

| Paso | Qué sale |
|---|---|
| 1. Rol | Si eres proveedor, responsable del despliegue o integras un modelo ajeno por API. Cada rol tiene deberes distintos. |
| 2. Nivel de riesgo | Prohibido, alto riesgo, transparencia o mínimo. Lee el código y te pregunta lo que el código no dice. |
| 3. Qué toca y cuándo | Cada obligación con su artículo, a quién obliga y su fecha. |
| 4. Revisión del proyecto | Hallazgos con `fichero:línea` en siete zonas: aviso de IA, marcado de contenido sintético, registro y trazabilidad, retención y borrado, supervisión humana y parada, seudonimización en trazas y transferencias internacionales. No toca nada: tú decides qué se arregla. |
| 5. Documentación | Esqueletos en `docs/`: decisión de clasificación, documentación técnica (anexo IV), instrucciones de uso (art. 13) y evaluación de impacto en derechos fundamentales (FRIA, art. 27). Rellena lo que el repositorio demuestra y marca `[HUMANO]` lo que exige tu juicio. |

### Las fechas que importan

| Fecha | Qué se aplica |
|---|---|
| 2.2.2025 | Formar al equipo en IA (art. 4) y prácticas prohibidas (art. 5). **Ya exigible.** |
| 2.8.2026 | Transparencia (art. 50): avisar de que se habla con una IA y marcar el contenido generado. **Ya exigible.** |
| 2.12.2026 | Fin del plazo extra para el marcado de contenido en sistemas que ya estaban en el mercado. |
| 2.12.2027 | Alto riesgo del anexo III (empleo, educación, crédito, servicios esenciales…). |
| 2.8.2028 | Alto riesgo del anexo I (IA dentro de productos regulados). |

Las fechas de alto riesgo se movieron en julio de 2026 (Reglamento (UE) 2026/1744): quien te cite
el 2.8.2026 para el alto riesgo usa un calendario caducado. La skill recomprueba cada fecha en
EUR-Lex antes de afirmarla; la tabla de arriba está verificada a 2026-11-21.

### Lo que casi todo producto con IA debe mirar ya

- **Aviso de IA visible en la primera interacción** (art. 50.1 y 50.5). En los términos y
  condiciones no vale.
- **Contenido generado marcado** en formato legible por máquina, si tu sistema genera texto,
  imagen, audio o vídeo (art. 50.2).
- **RGPD**, si hay datos personales: el AI Act no lo sustituye.

Si eres de alto riesgo se suma, entre otras cosas, guardar los registros de eventos al menos seis
meses (arts. 19 y 26.6) y poder parar el sistema con supervisión humana (art. 14).

### Con qué se combina

`compliance` reparte el trabajo entre todos los marcos (RGPD, NIS2, ISO…), `data-policy` fija
los plazos de retención y `hardening` audita la seguridad. `ai-act` se queda solo con el Reglamento
de IA.

---

## 9. Qué se instala

![Qué deja en tu proyecto: qué se sube a git y qué se queda en local](docs/img/readme/readme-09-que-se-instala.png)

Las skills se escriben una vez en `.agent-harness/skills/` y cada asistente las enlaza.
Lo que se comparte va a git; el estado de la máquina, no.

![Los reflejos: gate, danger-guard, ship-guard, gitmoji-guard, memoria y limpieza de worktrees](docs/img/readme/readme-07-guardias.png)

Hooks que vigilan por ti: recuerdan la cadena, piden confirmación antes de un `rm -rf` o un
`git push --force`, paran antes de volver a `main` sin abrir la PR e impiden que el agente lea lo
que `sweep` archivó en `docs/archive/`.

![Plugins de serie: skins, savvy-progress, cache-tax, context-bar y where-am-i](docs/img/readme/readme-16-plugins.png)

En Claude Code quedan activados `skins`, `savvy-progress`, `context-bar`, `where-am-i` y
`cache-tax` (este mantiene caliente la caché, y eso gasta tokens). Lo que antes daba un plugin para construir (TDD,
depuración) son ahora skills del catálogo: `tdd`, `diagnosing-bugs` y `codebase-design`.

> [!IMPORTANT]
> **Activar no es instalar.** El harness los deja activados en `.claude/settings.json`, pero Claude Code
> no los carga hasta que los instalas en tu máquina, una vez por persona. Mientras falte alguno, al
> abrir Claude Code el harness te avisa con los comandos exactos que te faltan. Para instalarlos todos:
>
> ```bash
> # 1. Registra de dónde salen (cada uno es un repo de GitHub)
> claude plugin marketplace add hellosverre/claude-skins
> claude plugin marketplace add johnnyvizz/claude-kit
> claude plugin marketplace add karanb192/claude-code-mods
> claude plugin marketplace add damiangilgonzalez1995/agent-harness
>
> # 2. Instálalos para tu usuario (sirven en todos tus proyectos)
> claude plugin install skins@hellosverre-mods --scope user
> claude plugin install savvy-progress@claude-kit --scope user
> claude plugin install cache-tax@claude-code-mods --scope user
> claude plugin install context-bar@harness-mods --scope user
> claude plugin install where-am-i@harness-mods --scope user
> ```
>
> Después, reinicia Claude Code. ¿No quieres el aviso en un proyecto? Crea `.agent-harness/.no-plugin-check`.

### Skills externas

Algunas skills son de otros autores y no vienen dentro del paquete. Al instalar, el harness las baja
de su repo **fijadas a un commit** y comprueba el hash de cada fichero; si uno no cuadra, no escribe
nada. Si no hay red, sigue sin ellas y te avisa. Por qué se hace así: [ADR-001](docs/adr/ADR-001-entradas-externas-en-el-catalogo.md).

| Skill | De dónde viene | Perfiles |
|---|---|---|
| `tdd`, `diagnosing-bugs`, `codebase-design` | mattpocock/skills (MIT) | `core`, `ui`, `full` |
| `humanizer` | blader/humanizer (MIT) | `core`, `ui`, `full` |
| `gemini-frontend-design` | google-gemini/demolab (Apache-2.0) | `ui`, `full` |
| `modern-web-guidance` | GoogleChrome/modern-web-guidance (Apache-2.0) | `ui`, `full` |
| `stitch-extract-design-md` | google-labs-code/stitch-skills (Apache-2.0) | `ui`, `full` |
| `ego-browser` | citrolabs/ego-lite (MIT) | `ui`, `full` |

### Plugins de terceros opcionales

Hay tres plugins de terceros que **no** van de serie: `floorplan` (mapa de tu código), `openaeo` (auditoría de
cómo te ven las búsquedas con IA) y `web-agent-testers` (testers que usan tu web como personas). Cada uno se activa solo
si el proyecto tiene la skill de su dominio (`codebase-onboarding`, `seo-geo`, `revision-interfaz`), con el marketplace
fijado a un commit revisado (hace falta Claude Code 2.1.324 o posterior). Un `false` tuyo en `enabledPlugins` se respeta, y
el aviso de arriba te da el comando para instalarlos.

En cifras: 329 skills, 36 agentes y 43 entradas de comando, para 17 asistentes
(Claude Code, Codex, Cursor, Copilot, Gemini…). Detalle en la [referencia técnica](docs/referencia-tecnica.md).

---

## Catálogo

![329 skills por dominio](docs/img/readme/readme-15-catalogo.png)

329 skills en 25 dominios: software, negocio, contenido, datos e IA.
Cada una se activa sola cuando la tarea encaja.

**[Ver el catálogo completo →](docs/catalogo.md)** · [Referencia técnica](docs/referencia-tecnica.md) ·
[Cómo funciona por dentro](docs/como-funciona/README.md)

---

<sub>Deriva del trabajo de Eric Risco en [ericrisco/rsc-harness](https://github.com/ericrisco/rsc-harness).</sub>
