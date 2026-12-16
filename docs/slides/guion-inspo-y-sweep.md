# Guion: Dos piezas nuevas para el harness — Inspo y sweep

**Duración estimada:** 25-35 minutos
**Audiencia:** Personas que trabajan con agentes de IA, técnicas o no
**Objetivo:** Que entiendan, solo mirando las slides, qué problema resuelve cada pieza, cuándo se usa y qué pasa por dentro
**Estado:** Las dos piezas están **aprobadas y por incorporar** al harness. Las slides explican qué harán, no una demo en vivo.

> **Para Claude Design:** cada slide tiene título, puntos, una figura descrita y una nota del presentador.
> Las figuras deben contar la idea **por sí solas**, sin texto largo dentro. Estilo limpio y plano,
> iconos redondeados y colores suaves. Usa el mismo color para la misma idea en todo el deck:
> - **Bloque A, Inspo (ideas de diseño):** ámbar `#F2C66D` (`acento-2`).
> - **Bloque B, sweep (limpieza):** verde `#63D68A` (`acento`). Tipografía: Inter o Geist para títulos; JetBrains Mono o Geist Mono para nombres de skill y comandos. Tarjetas con radio de 14 px e iconos de línea de 1,5 px.
> - **Problemas y errores:** rojo suave `#F28B82` (`aviso`).
> - **Lo antiguo u obsoleto:** gris `#9AA5B1` (`texto-suave`). Fondo `#12161C`, tarjetas `#1B2129`, bordes `#2C3440`, texto `#E8ECEF`.
>
> Los bloques `mermaid` son el esquema del diagrama. Redibújalos bonitos y conserva el orden y las flechas.

---

## Slide 1 — Portada

**Título:** Dos piezas nuevas para tu agente
**Subtítulo:** Una le da ideas. La otra le quita ruido.

**Figura:** Un robot amable en el centro. A su izquierda, una bombilla ámbar de la que salen miniaturas de páginas web bonitas (Inspo). A su derecha, una escoba verde barriendo papeles grises arrugados (sweep). Simétrico y equilibrado.

**Nota del presentador:** "Hoy vemos dos cosas. La primera hace que el agente diseñe mejor porque ve ejemplos reales. La segunda hace que no se distraiga con papeles viejos."

---

## Slide 2 — El mapa de hoy

**Título:** Dos problemas, dos soluciones

| Problema | Pieza nueva | En una frase |
|---|---|---|
| Todo lo que diseña la IA se parece | **Inspo** | Le enseña 832 webs reales antes de diseñar |
| El agente se distrae con notas viejas | **sweep** | Barre lo obsoleto y lo encierra bajo llave |

**Figura:** Dos columnas. Izquierda: una pantalla gris y aburrida → flecha → pantalla con color y personalidad (ámbar). Derecha: un escritorio lleno de post-its viejos → flecha → escritorio ordenado con una caja cerrada al lado (verde).

**Nota del presentador:** "Si solo os quedáis con esta slide, ya sabéis de qué va la clase."

---

# BLOQUE A — Inspo: ideas de diseño para el agente

---

## Slide 3 — El problema: "huele a IA"

**Título:** ¿Por qué todas las webs hechas con IA se parecen?

**Puntos:**
- Fondos beige o degradados morados
- Las mismas tarjetas con esquinas redondeadas
- Tipografías genéricas
- A esto se le llama **"AI slop"**: diseño de relleno, sin personalidad

**Figura:** Una cuadrícula de 6 webs casi idénticas, todas con el mismo hero, las mismas 3 tarjetas y el mismo botón. Encima, una lupa con cara de aburrimiento. Gris y beige apagados.

**Nota del presentador:** "Seguro que lo habéis visto. Pides una web y te sale la misma de siempre."

---

## Slide 4 — Por qué pasa

**Título:** Las palabras no dibujan

**Puntos:**
- Tú imaginas una web; el agente solo recibe palabras
- "Moderno y elegante" significa mil cosas distintas
- Sin un ejemplo, el agente elige **lo más típico**
- Una imagen dice lo que no cabe en un párrafo

**Figura:** A la izquierda, una persona con un bocadillo de pensamiento con una web preciosa y concreta. En medio, una flecha hecha de letras ("moderno, limpio, elegante…"). A la derecha, el robot con un bocadillo de pensamiento que muestra una web gris y genérica. El contraste es la idea.

**Nota del presentador:** "No es que el agente diseñe mal. Es que le describimos con palabras algo que es visual."

---

## Slide 5 — La idea clave

