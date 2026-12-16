# Brief para diseño — «overview» en 6 diapositivas

## Para quién y qué tiene que salir

- **Público:** un alumno que ya usa Claude Code, pero no conoce `overview`.
- **Objetivo:** que al acabar entienda tres cosas:
  1. para qué sirve `/overview start`;
  2. qué pasa por dentro cuando lanza una revisión, como `code-review` o `security-scan`;
  3. qué le enseña el dashboard.
- **Formato:** 6 diapositivas, 16:9, con muy poco texto. Una idea por diapositiva y el diagrama manda.

## Estilo visual

- **3D isométrico, de cajitas.** Las zonas del proyecto son bloques o torres. Los archivos son cubos pequeños. El agente es un personaje-robot de línea, amable y sencillo.
- **Base del sistema «harness»:**
  - fondo blanco y cajas en gris casi blanco (`#F6F6F4`);
  - contorno de tinta `#1F2328` con trazo de 2–2,5 px;
  - tipografía Geist para el texto y Geist Mono para comandos, rutas y nombres de skill;
  - todo en español, tuteando y con frases cortas;
  - sin emojis. Solo se permiten ✓ ✗ →.
- **Colores de estado.** Siempre son los mismos y siempre van acompañados de una palabra, nunca solo el color:

  | Estado | Cara superior | Cara izquierda | Cara derecha | Significa |
  |---|---|---|---|---|
  | Verde | `#CFE8D6` | `#A9D3B5` | `#8BBF9A` | al día |
  | Ámbar | `#FBE7BF` | `#F2D08A` | `#E0B765` | se va quedando atrás |
  | Rojo | `#F7CFC9` | `#EBA79D` | `#D9877B` | pide revisión |
  | Gris, con contorno discontinuo | `#F6F6F4` | `#E3E3DF` | `#CFCFCA` | nunca revisado |

- **Preguntas y decisiones** en ocre (`#8F6312` sobre `#FBF4E6`). **Terminal** en oscuro (`#1F2328`, texto `#F2F2F0`): es la única pieza oscura.
- **Capturas reales del dashboard** para la diapositiva 5, en el repo:
  - `docs/img/readme/readme-21-overview.png` (vista general);
  - `docs/img/readme/readme-22-overview-panel.png` (panel de detalle).

---

## 1 · Portada

**Título:** overview
**Subtítulo:** Qué está revisado en tu proyecto, qué no, y qué toca revisar ahora.
**Chips en mono:** `start` · `record` · `scan` · `show`

**Diagrama:** una «ciudad» isométrica de 6 torres sobre una base gris. Cada torre es una zona del proyecto, con su nombre en una etiqueta pequeña:

| Torre | Estado | Altura |
|---|---|---|
| API | roja | la más alta |
| Frontend | ámbar | |
| Base de datos | verde | |
| Docs | gris discontinua | baja |
| Seguridad | verde | |
| Tests | ámbar | baja |

Debajo va la leyenda de los cuatro colores con su palabra. Al lado, el robot-agente mira la ciudad con una lupa.

**Notas del ponente:** overview es una skill que viene de serie con el harness. Divide tu proyecto en zonas y te dice cuáles están revisadas con el código que tienen hoy, no con el de hace un mes.

---

## 2 · `/overview start`: el proyecto baja a tierra

**Texto en pantalla:** Una vez, al empezar. Te pregunta lo que conviene decidir pronto y deja el mapa de zonas.

**Diagrama:** un flujo de izquierda a derecha con 4 bloques 3D unidos por flechas:

1. **Tú**: una burbuja de terminal con `> /overview start`.
2. **El agente lee**: el robot con un libro abierto, rodeado de cubitos de archivos (`README`, `package.json`, `api/`, `web/`). Debajo: «Comprueba antes de preguntar».
3. **Preguntas por rondas (máx. 7)**: un bloque ocre con dos bocadillos:
   - «¿Hay varios clientes en la misma base de datos?»
   - «¿Qué pasa si la sesión caduca a mitad de un formulario?»

   Cada una con su recomendación.
4. **El mapa**: un cubo-archivo `docs/overview/overview.json` del que salen 6 torres pequeñas, todas grises y discontinuas: «Al empezar, todo está sin revisar».

**Remate:** Se guarda en git: lo comparte todo el equipo.

**Notas del ponente:**
- Cada zona tiene sus archivos (por ejemplo `api/**`), las skills que la revisan (`code-review`, `security-scan`…) y cada cuántos días toca revisarla.
- Si una zona no aplica a tu stack (por ejemplo, IA), se oculta.

---

