# Variante D: flujo de 4 estaciones con el look de glass-ui

Archivo: `variantes/D.html`, un único HTML sin build. Lleva IBM Plex de Google Fonts y `@paper-design/shaders@0.0.82` desde esm.sh. Capturas en `capturas/D-*.png`, más `D-reduced-motion.png` y `D-nogl.png`, que salen del script de calidad.

## Estación 1: Dirección

- **Mobbin no ha funcionado.** El MCP responde «Mobbin MCP requires a paid plan». Para no quedarme sin referencias, hice una búsqueda en inspo. Inspo es un archivo de landings, así que solo me sirvió una referencia de producto: la captura del inbox que aparece en la landing de **Featurebase** (inspo `featurebase-app`).
- El resto sale de mi conocimiento de apps reales de tickets. **No lo he comprobado en Mobbin.**

| Referencia | Qué tomo |
|---|---|
| Featurebase, captura del inbox (inspo) | Tres zonas: lista, conversación y detalles del ticket. Aquí la lista ocupa la página y la conversación con sus controles va en un panel lateral, para no perder la tabla. |
| Linear (memoria) | Atajos visibles en la propia interfaz (`/` para buscar y `N` para crear ticket). Una fila por ticket con prioridad en icono más texto. Densidad alta sin cajas dentro de cajas. |
| Front y Zendesk (memoria) | El SLA como columna propia que dice «vencido hace X» o «quedan X», en lugar de una fecha que hay que restar de cabeza. Cambiar estado y responsable desde el detalle, al lado de la respuesta. |

## Estación 2: Look con glass-ui

- **Estilo: formal.** La skill lo describe como «herramienta profesional, B2B, datos densos» y su composición propia es una «tabla real en escritorio». Encaja con una pantalla que 4 a 6 personas usan horas al día. Descarté los otros tres:
  - Suave: radios de 28 px y cifras de puntos.
  - Bruma: es editorial.
  - Nocturna: es multimedia.
- **Paso 1, preguntar el estilo:** no lo hice. Soy un subagente sin `AskUserQuestion`, y el encargo ya proponía formal. Lo dejo anotado como desviación del paso 1.
- **Letra:** el proyecto no tiene una, y tampoco pude preguntar. Elegí **IBM Plex Sans** del catálogo, la pareja «corporativa, ingenieril, datos» que la skill marca para formal.
  - Las cifras usan la propia letra en `tabular-nums` con peso 500, como pide formal.
  - Los IDs van en IBM Plex Mono.
  - Todo esto está en tokens (`--font-sans`, `--font-num`, `--font-mono`).
- **Paleta:** la de marca de la demo, sin degradados vivos.
  - Tinta `#0B2540` y secundario `#2C4A66`.
  - El dorado solo aparece en líneas de 2 px: el indicador de navegación, la línea bajo el botón primario, el borde superior de la cifra principal y el FAB.
  - Así evito el cliché de fondo crema con verde.
- **Presupuesto de cristal:** como mucho dos superficies con `backdrop-filter` a la vez.
  - En escritorio, la barra lateral (Mica: 88 % de opacidad, blur 48) y la capa abierta (Acrylic: 90 %, blur 30).
  - En móvil, la barra inferior y la hoja abierta.
  - La tabla, las cifras y la bandeja son `.glass-flat`, sin blur.
- **Fondo:** MeshGradient tenue con velocidad 0,04 y fundido a blanco, con grano al 6 %.
  - Si no hay WebGL2, si se pasa `?nogl=1`, si falla la red o si está activo `prefers-reduced-transparency`, se queda el fondo de manchas CSS con deriva.
  - Con `prefers-reduced-motion`, el shader va a velocidad 0 y la deriva CSS se apaga. Comprobado: 0 animaciones en marcha.
- **Desviación del stack:** no monté Vite, React y motion (paso 3). El contrato pide un HTML sin build, así que usé CSS y JS vanilla.
  - Los muelles de formal (400/40, sin rebote) quedan como transiciones `cubic-bezier(.2,0,0,1)` cortas.
  - No hay `layoutId`.

## Estación 3: Construir con ui-engineering y dashboard

**ui-engineering**

- **Estado en la URL:** `q`, `est`, `pri`, `cli`, `mios`, `orden`, `dir`, `pag` y `ticket`, escritos con `replaceState`. Al recargar o compartir el enlace se conservan filtros, orden, página y ticket abierto.
  - El contrato usa `?estado=` para el estado de carga. Por eso el filtro de estado se llama `est`, para que no choquen.
- **Estados:**
  - Carga: esqueleto con la forma real de la tabla y de las tarjetas, más `aria-busy`.
  - Vacío: dice qué filtros hay activos y ofrece «Quitar filtros».
  - Error: `role="alert"`, explica qué ha pasado y ofrece «Reintentar», sin perder los filtros.
  - Éxito: aviso en una región `role="status"` estable.
  - No hay estado «parcial» porque solo hay una fuente de datos.