**Título:** Antes de diseñar, enséñale ejemplos

**Puntos:**
- Menos texto en lo que le pides
- Más referencias reales: 9-12 webs buenas
- El agente copia **ideas** (ritmo, color, espacio), no páginas enteras

**Figura:** Un tablero de corcho (moodboard) con 9 miniaturas de webs bonitas sujetas con chinchetas ámbar. Delante, el robot tomando notas en una libreta.

**Nota del presentador:** "Es lo que hace cualquier diseñador: primero mira referencias y luego diseña."

---

## Slide 6 — Qué es Inspo

**Título:** Inspo: una biblioteca de webs conectada a tu agente

**Puntos:**
- **832 webs reales** de producción, con más de 2.300 pantallas
- De cada web saca su **paleta, sus fuentes y sus componentes**
- Se conecta a Claude Code como un **MCP** (un enchufe que le da herramientas nuevas al agente)
- **Gratis**: sin cuenta, sin clave, sin plan de pago

**Figura:** Una estantería ámbar llena de "libros" que son miniaturas de webs. Un cable con un enchufe sale de la estantería y se conecta a la espalda del robot. Una etiqueta pequeña: "832".

**Nota del presentador:** "MCP es la forma estándar de enchufar herramientas a un agente. Esta le da una biblioteca de diseño."

---

## Slide 7 — Qué le puedes pedir

**Título:** Hablas normal. Inspo busca.

**Ejemplos (en bocadillos de chat):**
- "Búscame 5 landings de fintech, oscuras y con tipografía grande"
- "Webs parecidas a esta que me gusta"
- "Ejemplos que usen este verde"
- "¿Cómo resuelven otros la sección de precios?"

**Figura:** Cuatro bocadillos de chat a la izquierda. Cada uno con una flecha hacia un pequeño abanico de 3 miniaturas de webs a la derecha. Ámbar suave.

**Nota del presentador:** "No hay que aprender comandos. Se lo pides como a un compañero."

---

## Slide 8 — El método completo, de un vistazo

**Título:** De la idea a la web, en 5 pasos

```mermaid
flowchart LR
  A[1. Referencias<br/>Inspo trae ejemplos] --> B[2. Tres variantes<br/>tú eliges una]
  B --> C[3. Versión estática<br/>sin animaciones]
  C --> D[4. Movimiento<br/>se anima al final]
  D --> E[5. Jueces<br/>sí o no]
  E -- "no" --> C
```

**Figura:** Un camino con 5 paradas, como un mapa de metro ámbar. Cada parada con un icono: tablero de corcho → tres pantallas en abanico con una marcada ✓ → pantalla quieta → pantalla con líneas de movimiento → tres jueces con paletas ✓/✗. Una flecha de vuelta de los jueces a la parada 3.

**Nota del presentador:** "Inspo es el paso 1. El resto ya lo tiene el harness en sus skills de diseño. Lo nuevo es que el paso 1 sea automático."

---

## Slide 9 — Paso 2: tres variantes, tú eliges

**Título:** No le pidas una. Pídele tres.

**Puntos:**
- El agente hace 3 propuestas distintas en una sola página
- Las comparas, también en el móvil
- La que eliges es **el objetivo**: a partir de ahí, todo se mide contra ella

**Figura:** Tres pantallas en fila (A, B, C), cada una con un estilo muy diferente. Una mano señala la B, que tiene un sello ámbar "objetivo".

**Nota del presentador:** "Elegir entre tres es mucho más fácil que describir lo que quieres."

---

## Slide 10 — Pasos 3 y 4: primero quieto, luego se mueve

**Título:** Primero la foto. Luego la película.

**Puntos:**
- Si se hace todo a la vez, salen mal las dos cosas
- **Primero:** composición, tipografía y espacios, sin animaciones
- **Cuando eso está aprobado:** se añade el movimiento

**Figura:** Dos fotogramas. Izquierda: una foto Polaroid de una web, quieta, con un ✓. Flecha. Derecha: la misma web en un rollo de película con líneas de movimiento.

**Nota del presentador:** "Es como en una casa: primero las paredes, después la decoración."

---

## Slide 11 — Paso 5: jueces que no construyeron

**Título:** Quien lo hizo no puede juzgarlo

**Puntos:**
- El agente que construyó siempre ve su trabajo mejor de lo que es
- **Tres jueces nuevos**, que no vieron cómo se hizo:
  - 🎯 ¿Hace lo que se pidió?
  - 📐 ¿Respeta el estilo del proyecto?
  - ✨ ¿Está a la altura de la referencia?