## 3 · Cada revisión deja huella

**Texto en pantalla:** Lanzas una revisión como siempre. overview la apunta sola.

**Diagrama:** tres bloques en línea:

1. **Terminal oscura:** `> /code-review`
2. **Un rayo, el hook:** «se dispara solo al terminar la skill».
3. **Un cubo-archivo grande:** `docs/overview/reviews/2026-11-09-code-review-a1b2c3.json`. Dentro, tres filas, cada una un cubito verde con su huella:
   - `api/users.py` → `3f9a1c` ✓
   - `api/auth.py` → `77be02` ✓
   - `web/App.tsx` → `c41d9e` ✓

**Segunda franja, debajo:** «Y si mañana cambias un archivo…». El cubito `api/users.py` se repite, ahora en rojo, con la huella tachada `3f9a1c` → `9d20e7` ✗ y el rótulo «ya no cuenta como revisado».

**Remate:** Revisado = revisado con el contenido de hoy.

**Notas del ponente:**
- La huella es el blob sha de git: si el contenido cambia, cambia la huella.
- Cada revisión es un archivo propio, así que dos ramas en paralelo no chocan al hacer merge.

---

## 4 · Una semana con overview (ejemplo)

**Texto en pantalla:** Así se mueven los colores en la vida real.

**Diagrama:** 4 columnas, una por día. Cada columna lleva una píldora con el día, una tarjeta 3D con lo que pasa, una flecha hacia abajo y la torre de la zona con su nuevo color:

| Día | Lo que pasa | Resultado |
|---|---|---|
| Lunes | Añades `POST /pedidos` en `api/orders.py` | Torre **API en rojo**: «endpoint nuevo sin revisar». Al abrir sesión, terminal: `overview: 1 zona en rojo (api-endpoints) — /overview scan` |
| Martes | Lanzas `/security-scan` en la PR | El hook lo apunta: torre **API en verde** ✓ |
| Miércoles | Cambias un CSS | Torre **Frontend en ámbar**: «cambio menor: avisa, no alarma» |
| Viernes | `/overview scan`: el robot-agente revisa los docs | Torre **Docs** con un punto rojo: «el README cita `npm run dev`, que no existe» |

**Leyenda abajo:** el rojo solo salta por lo que pesa: un endpoint, una tabla o migración, o un archivo de autenticación sin revisar.

**Notas del ponente:**
- Ámbar = falta revisar entre el 10 % y el 50 % de la zona, o ha pasado su plazo.
- Rojo = algo de peso sin revisar, o más de la mitad de la zona sin revisar.

---

## 5 · `/overview show`: el dashboard

**Texto en pantalla:** Todo el estado del proyecto en una página.

**Diagrama:** la captura `readme-21-overview.png` grande, inclinada en perspectiva 3D como una pantalla flotando, con 4 marcadores numerados:

1. **Salud global (0–100)** y cuántas zonas piden revisión.
2. **Los cuadrados son las zonas.** El tamaño va por peso y el color por estado.
3. **Al hacer clic**, se abre el detalle: archivos sin revisar, la skill recomendada (por ejemplo `/docs-review`) y si los docs cuadran con el código. Va como mini-captura de `readme-22-overview-panel.png`, saliendo del cuadrado de Docs.
4. **Tendencia semanal** de la salud y qué revisiones se lanzaron este mes.

**Remate:** Un HTML local: sin servidor, se abre con doble clic.

**Notas del ponente:** el dashboard se genera en `.rsc/overview/overview.html` y queda fuera de git. Para ver el estado en texto, sin abrir nada, está `/overview scan`.

---

## 6 · Cómo se monta en tu proyecto

**Texto en pantalla:** Tres pasos. Después, va solo.

**Diagrama:** a la izquierda, una terminal oscura con los tres pasos numerados:

```text
$ npx @damiangilgonzalez/harness@latest
→ Update this project ✓

> /overview start
✓ docs/overview/overview.json · 6 zonas

$ git add docs/overview && git commit
```

A la derecha, tres bloques 3D apilados en escalera, con el título «Y a partir de ahí…»:
- **Revisas como siempre** (`code-review`, `security-scan`): se apunta solo.
- **Abres sesión:** si hay algo en rojo, te avisa en una línea.
- **Quieres verlo:** `/overview show`.

**Remate (grande):** Lanzas `start` una vez. Lo demás va solo.

**Notas del ponente:**
- Sin `docs/overview/overview.json`, overview no hace nada: por eso el primer paso siempre es `start`.
- Si tu harness es de antes del 7 de noviembre de 2026, actualízalo primero.
