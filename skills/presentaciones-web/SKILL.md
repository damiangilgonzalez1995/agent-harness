---
name: presentaciones-web
description: "Use when building an interactive web presentation: one self-contained HTML deck (Bolt Slides engine, React) that opens with a double click or a shared link, with click-by-click builds, animated diagrams, an animated background and presenter mode, to sell a proposal or to teach a class. NOT an editable .pptx or a PDF (that is `presentations`), NOT the investor fundraising story (that is `pitch-deck`), NOT a written commercial proposal (that is `proposals`), NOT a landing page (that is `diseno-landing`)."
tags: [presentations, slides, web-deck, bolt-slides, animation]
recommends: [presentations, pitch-deck, proposals, course-builder, course-storytelling, replicate-images]
profiles: [ui, full]
origin: damiangil
---

# Presentaciones web con Bolt Slides

Genera una presentación en la que cada diapositiva es una página web adaptable (React), con dock de navegación, miniaturas, vista de cuadrícula, animaciones por clic, anotaciones y modo presentador. Se entrega como **un único archivo HTML** que funciona con doble clic, sin servidor, y opcionalmente publicado como enlace.

Motor: https://github.com/stackblitz/bolt-slides (MIT). Commit probado: `53b55bcf365dc2864fac29e7a5594213611142be`.

## Cuándo usar esta skill y cuándo no

- **Sí**: "presentación web", "deck web", "slides interactivas", "presentación para mandar por enlace", "presentación con gráficos que se animan", o cuando se quiera meter una maqueta navegable dentro de la presentación.
- **No**: un PowerPoint, un .pptx editable o un PDF imprimible (skill `presentations`); el relato para inversores (skill `pitch-deck`); una propuesta comercial escrita (skill `proposals`). Si piden solo "una presentación" sin más, preguntar en una línea si la quieren web (esta skill) o un archivo PowerPoint/PDF (`presentations`).

## Reglas de oro

1. **No tocar el motor.** `src/deck/` (Deck, Slide, Build, Reveal, DeckContext, icons, Annotator, useInView) y `src/styles/base.css` no se reescriben. Excepciones permitidas en `base.css`: la línea `@import` de fuentes y `color-scheme` de `html`.
2. **Contenido real, nunca la demo.** `src/App.tsx` es un ejemplo desechable: se borran todas sus diapositivas y se escribe la presentación desde cero. Ni nombres de empresa, cifras ni frases en inglés que vengan del ejemplo del motor.
3. **No inventar datos.** Cifras, nombres de clientes, citas y logos solo si los ha dado el usuario o salen de documentos/fuentes reales. Si falta un dato clave, se pregunta o se deja fuera.
4. **Todo en castellano** (salvo que pidan otro idioma), con `<html lang="es">`.
5. **Prohibido usar rayas (—) en los textos de las diapositivas y en las notas.** Usar comas, punto y coma, dos puntos o paréntesis. Tampoco usar "·" como separador decorativo en exceso.
6. **Nada técnico para el cliente.** Si la presentación es para un cliente, no se le plantean preguntas técnicas en las diapositivas.
7. **Centrar lo que va solo.** Una diapositiva sin elemento visual lateral (imagen, `Split`, `BrowserFrame`, gráfico al lado) va centrada con `<Slide center>` **y además** `style={{ marginInline: 'auto' }}` en cada `.display`, `.headline`, `.lead` y `.subhead`: esas clases tienen ancho máximo y, sin ese margen, el bloque se queda pegado a la izquierda aunque el texto esté centrado.

## Paso 0. Entender el encargo

Antes de construir, tener claro (preguntar con AskUserQuestion solo lo que falte, en una sola tanda):

- Tema y objetivo (propuesta comercial, formación, charla, informe, pitch).
- Audiencia (cliente concreto, directivos, alumnos, evento).
- Duración aproximada o nº de diapositivas.
- Datos, cifras, documentos o enlaces de partida.
- Marca: el estilo por defecto de esta skill, sin logo de ninguna empresa. Si piden una marca concreta, pedir colores/logo o sacarlos de su web.
- Si quiere notas de orador.

Si hay documentos adjuntos o en una carpeta conectada, leerlos primero y construir con ese contenido.

Tamaño orientativo: 5 min → 6-8 diapositivas; 10 min → 10-14; 20 min → 16-20; 30+ min → usar `<Section>` cada 5-7 diapositivas.

## Paso 1. Preparar el proyecto

Ejecuta el script de esta skill desde la carpeta donde va el deck (la ruta base de la skill aparece al cargarla):

```bash
node <skill>/scripts/crear-deck.mjs deck-<tema>            # estilo claro: crema, verde y serif
node <skill>/scripts/crear-deck.mjs deck-<tema> --oscuro   # estilo nocturno: fondo oscuro y acento dorado
```