- Responden **sí o no**, sin notas. Las notas suben solas en cada ronda
- Se repite hasta que los tres dicen que sí

**Figura:** El robot constructor a un lado con su web. Al otro, tres jueces con toga y una venda en los ojos que solo ven la pantalla final, no el código. Cada uno levanta una paleta ✓ o ✗.

**Nota del presentador:** "Hay métodos que puntúan sobre 10. Nosotros pedimos sí o no a propósito: con notas, el juez acaba aprobando por cansancio."

---

## Slide 12 — Cuándo usar Inspo

**Título:** ¿Cuándo lo uso?

| ✅ Úsalo cuando… | ❌ No hace falta cuando… |
|---|---|
| Empiezas una pantalla nueva | Cambias un texto o un color suelto |
| "No se me ocurre nada" | Ya tienes un diseño aprobado que seguir |
| El resultado "huele a IA" | Es una herramienta interna sin diseño |
| Quieres ver cómo lo resuelven otros | |

**Figura:** Un semáforo partido en dos: verde a la izquierda con iconos de bombilla y pantalla en blanco; gris a la derecha con iconos de lápiz pequeño y plantilla.

**Nota del presentador:** "Sirve sobre todo para el bloqueo creativo, cuando no sabes por dónde empezar."

---

# BLOQUE B — sweep: que el agente no se distraiga

---

## Slide 13 — El problema: el agente se va por las ramas

**Título:** Le pides una cosa… y arregla otra

**Puntos:**
- El agente lee **todo** el proyecto antes de trabajar
- Encuentra notas viejas: "TODO: arreglar el login", "pendiente: Google Sign-In"
- Se pone a resolverlas **aunque nadie se lo pidió**
- En inglés lo llaman **"side quests"**: misiones secundarias

**Figura:** Un camino recto hacia una bandera (la tarea pedida). El robot se ha desviado por un sendero lateral persiguiendo post-its grises que vuelan. Estilo de mapa de videojuego. El desvío, en rojo suave.

**Nota del presentador:** "Como cuando vas a por pan y vuelves con media compra, pero sin pan."

---

## Slide 14 — Un ejemplo real

**Título:** El Google Sign-In fantasma

```mermaid
flowchart LR
  A[Plan inicial<br/>Email + Google] --> B[Cambio de idea<br/>solo Email]
  B --> C[Se construye<br/>solo Email ✓]
  C --> D[El plan NO se actualiza]
  D --> E[Sesión nueva:<br/>'¡Falta Google!']
  E --> F[El agente lo construye 😬]
```

**Figura:** Una línea de tiempo en 5 viñetas tipo cómic. En la última, el robot construyendo con entusiasmo un botón de Google que nadie quiere, y una persona con la mano en la frente. El documento del plan, amarillento y gris.

**Nota del presentador:** "El papel se quedó viejo y el agente se lo creyó. Esto pasa muchísimo."

---

## Slide 15 — Lo que cuesta

**Título:** Distraerse sale caro

**Cifras (según el estudio de Google citado en el vídeo):**
- **1 de cada 7** sesiones se topa con una nota obsoleta
- En **más del 80 %** de esos casos, nadie había pedido tocarla
- Una sesión distraída gasta:
  - **+70 %** de acciones
  - **+77 %** de tokens (dinero)
  - **más del doble** de tiempo

**Figura:** Tres barras dobles (enfocada en verde, distraída en rojo suave): acciones, tokens y tiempo. La de tiempo, la distraída, es el doble de alta. Un icono de reloj y otro de monedas.

**Nota del presentador:** "Y lo peor: como al final entrega lo que pediste, no te das cuenta del despilfarro."

---

## Slide 16 — Por qué pasa

**Título:** El agente se cree antes el papel que el código

**Puntos:**
- Si el documento y el código no coinciden, el agente sigue al **documento**
- Según el vídeo, **9 de cada 10 veces**
- Más causas:
  - Instrucciones (`CLAUDE.md`) demasiado largas
  - Reglas que se contradicen: el agente elige una al azar
  - Notas de memoria que nunca caducan

**Figura:** Una balanza. En un plato, un documento viejo y gris que pesa mucho. En el otro, el código real, que pesa poco. El robot mirando la balanza y señalando el documento.

**Nota del presentador:** "Para el agente, lo escrito es la verdad. Si lo escrito está mal, el agente se equivoca con total seguridad."

---

## Slide 17 — Qué es sweep

**Título:** sweep: la escoba del proyecto

