---
name: presentaciones-web
description: "Use when building an interactive web presentation: one self-contained HTML deck (Bolt Slides engine, React) that opens with a double click or a shared link, with click-by-click builds, animated diagrams, an animated background and presenter mode, to sell a proposal or to teach a class. NOT an editable .pptx or a PDF (that is `presentations`), NOT the investor fundraising story (that is `pitch-deck`), NOT a written commercial proposal (that is `proposals`), NOT a landing page (that is `diseno-landing`)."
tags: [presentations, slides, web-deck, bolt-slides, animation]
recommends: [presentations, pitch-deck, proposals, course-builder, course-storytelling, replicate-images]
profiles: [ui, full]
origin: damiangil
---

# Presentaciones web con Bolt Slides

Cada diapositiva es una página web adaptable (React) con dock de navegación, miniaturas, cuadrícula, animaciones por clic, anotaciones y modo presentador. Se entrega como **un único HTML** que funciona con doble clic, sin servidor, y opcionalmente publicado como enlace.

Motor: https://github.com/stackblitz/bolt-slides (MIT), commit probado `53b55bcf365dc2864fac29e7a5594213611142be`. Se clona en el proyecto del usuario; esta skill no lo copia.

## Cuándo usar esta skill y cuándo no

- **Sí**: "presentación web", "deck web", "slides interactivas", "presentación para mandar por enlace", "clase con gráficos que se animan", o una maqueta navegable dentro de la presentación.
- **No**: un PowerPoint, un .pptx editable o un PDF imprimible (`presentations`); el relato para inversores (`pitch-deck`); una propuesta comercial escrita (`proposals`). Si piden solo "una presentación", preguntar en una línea si la quieren web (esta skill) o un archivo PowerPoint/PDF (`presentations`).

## Reglas de oro

1. **No tocar el motor.** `src/deck/` (Deck, Slide, Build, Reveal, DeckContext, icons, Annotator, useInView) y `src/styles/base.css` no se reescriben. Excepciones en `base.css`: la línea `@import` de fuentes y `color-scheme` de `html`.
2. **Contenido real, nunca la demo.** `src/App.tsx` es un ejemplo desechable: se borran todas sus diapositivas y se escribe la presentación desde cero. Ni nombres de empresa, cifras ni frases en inglés que vengan del ejemplo del motor.
3. **No inventar datos.** Cifras, nombres, citas y logos solo si los ha dado el usuario o salen de fuentes reales. Si falta un dato clave, se pregunta o se deja fuera.
4. **Todo en castellano** (salvo que pidan otro idioma), con `<html lang="es">`.
5. **Prohibido usar rayas (—) en los textos de las diapositivas y en las notas.** Usar comas, punto y coma, dos puntos o paréntesis. Tampoco "·" como separador decorativo en exceso.
6. **Centrar lo que va solo.** Una diapositiva sin elemento visual lateral (imagen, `Split`, `BrowserFrame`, gráfico al lado) va con `<Slide center>` **y además** `style={{ marginInline: 'auto' }}` en cada `.display`, `.headline`, `.lead` y `.subhead`: esas clases tienen ancho máximo y, sin ese margen, el bloque queda pegado a la izquierda aunque el texto esté centrado.
7. **Sin estilo por defecto.** El tema sale del proyecto o se elige con el usuario (Paso 1); nunca se cae en `clasico`.
8. **Movimiento con medida.** Todo deck lleva un fondo animado y los procesos van con `Build`; el fondo se queda quieto con `prefers-reduced-motion` y no resta legibilidad (Paso 2).

## Paso 0. Entender el encargo

Preguntar con AskUserQuestion (o en el chat si no existe) solo lo que falte, en una sola tanda:

- **Modo**: vender (propuesta, dossier, cliente) o enseñar (clase, taller, formación). Si el encargo no lo dice, se infiere; una charla o un informe se tratan como el modo que más se parezca. **Se lee solo la guía de ese modo**: [references/venta.md](references/venta.md) o [references/ensenanza.md](references/ensenanza.md).
- Tema y objetivo, y audiencia (con su nivel, si se enseña).
- Duración o número de diapositivas. Orientativo: 5 min → 6-8 diapositivas; 10 → 10-14; 20 → 16-20; 30 o más → `<Section>` cada 5-7.
- Datos, cifras, documentos o enlaces de partida (leerlos primero y construir con ellos).
- Marca: colores y logo si la hay, o su web; si no, se elige tema en el Paso 1.
- Si quiere notas de orador.

Hecho cuando se sabe el modo y se ha leído su guía.