- **Formulario «Nuevo ticket»:**
  - Valida al salir del campo (solo si ya tiene algo escrito o ya mostraba error) y al enviar.
  - Cada error va junto a su campo con `aria-invalid` y `aria-describedby`, más un resumen arriba. El foco salta al primer campo con error.
  - Nunca borra lo escrito. El botón solo se desactiva mientras se envía («Creando…»).
- **Optimismo con criterio:**
  - Cambiar estado o responsable se aplica al instante, porque se puede deshacer: el aviso trae «Deshacer» y no desaparece solo.
  - Responder a un cliente **no** es optimista. Muestra «Enviando…» y espera, porque un envío no se puede retirar.
- **Teclado y foco:**
  - Las cabeceras de la tabla son `<button>` con `aria-sort` y el foco se conserva al reordenar.
  - El asunto es un botón, aunque la fila entera también responde al clic.
  - Detalle y formulario son `<dialog>` nativos con `showModal`. Eso da foco atrapado, Escape y fondo inerte. Al cerrarlos, el foco vuelve al botón que los abrió (comprobado).
  - Hay enlace «Saltar al contenido».
- **Móvil:** la tabla no se encoge, **se convierte en una lista de tarjetas**. Arriba van ID, cliente y prioridad; luego el asunto; luego estado y SLA; y al final responsable y última actividad.
  - El orden se elige con un selector y un botón para invertirlo.
  - Los filtros se pliegan tras un botón «Filtros (n)».
  - Detalle y formulario son hojas que se cierran arrastrando el asa o con Escape, y el botón inferior del formulario queda fijo.

**dashboard**

- Hay tres cifras y una tendencia, y la principal (*SLA vencido*) va arriba a la izquierda.
- La prueba de decisión convirtió la cifra «abiertos» en una que trae objetivo y comparación.
- Cada tarjeta lleva valor, comparación con objetivo y semana anterior, estado con icono y texto (no solo color), y cada cuánto se actualiza.
- La tendencia es una línea (dos series) con un resumen textual para lectores de pantalla.
- En móvil, la tendencia se oculta. Se trata como diagnóstico y lo que manda en móvil es la bandeja.
- Manifiesto de cifras (`verify.sh` dio SKIP porque falta PyYAML en esta máquina, así que el manifiesto está **sin verificar**):

```yaml
tiles:
  - { id: sla_vencido, north_star: true, metric: Tickets abiertos con SLA vencido, chart: big_number, comparison: {type: target, value: 0}, owner: Coordinación de soporte, refresh: realtime, decision: "Si hay alguno, se reasigna o se escala antes de coger nuevos" }
  - { id: abiertos, metric: Tickets abiertos, chart: big_number, comparison: {type: target, value: 20}, owner: Coordinación de soporte, refresh: realtime, decision: "Más de 20 dos días seguidos: se para trabajo de proyecto para vaciar la cola" }
  - { id: primera_respuesta, metric: 1.ª respuesta media (30 d), chart: big_number, comparison: {type: target, value: 120}, owner: Coordinación de soporte, refresh: hourly, decision: "Más de 2 h: se revisan turnos y guardia" }
  - { id: entrada_vs_cierre, metric: Entrados frente a cerrados por semana, chart: line, comparison: {type: prior, value: 8 semanas}, owner: Dirección de operaciones, refresh: weekly, decision: "Si entran más de los que se cierran 3 semanas seguidas, se plantea reforzar soporte" }
```

## Estación 4: Puerta de calidad (revision-interfaz)

- **Alcance:** la pantalla Tickets entera, a 1440 y a 390 px, con sus estados de carga, vacío y error, el detalle y el formulario.
- **Cobertura:** revisé accesibilidad, layout, color y acabado (mejor-ui) con sus SKILL.md.
  - Redacción y tipografía las revisé de forma ligera, sin cargar sus referencias.
  - No hay pasada con lector de pantalla real (**no verificado**).
- **Comprobación automática:** un script de Playwright (fuera del repo, en el scratchpad) recorre 5 estados × 2 anchos más el flujo completo de teclado. Mide:
  - scroll horizontal;
  - errores y avisos de consola;
  - contraste de cada nodo de texto contra su fondo real (pila de fondos semitransparentes);
  - objetivos de pulsación (≥ 24 px en escritorio y ≥ 44 px en móvil);
  - animaciones en marcha con movimiento reducido.

| Severidad | Dominio | Antes | Después |
|---|---|---|---|
| MEDIA | layout | Columna Asunto de unos 160 px: asuntos en 3 o 4 líneas a 1440 | Columnas fijas más estrechas, responsable con el nombre de pila (el completo en `title` y en el detalle), barra lateral de 220 px. Asunto de unos 320 px, en 1 o 2 líneas |
| MEDIA | accesibilidad | Prioridad del formulario de 38 px de alto en móvil, y «Quitar todos» de 28 px | 44 px en móvil |
| MEDIA | layout | En móvil las cifras y la gráfica ocupaban toda la primera pantalla | Cifras compactas y tendencia oculta en móvil. La primera tarjeta de la bandeja asoma en la primera pantalla |
| BAJA | layout | En el formulario, el selector de responsable se estiraba en altura dentro de la rejilla | `align-items: start` |
| BAJA | layout | En móvil, el pie del formulario quedaba cortado | Pie fijo (`sticky`) dentro de la hoja |
| BAJA | acabado | Las etiquetas de estado de las cifras partían en dos líneas | `nowrap` y `flex-wrap` |
| BAJA | accesibilidad | El asa de arrastre era un botón con `aria-hidden` y `tabindex=-1` | Ahora es un `div` decorativo; Escape y la X cubren el teclado |