Clona Bolt Slides en la versión probada, instala dependencias, crea `vite.single.config.ts` (salida en un solo HTML) y aplica el estilo en `src/styles/tokens.css`, `base.css` e `index.html`. Necesita git y Node 18+. Hecho cuando imprime `ok → proyecto listo`. Si GitHub no responde, díselo al usuario; el motor no se improvisa.

## Paso 2. Ajustar el estilo

`--oscuro` encaja con temas de tecnología, espacio o producto, y con cualquier deck que tenga que impresionar. Para una marca concreta, cambia solo los valores de `:root` en `tokens.css` (colores y fuentes de la marca, con su `@import` en la línea 1 de `base.css`) e indica al usuario de dónde salen.

En `index.html`, pon el `<title>` real y cambia el emoji del favicon por uno acorde al tema.

### Paleta de referencia (para visuales propios)

Crema `#F9F7F3`, crema profunda `#F1ECE3`, marrón `#BAAB94`, marrón suave `#D4C9B8`, marrón profundo `#8E7E66`, verde `#507255`, verde profundo `#3A5440`, tinta `#050609`, tinta suave `#2B2C2F`. En componentes nuevos usar siempre `var(--…)`, nunca hex directos; el marrón se puede usar como `color-mix(in srgb, var(--fg-faint) …)`.

### Estilo de titulares

- Titulares en Cormorant Garamond (ya lo hace `--font-head`). Cuerpo y cifras en Inter.
- Cada titular con un acento: parte en tinta y una palabra o fragmento en `<span className="accent-text">` (verde) o en cursiva marrón con `<em style={{ color: 'var(--fg-faint)' }}>`. No mezclar los dos en el mismo titular salvo portada y cierre.
- Titulares cortos, declarativos, en minúscula de frase. Evitar fórmulas tipo "No es X, es Y" y frases grandilocuentes.
- Sin emojis en las diapositivas.

### Que impresione

- Cada diapositiva de contenido lleva un visual: diagrama, imagen o maqueta. Una diapositiva solo con texto o una rejilla de tarjetas quietas se percibe pobre.
- Los procesos se cuentan con `<Build>`: cada clic enciende el siguiente paso del diagrama (flujos que se iluminan, piezas que entran, flechas con un punto que viaja).
- Si algo técnico importa (una llamada a una API, un comando), se enseña real: la petición, la respuesta y el resultado, paso a paso.
- Un fondo vivo (un componente fijo detrás del `<Deck>` con un degradado o partículas que se mueven despacio) da profundidad a todo el deck.
- Explicaciones directas y en lenguaje llano; las metáforas solo si son obvias para cualquiera.
- Si la presentación menciona una web o un archivo, pon un botón `<a href target="_blank">` que lo abra.

## Paso 3. Escribir la presentación en `src/App.tsx`

Borrar todo el contenido de `<Deck>` y los helpers de la demo que no se usen. Cada hijo directo de `<Deck>` es una diapositiva. Importar solo los componentes que se usen.

### Piezas disponibles

- **`<Slide>`**: diapositiva libre. Props: `center`, `full`, `nav="Etiqueta"`, `notes="…"`.
- **`<Cover>`**: portada genérica (`kicker`, `title`, `subtitle`, `foot` son texto; `image` opcional). Para más control (chips, iconos, ilustración) la portada se puede hacer con `<Slide center>`.
- **Estructura**: `Agenda` (índice), `Section` (divisor de capítulo), `Split` (texto + visual, `flip`), `Bento` (rejilla asimétrica de teselas con `c`/`r`).
- **Datos**: `StatGrid`, `BigNumber` (una cifra enorme con `CountUp`), `Table` (máx. 5 columnas, 7 filas), `BarChart` / `LineChart` / `DonutChart` (desde `./components/Charts`), `VisualDashboard` (ejemplo de maqueta).
- **Relato**: `Quote`, `Contrast` (antes/después), `Comparison` (tabla nosotros vs otros), `Timeline`, `Steps` (proceso numerado), `Chat`.
- **Producto**: `CodeWindow`, `BrowserFrame` (marco de navegador para maquetas), `Pricing`, `Team`.
- **Detalle**: `TiltCard`, `SpotlightCard`, `Marquee`, `Accordion`, `Tabs`, `Globe`.
- **Clases de texto**: `.display .headline .lead .subhead .kicker .figure .accent-text .rule`. Utilidades: `.cols` (columnas que se adaptan), `.appmock`, `.hide-narrow`.
- **Animación**: `<Build at={n}>` muestra contenido en el clic n (las flechas avanzan y retroceden por los pasos); `<Reveal>` anima al entrar.

Antes de usar un componente, mirar su archivo en `src/components/` para ver sus props exactas.

### Cuándo usar cada componente especial (si no se cumple, no aparece)

