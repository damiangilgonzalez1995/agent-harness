# Guion: Skills de interfaz para gente no técnica

**Duración estimada:** 20-30 minutos
**Audiencia:** Personas que trabajan con agentes de IA pero no son desarrolladores
**Objetivo:** Que sepan qué skill pedir y cuándo, sin tener que recordar nombres

---

## Slide 1 — Portada

**Título:** Diseñar pantallas con tu agente de IA
**Subtítulo:** Sin ser diseñador, sin adivinar qué pedir

**Figura:** Una persona hablando con un robot, y entre los dos una pantalla de móvil/web que se está construyendo. Estilo limpio, colores suaves, sin texto dentro de la figura.

---

## Slide 2 — El problema

**Título:** El agente sabe mucho, pero tú no sabes qué pedirle

**Puntos:**
- Hay más de 30 skills de diseño
- Se solapan
- No sabes cuál elegir
- Si pides mal, el resultado es peor

**Figura:** Un menú con 30 opciones desordenadas, con una persona confusa delante. Flechas que van en todas direcciones. Sensación de caos.

**Nota del presentador:** "¿Os ha pasado que le pedís algo al agente y hace algo completamente diferente? Muchas veces es porque no supimos qué pedir."

---

## Slide 3 — La solución: un flujo con orden

**Título:** Un paso detrás de otro

**Puntos:**
- No eliges tú la skill
- El flujo decide por ti
- Solo tienes que decir qué quieres conseguir

**Figura:** Una escalera de 8 peldaños, cada uno con un icono simple:
1. 📋 Contexto
2. 🧭 Dirección
3. ✨ Espectáculo
4. 🎬 Movimiento
5. 🔧 Pulido
6. 🎨 Originalidad
7. 🧠 Psicología
8. 💥 Casos extremos

Flecha que sube de abajo a arriba. Al final, una pantalla terminada.

---

## Slide 4 — Paso 0: Contexto

**Título:** ¿Para quién es esto?

**Pregunta que responde:** "¿El agente sabe qué estamos construyendo?"

**Cuándo:** Una sola vez, al empezar el proyecto (no en cada pantalla)

**Qué pedir:** `/impeccable init`

**Qué hace:**
- Te pregunta para quién es el producto
- Qué problema resuelve
- Qué restricciones hay
- Guarda un documento que leen todas las demás skills

**Figura:** Un formulario sencillo con 3 preguntas (iconos de persona, problema, límites) y una flecha que lleva a un documento llamado "PRODUCT.md". El documento tiene un check verde.

**Nota del presentador:** "Esto solo se hace una vez. Si no lo haces, el agente diseña a ciegas."

---

## Slide 5 — Paso 1: Dirección

**Título:** ¿Qué estamos construyendo?

**Pregunta que responde:** "¿Es una landing o es otra cosa?"

**Dos caminos:**

| Si es... | Usa |
|---|---|
| Landing, web de marketing, página de venta | `diseno-landing` |
| Dashboard, app, prototipo, cualquier otra cosa | `ingeniero-diseno-web` |

**Figura:** Una bifurcación en el camino. A la izquierda, una landing con hero y CTA. A la derecha, un dashboard con gráficos y tablas. Cada camino tiene su etiqueta.

**Nota del presentador:** "No mezcléis. Una landing tiene reglas de negocio (oferta, objeciones). Un dashboard tiene reglas de usabilidad."

---

## Slide 6 — Paso 2: Espectáculo (opcional)

**Título:** ¿Tiene que impresionar?

**Pregunta que responde:** "¿Es un lanzamiento, un portafolio, algo que tiene que brillar?"

**Cuándo SÍ:** Portafolio, lanzamiento de producto, página de evento
**Cuándo NO:** Dashboard de uso diario, herramienta interna, admin

**Qué pedir:** `sitios-calidad-premio`

**Figura:** Dos pantallas lado a lado. La de la izquierda es funcional pero sobria. La de la derecha tiene animaciones, parallax, efectos de scroll. Una etiqueta dice "El espectáculo se paga en cada uso".

**Nota del presentador:** "Si es algo que la gente usa todos los días, el espectáculo cansa. Reservadlo para lo que se ve una vez."

---