- **Resultado final:**
  - 0 errores JS y 0 avisos en todos los estados.
  - 0 de scroll horizontal a 1440 y a 390.
  - 0 pares de contraste por debajo de AA.
  - 0 objetivos por debajo del mínimo.
  - Con reduced-motion no queda ninguna animación en marcha.
  - Con `?nogl=1` se ve el fondo CSS.
- **Flujo de teclado probado:** Tab, luego `/` para buscar, filtrar, quitar el chip de filtro, ordenar con Enter, abrir el detalle con Enter, cambiar estado (aviso con Deshacer), responder vacío (sale el error) y responder bien (sale el mensaje y el aviso), Escape (el foco vuelve) y `N` para crear ticket (sale el aviso «T-1061 creado»).
- **Veredicto: Aprobar.** No queda ningún hallazgo ALTA.

## ¿Aguanta glass-ui una herramienta densa de tablas?

**Sí, pero solo en formal y a costa de que casi no se vea el cristal.** Para que la tabla se lea, el contraste pase AA y el blur no cueste en filas largas con scroll, la tabla tiene que ser una superficie casi opaca (86 % de blanco, sin blur). El cristal de verdad se queda en la navegación y en la capa transitoria. Lo que aporta el look es poco y está bien puesto: el fondo tenue, el Mica de la barra, el Acrylic del panel con el contenido difuminado detrás, y la disciplina del dorado de 2 px. Bajo una tabla de 30 filas, el efecto glass es casi invisible, y eso es correcto. Los otros tres estilos no aguantarían esta pantalla.

## Conflictos entre skills

1. **glass-ui frente a dashboard (data-ink).** dashboard pide quitar sombras, degradados y texturas de fondo. glass-ui *es* degradado, grano y sombra. Lo resolví con el degradado solo de fondo y muy tenue, sombras de 1 px y separación por líneas finas. Si se aplicara dashboard al pie de la letra, el look desaparecería.
2. **glass-ui frente a contraste (mejor-colores).** El cristal translúcido falla AA en cuanto hay texto secundario sobre él. Por eso todas las superficies con texto denso tienen al menos un 86 % de opacidad. «Cristal» y «tabla legible» tiran en direcciones opuestas, y glass-ui solo lo reconoce a medias, con su regla de usar `#2C4A66` o más oscuro.
3. **glass-ui frente al contrato.** glass-ui exige un stack con Vite, React, motion y Paper Shaders React, y además preguntar estilo y letra. El contrato pide un HTML sin build, y como subagente no puedo preguntar. Los muelles y `layoutId` se pierden.
4. **ui-engineering frente al contrato de URL.** ui-engineering pide meter los filtros en la URL, pero el brief ya usa `?estado=` para otra cosa (el estado de carga). Renombré el parámetro del filtro a `est`. En una app real habría que fijar esa convención.
5. **Escala de densidad.** glass-ui formal sugiere controles compactos. mejor-accesibilidad pide 44 px en táctil y 40 en escritorio «donde la densidad lo permita». Usé 36 px en escritorio con puntero fino y 44 px con puntero grueso o en móvil, pasando el mínimo AA de 24 px.
6. **mejor-ui frente a glass-ui en el movimiento.** glass-ui quiere muelles y cifras que cuentan. mejor-ui pide contención en interacciones frecuentes, como ordenar o filtrar. Las cifras cuentan solo al cargar, y ordenar o filtrar no se anima.

## Autocrítica

- La estación de Dirección quedó coja. Mobbin no estaba disponible e inspo no tiene pantallas de producto, así que dos de las tres referencias son de memoria. El flujo debería tener un plan B para cuando Mobbin no esté disponible.
- No pregunté estilo ni letra, como exige glass-ui. Ese paso de la skill choca con trabajar en modo subagente.
- El medidor de contraste compone las capas sobre `#F5F8FA`, no sobre el píxel real del shader. Como el fondo es muy claro y las superficies casi opacas, el margen es grande, pero no es una medida sobre la captura.
- El chip «5 más» de Abiertos es ambiguo en móvil, donde se oculta la línea de comparación. Debería decir «5 más que la semana pasada» o explicarlo en el nombre accesible.
- Sin lector de pantalla real, sin zoom al 200 %, sin 820 px en capturas y sin RTL: **no verificado**.
- El arrastre de la hoja es mínimo, sin inercia ni muelle real.
- La paginación es de 10 filas. Para 4 a 6 personas, un scroll virtual con la cabecera fija quizá sería mejor que paginar.