**Puntos:**
- Busca notas, `TODO`, planes y specs **viejos**
- Los compara con **el código real** y con su historia
- Te enseña un informe y **tú decides**
- Lo que apruebas se guarda en un **archivo bajo llave** que el agente ya no lee

**Figura:** Una escoba verde barriendo papeles grises hacia una caja fuerte con candado. La caja tiene una etiqueta: "archivo". Al fondo, un escritorio limpio.

**Nota del presentador:** "No borra nada. Lo aparta a un sitio donde el agente no mira."

---

## Slide 18 — Cómo funciona, en 6 pasos

**Título:** Por dentro, de un vistazo

```mermaid
flowchart LR
  A[1. Buscar<br/>notas y specs] --> B[2. Comparar<br/>con código e historia]
  B --> C[3. Verificar<br/>un segundo agente]
  C --> D[4. Informe<br/>para ti]
  D --> E{¿Apruebas?}
  E -- sí --> F[5. Archivar]
  F --> G[6. Bloquear<br/>el archivo]
  E -- no --> H[Se queda igual]
```

**Figura:** Una cinta transportadora verde con 6 estaciones e iconos: lupa → dos hojas comparadas → segundo robot con gafas → informe con tres colores → caja → candado. En la estación 4, una persona con un sello "aprobado". Nada pasa de la 4 a la 5 sin su sello.

**Nota del presentador:** "El paso clave es el 4: tú tienes la última palabra. sweep nunca archiva solo."

---

## Slide 19 — El verificador "a ciegas"

**Título:** Un segundo agente que no sabe lo que piensa el primero

**Puntos:**
- El primer agente sospecha: "esta nota ya no vale"
- El segundo **solo recibe la pregunta**, sin la sospecha
  - ❌ "Creo que el bug #102 ya está arreglado, ¿verdad?"
  - ✅ "¿Sigue abierto el bug #102 en `auth.js`?"
- Así no le da la razón por inercia

**Figura:** Dos robots separados por una pared. El primero pasa por una rendija solo una tarjeta con una pregunta neutra. Detrás de él, un bocadillo con su sospecha que **no** pasa por la rendija, tachado.

**Nota del presentador:** "Es como un testigo: si le preguntas '¿verdad que era rojo?', te dirá que sí. Hay que preguntar '¿de qué color era?'."

---

## Slide 20 — El informe: tres cajas

**Título:** Todo lo que encuentra cae en una de tres cajas

| Caja | Qué significa | Qué pasa |
|---|---|---|
| 🗑️ **Obsoleto** | Probado: ya no vale | Se archiva **si tú apruebas** |
| ⚖️ **Conflicto** | El papel y el código dicen cosas distintas | **Decides tú** cuál manda |
| ❓ **Sin pruebas** | No está claro | **No se toca** |

**Figura:** Tres cajas de cartón en fila. La primera gris, con papeles arrugados. La segunda con una balanza dibujada. La tercera con un signo de interrogación y una cinta de "no tocar".

**Nota del presentador:** "Ante la duda, no se toca. Mejor una nota vieja que borrar algo bueno."

---

## Slide 21 — El archivo bajo llave

**Título:** Lo viejo no se borra: se encierra

**Puntos:**
- Lo aprobado se mueve a una carpeta de **archivo**
- Un bloqueo impide que el agente la lea o busque dentro
- Tú sí puedes abrirla cuando quieras
- Si algo se archivó por error, se devuelve a su sitio

**Figura:** Una carpeta dentro de una vitrina de cristal con candado. Una persona la mira tranquila desde fuera con una llave en la mano. El robot pasa de largo con una señal de "prohibido el paso" sobre la vitrina.

**Nota del presentador:** "Para ti es un archivo normal. Para el agente, es como si no existiera."

---

## Slide 22 — Además: cuatro reglas para que no vuelva a pasar

**Título:** Prevenir, no solo limpiar

**Puntos:**
1. **Si no coinciden, pregunta.** Si el plan y el código dicen cosas distintas, el agente para y te pregunta
2. **Cada tarea tiene estado.** Hecha, a medias o sin empezar
3. **Solo lo que se pide.** Lo que no se ha pedido, no se toca
4. **¿Ya existe?** Una idea nueva se compara con los planes que ya hay antes de programar

**Figura:** Cuatro señales de tráfico en fila, verde: un signo de interrogación, un semáforo de tres luces, una valla con "solo esto" y dos documentos que se superponen con una lupa.

**Nota del presentador:** "sweep limpia lo de antes. Estas cuatro reglas evitan que se ensucie otra vez."