## Slide 7 — Paso 3: Movimiento

**Título:** ¿Se mueve? ¿Cómo?

**Pregunta que responde:** "¿Esto necesita animación?"

**La regla de oro:** El mejor movimiento a veces es ninguno.

**Tabla de síntomas:**

| Noto que... | Pido |
|---|---|
| Quiero animar algo | `animar` |
| Hay varias cosas moviéndose a la vez y parece caos | `choreograph` |
| La animación va a trompicones | `animation-performance` |
| La app se siente lenta por tanto movimiento | `remove-animations` |
| No sé cómo se llama el efecto que quiero | `vocabulario-animacion` |

**Figura:** Un diagrama con un elemento central (un botón) y flechas que salen hacia distintos estados: "entra", "pulsa", "sale". Cada flecha tiene una curva de easing dibujada.

---

## Slide 8 — Paso 4: Pulido

**Título:** ¿Está listo para publicar?

**Pregunta que responde:** "¿Qué falta por revisar antes de enseñarlo?"

**Cadena recomendada:**
1. `impeccable critique` — ¿Qué falla en la UX? (puntuado)
2. `impeccable audit` — Accesibilidad, rendimiento, responsive (P0 a P3)
3. `impeccable polish` — La pasada final
4. `revision-interfaz` — Layout, tipografía, colores, redacción

**Figura:** Una lupa que pasa por una pantalla. Debajo, una lista de checks con colores: rojo (bloqueante), naranja (debería arreglarse), verde (ok). Al final, un sello de "Listo".

**Nota del presentador:** "No publiquéis sin pasar al menos el audit. Os ahorra el 80% de las quejas."

---

## Slide 9 — Paso 5: Originalidad

**Título:** ¿Parece hecho por IA?

**Pregunta que responde:** "¿Por qué esto parece igual que todas las webs de SaaS?"

**Síntomas:**
- Colores genéricos (azul/morado)
- Ilustraciones de "personas felices trabajando"
- Textos con muletillas de IA
- Todo muy simétrico y predecible

**Qué pedir:** `tastemaker` o `impeccable critique`

**Figura:** Dos pantallas. La de la izquierda tiene el "look de IA": degradado azul-morado, ilustración genérica, botón "Get Started". La de la derecha tiene personalidad: colores propios, foto real, copy directo. Una flecha va de una a otra con el texto "tastemaker".

---

## Slide 10 — Paso 6: Psicología

**Título:** ¿Se entiende? ¿Se retiene?

**Dos preguntas:**

| Pregunta | Skill |
|---|---|
| ¿Qué ve el ojo primero? ¿Cómo se agrupan las cosas? | `leyes-de-percepcion` |
| ¿Por qué la gente abandona a mitad del flujo? | `leyes-de-retencion` |

**Figura:** Un formulario de checkout con 5 pasos. Una línea roja marca dónde abandona la gente (paso 3). Al lado, una lista: "Demasiadas opciones (Hick)", "Botón muy pequeño (Fitts)", "No ve el progreso (Zeigarnik)".

**Nota del presentador:** "Estas skills no diseñan: diagnostican. Os dicen POR QUÉ algo no funciona."

---

## Slide 11 — Paso 7: Casos extremos

**Título:** ¿Qué pasa con el peor dato?

**Pregunta que responde:** "¿Aguanta nombres de 200 caracteres? ¿Listas vacías? ¿Emoji?"

**Qué pedir:** `break-ui`

**Qué hace:**
- Alimenta el componente con datos extremos
- Lista todo lo que se rompe
- Propone cómo arreglarlo

**Figura:** Una tarjeta de usuario con un nombre larguísimo que se sale del recuadro, un avatar roto, y un número negativo en el contador. Flechas rojas señalan cada problema.

**Nota del presentador:** "Esto va al final, cuando la pantalla ya está bien en el caso feliz. No antes."

---

## Slide 12 — Resumen: el flujo completo

**Título:** De cero a publicar

**Figura:** El mismo diagrama de 8 pasos del Slide 3, pero ahora con las skills escritas en cada peldaño:

```
0. Contexto         → /impeccable init
1. Dirección        → diseno-landing | ingeniero-diseno-web
2. Espectáculo      → sitios-calidad-premio (opcional)
3. Movimiento       → animar, choreograph, animation-performance...
4. Pulido           → critique → audit → polish → revision-interfaz
5. Originalidad     → tastemaker
6. Psicología       → leyes-de-percepcion, leyes-de-retencion
7. Casos extremos   → break-ui
```

Al final: "Hecho = captura en el navegador del usuario"

---

## Slide 13 — Chuleta: "Tengo este problema"

**Título:** No recuerdo los nombres. ¿Qué pido?

**Figura:** Tabla visual de dos columnas, con iconos:

| 😕 Noto que... | 💬 Pido |
|---|---|
| No sé qué aspecto quiero | `ingeniero-diseno-web` |
| Es una landing | `diseno-landing` |
| No sé cómo se llama este efecto | `vocabulario-animacion` |
| Quiero animar algo | `animar` |
| La animación va lenta | `animation-performance` |
| Hay demasiado movimiento | `remove-animations` |
| Parece una web en el móvil | `mobile-native` |
| Parece hecho por IA | `tastemaker` |
| La gente abandona el flujo | `leyes-de-retencion` |
| Revísame todo antes de publicar | `impeccable audit` |
| ¿Qué pasa con datos raros? | `break-ui` |

**Nota del presentador:** "Esta es la slide que os lleváis. Ponedla en algún sitio visible."

---

## Slide 14 — Cuándo NO usar estas skills

**Título:** Esto no es para todo

**No uses skills de interfaz si:**
- Estás escribiendo backend (usa `secure-coding`, `backend-python`...)
- Estás arreglando un bug de lógica (usa `systematic-debugging`)
- Estás haciendo una CLI (no hay pantalla)
- Estás escribiendo documentación (usa `technical-writing`)

**Figura:** Cuatro iconos tachados: servidor, terminal, bicho, documento. Debajo: "Estas skills son para PANTALLAS".

---

## Slide 15 — Cómo empezar hoy

**Título:** Tres cosas que podéis hacer ahora

1. **Si tenéis un proyecto de front sin PRODUCT.md:**
   Decid al agente: "Ejecuta `/impeccable init`"

2. **Si tenéis una pantalla que "no se siente bien":**
   Decid: "Usa `emil-design-eng` para revisar esto"

3. **Si vais a publicar algo:**
   Decid: "Pasa `impeccable audit` antes de publicar"

**Figura:** Tres tarjetas con las tres acciones, cada una con un icono (cohete, lupa, check).

---

## Slide 16 — Cierre

**Título:** Resumen en una frase

**Texto grande:** "No memorices skills. Describe el problema y deja que el flujo elija."

**Figura:** Una persona hablando con un robot. El bocadillo de la persona dice "Esto no se siente bien". El bocadillo del robot dice "Voy a usar emil-design-eng y luego revision-interfaz".

---

## Anexo: Diagramas para generar

Pásale estas descripciones a Claude Design o a tu herramienta de diagramas:

### Diagrama A — El flujo de 8 pasos
"Escalera vertical de 8 peldaños, de abajo a arriba. Cada peldaño tiene un número (0-7), un icono y una palabra. Colores pastel. Estilo minimalista. Al final de la escalera, una pantalla de móvil con un check."

### Diagrama B — La bifurcación landing vs dashboard
"Un camino que se divide en dos. A la izquierda, una landing con hero grande y botón CTA. A la derecha, un dashboard con sidebar y gráficos. Estilo flat, sin texto dentro."

### Diagrama C — La chuleta de síntomas
"Tabla de dos columnas con iconos. Columna izquierda: emojis de confusión. Columna derecha: nombres de skills en monospace. Fondo claro, bordes redondeados."

### Diagrama D — El antes y después de tastemaker
"Dos pantallas lado a lado. La izquierda es genérica (degradado azul-morado, ilustración de personas, botón 'Get Started'). La derecha tiene personalidad (colores únicos, foto real, copy directo). Una flecha grande entre las dos."

### Diagrama E — Break-ui en acción
"Una tarjeta de perfil de usuario con tres errores visibles: nombre larguísimo que se sale, avatar roto (icono de imagen rota), contador con número negativo. Flechas rojas señalan cada error."