- `Chat`: solo si el producto o la solución tiene interfaz conversacional real (asistentes, agentes, Claude). En formaciones de IA encaja bien para mostrar un prompt real y su respuesta.
- `Pricing`: solo si el precio es parte de la propuesta (paquetes, créditos, formación).
- `Team`: propuestas comerciales y licitaciones; no en formaciones ni informes.
- `Section`: solo en presentaciones de ~12 diapositivas o más.
- `BigNumber`: como mucho una por presentación, con una cifra real y su fuente en `foot`.
- `Contrast`: cuando hay un antes/después real (proceso actual vs con IA).
- `Agenda`: formaciones y presentaciones largas; un pitch de 8 diapositivas no lo necesita.
- `Globe`: solo si la historia es geográfica de verdad, con ubicaciones reales.

Las piezas de trabajo habitual son `Slide`, `Cover`, `Split`, `Bento`, `StatGrid` y las clases de texto. Cada componente especial, como mucho una vez. No hay dos diapositivas seguidas con la misma forma.

### Estructuras recomendadas

- **Propuesta comercial**: Portada → Contexto del cliente → Problema (Contrast) → Enfoque → Fases (Steps o Timeline) → Entregables (Bento) → Inversión (Pricing, si aplica) → Equipo (Team) → Próximos pasos (cierre centrado con contacto).
- **Formación IA**: Portada → Agenda → Por qué ahora → Bloques de la sesión (Section si es larga) → Ejemplo práctico (Chat o CodeWindow con un caso real del alumno) → Ejercicio (Steps) → Resumen y recursos → Cierre.
- **Charla / conferencia**: Portada → gancho (BigNumber o Quote) → 3-4 ideas, una por diapositiva, con Build → caso real (Split con BrowserFrame) → cierre con llamada a la acción.

### Escritura

- Una idea por diapositiva. Titular corto; cuerpo de 1 a 3 frases.
- Kickers de 1 a 3 palabras.
- Notas de orador (`notes`) solo si el usuario las quiere, o si es una charla.
- Cerrar siempre con una diapositiva de cierre: resumen o próximos pasos (y contacto solo si el usuario lo da).

### Adaptable, sin recortes

- Las diapositivas no hacen scroll: lo que no cabe se corta. Si no cabe, se divide en dos.
- Nunca `repeat(3, 1fr)` a mano: usar `.cols` o `repeat(auto-fit, minmax(min(240px, 100%), 1fr))`.
- Sin alturas fijas en el contenido; solo en paneles de imagen.

### Componentes nuevos

Se pueden crear en `src/components/` si hace falta (un Gantt, una maqueta de móvil, un kanban). Requisitos: solo variables `var(--…)`, adaptable a móvil, animado con `Reveal`/`Build`/`useInView`, respetando `prefers-reduced-motion`, y **sin dependencias nuevas** (React + CSS + SVG).

## Paso 4. Compilar y revisar

```bash
npx tsc --noEmit && npx vite build --config vite.single.config.ts
```

El resultado es `dist-single/index.html`, un solo archivo que se abre con doble clic.

**Revisión visual obligatoria.** La primera vez, instala Playwright en el deck (`npm i -D playwright && npx playwright install chromium`). Después, desde la carpeta del deck:

```bash
node <skill>/scripts/capturas.mjs                 # escritorio, 1440×810
node <skill>/scripts/capturas.mjs --movil         # móvil, 390×844
```

Recorre todas las diapositivas pulsando → (así salen también los pasos de `Build`), guarda las capturas en `capturas/` y lista los errores de consola. Mira las capturas y comprueba:

- [ ] Ningún resto de la demo ni texto en inglés que no toque.
- [ ] Ninguna raya (—) en el texto: `grep -n "—" src/App.tsx` debe salir vacío.
- [ ] Nada se corta ni se sale, ni en escritorio ni en móvil.
- [ ] Las diapositivas sin visual lateral están centradas (titular y bloque).
- [ ] Cada componente especial cumple su condición de uso.
- [ ] Ninguna marca ni logo que el usuario no haya pedido.
- [ ] Título de pestaña y favicon puestos; `lang="es"`.
- [ ] `errores: ninguno`.

Corrige y recompila hasta que todo esté en verde.

## Paso 5. Entregar

Da al usuario la **ruta absoluta completa** de `dist-single/index.html` y cómo se usa: flechas o espacio para avanzar; `G` cuadrícula; `S` miniaturas; `A` anotar; `F` pantalla completa; `P` modo presentador; `H` oculta la interfaz. Para cambios posteriores: editar `src/App.tsx`, recompilar y volver a revisar.

## Limitaciones a comentar si salen

- No exporta a PowerPoint ni a PDF de forma fiable. Si lo necesitan como archivo editable, usar la skill `presentations`.
- La interfaz del motor (botones del dock, modo presentador) está en inglés y no se traduce para no tocar el motor.
- El cliente no puede editarla sin programar; los cambios se piden a Claude.