---

## Slide 23 — ¿Quién manda: el plan o el código?

**Título:** Depende del estado de la tarea

```mermaid
flowchart TD
  A{¿Estado de la tarea?} --> B[✅ Hecha]
  A --> C[🔄 A medias]
  A --> D[⏳ Sin empezar]
  B --> E[Manda el CÓDIGO]
  C --> F[Manda el PLAN]
  D --> F
  E --> G{¿No coinciden?}
  F --> G
  G --> H[El agente PARA y PREGUNTA]
```

**Figura:** Un semáforo grande con tres luces. Verde ("hecha") apunta a un icono de código. Ámbar ("a medias") y gris ("sin empezar") apuntan a un icono de plan. Abajo, un robot levantando la mano para preguntar.

**Nota del presentador:** "Nuestro harness trabaja con 'primero se escribe el plan'. Esta regla lo hace compatible: el plan manda en lo pendiente y el código en lo terminado."

---

## Slide 24 — Una sesión limpia por tarea

**Título:** Planificar y construir, en sesiones distintas

**Puntos:**
- Una conversación larga acumula intentos fallidos y planes viejos
- Al pasar de **planificar** a **construir**, abre una sesión nueva
- El plan ya está escrito: la sesión nueva lo lee limpio

**Figura:** Dos pizarras. La de la izquierda, llena de tachones y flechas ("planificar"). Una flecha verde a la derecha, a una pizarra limpia con solo una lista corta ("construir").

**Nota del presentador:** "Empezar de cero no es perder el trabajo: el trabajo ya está en el documento."

---

## Slide 25 — Cuándo usar sweep

**Título:** ¿Cuándo paso la escoba?

| ✅ Pásala cuando… | Frecuencia |
|---|---|
| El agente hace cosas que no pediste | En cuanto lo notes |
| Terminas un proyecto o una fase grande | Al cerrar |
| Has cambiado de idea a mitad de camino | Después del cambio |
| Por higiene | Cada pocas semanas (el harness te lo recordará) |

**Figura:** Un calendario con algunas casillas marcadas con una pequeña escoba verde. Al lado, el robot con una alarma que dice "toca barrer".

**Nota del presentador:** "Como limpiar la casa: si lo haces de vez en cuando, nunca se acumula."

---

# CIERRE

---

## Slide 26 — Las dos juntas

**Título:** Una suma. La otra resta.

```mermaid
flowchart LR
  I[Inspo<br/>+ ideas reales] --> R((Agente<br/>enfocado y<br/>con criterio))
  S[sweep<br/>− ruido viejo] --> R
```

| | **Inspo** | **sweep** |
|---|---|---|
| Qué hace | Le **da** ejemplos de diseño | Le **quita** papeles viejos |
| Cuándo | Antes de diseñar | Cuando se distrae o al cerrar una fase |
| Quién decide | Tú eliges la variante | Tú apruebas qué se archiva |
| Coste | Gratis | Ahorra tokens y tiempo |

**Figura:** El robot en el centro, sereno. Desde la izquierda le llega una corriente ámbar de miniaturas de webs. Por la derecha salen papeles grises que se va llevando una escoba verde. Equilibrio visual.

**Nota del presentador:** "Un buen agente necesita buenas referencias y un escritorio limpio. Esto le da las dos cosas."

---

## Slide 27 — Lo que te llevas

**Título:** Tres ideas para hoy

**Puntos:**
- 🖼️ **Enséñale, no se lo describas.** Las referencias valen más que un prompt largo
- 🧹 **Lo viejo confunde.** Un documento desactualizado es peor que ninguno
- 🙋 **Tú decides.** Ni Inspo elige por ti ni sweep archiva sin permiso

**Figura:** Tres tarjetas grandes con un icono cada una: un marco con una imagen (ámbar), una escoba (verde) y una mano levantada (neutro).

**Nota del presentador:** "Ambas piezas se incorporan al harness en las próximas versiones. Si queréis Inspo hoy mismo, se conecta con una línea."

---

## Anexo (no es slide) — Conectar Inspo hoy

```bash
claude mcp add --transport http --scope user inspo https://inspomcp.dev/api/mcp
```

- `claude mcp add`: añade una herramienta (MCP) a Claude Code
- `--transport http`: la herramienta vive en internet; no se instala nada
- `--scope user`: queda disponible en todos tus proyectos
- Después, reinicia Claude Code

Fuente: [github.com/Nutlope/inspo](https://github.com/Nutlope/inspo)