## Paso 1. Elegir el tema y preparar el proyecto

1. **Tema.** Si el proyecto tiene `DESIGN.md` o identidad en `docs/wiki/brand/`, los colores y fuentes salen de ahí. Si no, preguntar con los temas propios (`node <skill>/scripts/crear-deck.mjs --temas` los lista): `noche` (oscuro, azul sobre casi negro; tecnología, producto, sala con poca luz) o `dia` (claro, blanco azulado con acento magenta; proyector, sala con luz, texto largo), o los colores de su marca. **`clasico` (crema, verde y serif) solo si el usuario lo pide con palabras**: es justo el aspecto genérico de la IA.
2. **Script.** Desde la carpeta donde va el deck (la ruta de la skill aparece al cargarla):

```bash
node <skill>/scripts/crear-deck.mjs deck-<tema> --tema noche   # o dia, o clasico si lo piden
```

Clona Bolt Slides en la versión probada, instala dependencias, crea `vite.single.config.ts` (salida en un solo HTML) y aplica el tema en `src/styles/tokens.css`, `base.css` e `index.html`. Necesita git y Node 18+. Sin `--tema` usa `noche` y avisa: quiere decir que nadie preguntó. `--oscuro` y `--claro` valen como atajos de `noche` y `dia`. Hecho cuando imprime `ok → proyecto listo`; si GitHub no responde, díselo al usuario: el motor no se improvisa.
3. **Marca concreta.** Cambiar solo los valores de `:root` en `tokens.css` (colores y fuentes de la marca, con su `@import` en la línea 1 de `base.css`) e indicar de dónde salen. El texto sobre el fondo debe seguir en 4.5:1.
4. En `index.html`, poner el `<title>` real y cambiar el emoji del favicon por uno del tema.

En componentes nuevos, solo `var(--…)`, nunca hex directos. Titulares cortos, declarativos, en minúscula de frase; un acento por titular con `<span className="accent-text">`; sin emojis; evitar "No es X, es Y".

## Paso 2. Fondo y movimiento

Cada diapositiva de contenido lleva un visual (diagrama, imagen o maqueta); una con solo texto o una rejilla de tarjetas quietas se percibe pobre. Los procesos se cuentan con `<Build>`: cada clic enciende el siguiente paso. Si algo técnico importa (una llamada, un comando), se enseña real: petición, respuesta y resultado, paso a paso. Si se menciona una web o un archivo, un botón `<a href target="_blank">` que lo abra.

Elige un fondo y los diagramas de [references/fondos-y-diagramas.md](references/fondos-y-diagramas.md) (código compilado contra el motor). Hecho cuando el deck monta un componente con `data-fondo` antes de `<Deck>`.

## Paso 3. Escribir la presentación en `src/App.tsx`

Borrar el contenido de `<Deck>` y los helpers de la demo que no se usen. Cada hijo directo de `<Deck>` es una diapositiva. Importar solo lo que se use y mirar el archivo del componente en `src/components/` para ver sus props exactas.

### Piezas disponibles

- **`<Slide>`**: diapositiva libre. Props: `center`, `full`, `nav="Etiqueta"`, `notes="…"`.
- **`<Cover>`**: portada genérica (`kicker`, `title`, `subtitle`, `foot` son texto; `image` opcional). Para más control, la portada se hace con `<Slide center>`.
- **Estructura**: `Agenda` (índice), `Section` (divisor de capítulo), `Split` (texto + visual, `flip`), `Bento` (rejilla asimétrica con `c`/`r`).
- **Datos**: `StatGrid`, `BigNumber` (cifra enorme con `CountUp`), `Table` (máx. 5 columnas, 7 filas), `BarChart` / `LineChart` / `DonutChart` (de `./components/Charts`), `VisualDashboard` (ejemplo de maqueta).
- **Relato**: `Quote`, `Contrast` (antes/después), `Comparison`, `Timeline`, `Steps` (proceso numerado), `Chat`.
- **Producto**: `CodeWindow`, `BrowserFrame` (marco de navegador para maquetas), `Pricing`, `Team`.
- **Detalle**: `TiltCard`, `SpotlightCard`, `Marquee`, `Accordion`, `Tabs`, `Globe`.
- **Clases de texto**: `.display .headline .lead .subhead .kicker .figure .accent-text .rule`. Utilidades: `.cols` (columnas que se adaptan), `.appmock`, `.hide-narrow`.
- **Animación**: `<Build at={n}>` muestra contenido en el clic n (las flechas avanzan y retroceden por los pasos); `<Reveal>` anima al entrar.

### Cuándo usar cada componente especial (si no se cumple, no aparece)

- `Chat`: solo si hay interfaz conversacional real (asistentes, agentes); para mostrar un prompt real y su respuesta.
- `Section`: solo en presentaciones de ~12 diapositivas o más.
- `BigNumber`: como mucho una, con cifra real y su fuente en `foot`.
- `Agenda`: clases y presentaciones largas; un pitch de 8 diapositivas no la necesita.
- `Globe`: solo si la historia es geográfica de verdad, con ubicaciones reales.
- `Pricing`, `Team`, `Comparison`, `Contrast`: condiciones de venta en [references/venta.md](references/venta.md).

Las piezas de trabajo habitual son `Slide`, `Cover`, `Split`, `Bento`, `StatGrid` y las clases de texto. Cada componente especial, como mucho una vez. No hay dos diapositivas seguidas con la misma forma. Una charla va: portada → gancho (`BigNumber` o `Quote`) → 3-4 ideas, una por diapositiva, con `Build` → caso real (`Split` con `BrowserFrame`) → cierre con llamada a la acción. Las estructuras de propuesta y de clase están en sus guías.

### Escritura

- Una idea por diapositiva. Titular corto; cuerpo de 1 a 3 frases. Kickers de 1 a 3 palabras.
- Notas de orador (`notes`) solo si el usuario las quiere o es una charla.
- Cerrar siempre con una diapositiva de cierre: resumen o próximos pasos.

### Adaptable, sin recortes

- Las diapositivas no hacen scroll: lo que no cabe se corta. Si no cabe, se divide en dos.
- Nunca `repeat(3, 1fr)` a mano: usar `.cols` o `repeat(auto-fit, minmax(min(240px, 100%), 1fr))`. Sin alturas fijas en el contenido, solo en paneles de imagen.

### Componentes nuevos

Se pueden crear en `src/components/` (un Gantt, una maqueta de móvil, un kanban): solo `var(--…)`, adaptables a móvil, animados con `Reveal`/`Build`/`useInView`, respetando `prefers-reduced-motion`, y **sin dependencias nuevas** (React + CSS + SVG + framer-motion, que ya trae el motor).

## Paso 4. Compilar y revisar

```bash
npx tsc --noEmit && npx vite build --config vite.single.config.ts
```

El resultado es `dist-single/index.html`, un solo archivo que se abre con doble clic.

**Revisión visual obligatoria.** La primera vez, instala Playwright en el deck (`npm i -D playwright && npx playwright install chromium`). Después, desde la carpeta del deck:

```bash
node <skill>/scripts/capturas.mjs                 # escritorio, 1440×810, más la comprobación del fondo
node <skill>/scripts/capturas.mjs --movil         # móvil, 390×844
```

Recorre todas las diapositivas pulsando → (así salen también los pasos de `Build`), guarda las capturas en `capturas/` y comprueba solo: errores de consola, que haya fondo, que se quede quieto con `prefers-reduced-motion`, el contraste del texto sobre él y que no queden restos de la demo. Sale con código 1 si algo de eso falla (`--sin-fondo` si el usuario no quiere fondo). Mira además las capturas:

- [ ] Nada se corta ni se sale, ni en escritorio ni en móvil.
- [ ] Ninguna raya (—) en el texto: `grep -n "—" src/App.tsx` debe salir vacío.
- [ ] Las diapositivas sin visual lateral están centradas (titular y bloque).
- [ ] Cada componente especial cumple su condición de uso.
- [ ] Ninguna marca ni logo que el usuario no haya pedido.
- [ ] Título de pestaña y favicon puestos; `lang="es"`.
- [ ] El fondo no distrae del titular.

Corrige y recompila hasta que todo esté en verde.

## Paso 5. Entregar

Da al usuario la **ruta absoluta completa** de `dist-single/index.html` y cómo se usa: flechas o espacio para avanzar; `G` cuadrícula; `S` miniaturas; `A` anotar; `F` pantalla completa; `P` modo presentador; `H` oculta la interfaz. Para cambios posteriores: editar `src/App.tsx`, recompilar y volver a revisar.

## Limitaciones a comentar si salen

- No exporta a PowerPoint ni a PDF de forma fiable. Si lo necesitan como archivo editable, usar `presentations`.
- La interfaz del motor (botones del dock, modo presentador) está en inglés y no se traduce para no tocar el motor.
- Quien recibe el deck no puede editarlo sin programar; los cambios se piden a Claude.
