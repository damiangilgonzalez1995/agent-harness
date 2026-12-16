# C · Notas (flujo propuesto de 4 estaciones)

Entregable: `variantes/C.html` (HTML + JS sin dependencias, salvo IBM Plex desde Google Fonts). Capturas: `capturas/C-*.png` (9). Dirección: `notas/C-direccion.md`.

## Qué aportó cada estación, de verdad

### 1 · Dirección (mobbin + tastemaker)
- **Mobbin: nada.** `search_screens` respondió «Mobbin MCP requires a paid plan». La estación depende de una suscripción que no hay. Sustituí con una búsqueda en `inspo` (sitios de marketing, no apps: solo 2 de 6 enseñaban UI de producto útil, Featurebase y Design Maestro) y completé con apps conocidas de memoria (Linear, Front, Zendesk), marcadas como no vistas.
- **tastemaker: útil solo en su paso 1 / 1.25.** La «lectura en una línea» (superficie, audiencia, densidad, movimiento) y clasificar la pantalla como *shell de app + vista de datos* fijaron densidad alta y movimiento mínimo de golpe. El resto de la skill (style-lock, `.tastemaker/log.json`, generador de paleta, GSAP «por defecto», reparto de assets fotográficos, macroestructuras) está pensado para landings o para un proyecto real con memoria: lo salté a propósito por ser prototipo desechable y porque escribir `.tastemaker/` quedaría fuera de `ronda2/`.
- Decisión propia que sí salió de aquí: tipografía IBM Plex Sans/Mono (técnica, no la Inter de siempre), acento cobalto, barra lateral grafito, hairlines sin sombras.

### 2 · Look
- No hay look de marca guardado → estación saltada. Coste cero; correcto que exista como compuerta.

### 3 · Construir por tipo (ui-engineering + dashboard + dataviz)
- **ui-engineering, la que más rindió por línea leída.** Me hizo poner filtros, orden, página y ticket abierto en la URL (`q`, `f_estado`, `f_prioridad`, `f_cliente`, `mios`, `orden`, `pag`, `ticket`), separados de los parámetros del contrato (`estado`, `abrir`). También: validar en blur, no vaciar lo escrito, botón deshabilitado solo mientras envía, error junto al campo, y los cinco estados.
- **dashboard: aportó el encuadre de las cifras**: cada KPI con comparación + delta + objetivo («Objetivo ≤ 2 h · ▼ 12 min», «Objetivo: 0 · atender primero»). Su artefacto `dashboard.yaml` + `verify.sh` y el «5–9 tiles con north-star» no encajan en una cabecera de 3 cifras de una pantalla de trabajo: lo omití.
- **dataviz: aportó lo verificable.** Validé las dos series con `validate_palette.js` (la primera elección, `#0F8577`, FALLÓ el suelo de croma; `#00917F` pasa, CVD ΔE 22.6). Además: líneas de 2 px, etiquetas directas al final, leyenda, tooltip con cruz, tabla oculta para lector de pantalla.
- Ni ui-engineering ni dashboard dicen nada de **tabla en móvil** ni de **teclado en tablas**: lo decidí yo (tarjetas en ≤760 px con orden por `select`; atajos `/`, `N`, `Esc`, `Ctrl+Intro`).

### 4 · Puerta de calidad (revision-interfaz + comprobaciones mecánicas)
Script propio con Playwright (en el scratchpad, fuera del repo): contraste de cada nodo de texto visible frente a su fondo efectivo, objetivos <44 px a 390, `scrollWidth`, `prefers-reduced-motion` emulado, flujo de teclado y errores JS.

Hallazgos y arreglos:
| Sev. | Dominio | Hallazgo | Arreglo |
|---|---|---|---|
| ALTA | accesibilidad | Al cerrar el detalle con Esc el foco caía en la `section`, no en la fila (el re-render había quitado del DOM el botón de origen) | Se recupera el botón por id del ticket tras el render; verificado: vuelve a «El resumen diario…» |
| MEDIA | datos/redacción | 15 de 24 tickets con «Vencido · 4 d»: la cifra roja perdía todo valor de alarma | Datos rehechos: 2–4 vencidos, el resto con cuenta atrás |
| MEDIA | layout | La columna SLA recortaba «Quedan 1 h 22 min»; asuntos cortados en seco sin puntos suspensivos (el `button` ignora `text-overflow`) | Columna a 176 px; `span` interno con elipsis + `title` |
| MEDIA | redacción | Al elegir un filtro el `select` mostraba solo «Nuevo» y perdía el contexto | Opciones con prefijo «Estado: Nuevo» |
| BAJA | ui | Anillo de foco sobre el título del cajón al recibir foco programático | `[tabindex=-1]:focus` sin anillo |
| BAJA | layout | Delta «▼ 12 min» partido en dos líneas en móvil; enlace de salto de 36 px | `nowrap`; enlace a 44 px |

Estado final verificado: **0 fallos de contraste AA** (texto, chips de estado, prioridades, SLA) en 6 vistas; **0 objetivos <44 px** a 390 salvo los enlaces en línea del resumen de errores (excepción de texto en línea de WCAG 2.5.8); sin scroll horizontal (scrollWidth 390); con `reduced-motion` el esqueleto y el cajón no animan; **0 errores JS**; Tab queda atrapado en el cajón; crear ticket válido → toast «Ticket T-1031 creado…» y fila nueva arriba.

No revisado: no cargué las seis `mejor-*` que `revision-interfaz` exige (habrían sido ~700 líneas más); apliqué su escala de severidad y su formato, y lo de accesibilidad/contraste/objetivos lo cubrí con medición. Tipografía y color «de gusto» quedan sin la lectura de sus skills. El tooltip del gráfico solo aparece con puntero (hay tabla alternativa para lector de pantalla, pero no para teclado vidente). Sin modo oscuro.

## Cuánto leí
brief (38 líneas) · tastemaker SKILL.md entero (184, usé ~25) · ui-engineering (114, todo útil) · dashboard (185, usé ~30) · dataviz SKILL.md (~110) + ejecutar su validador · revision-interfaz (~90 de 145). Ninguna referencia de `references/`. Total ≈ 720 líneas de skills.

## Qué sobró y qué faltó en el flujo
- **Sobró**: casi todo tastemaker para una app (memoria, assets, GSAP por defecto, macroestructuras); el manifiesto YAML de dashboard; obligar a leer las seis `mejor-*` en la puerta cuando lo mecánico ya cubre lo crítico.
- **Faltó**: (1) un plan B si Mobbin no está disponible (inspo es de landings, no de apps); (2) una skill o sección de **patrones de app**: tabla responsive, orden/paginación accesibles, cajón con trampa de foco y devolución del foco, atajos de teclado. Fue justo donde apareció el único fallo ALTO y ninguna skill de la estación 3 lo cubre; (3) un **script de puerta reutilizable** (contraste por nodo + objetivos táctiles + reduced-motion + teclado): lo escribí desde cero y debería venir con el flujo.
- La estación 2 (look) no cuesta nada si no hay look; bien así.

## Autocrítica
Dirección correcta pero poco arriesgada: se parece a cualquier herramienta tipo Linear clara. El cobalto del acento y el azul del chip «Nuevo» están demasiado cerca. Los KPIs de delta y primera respuesta están fijos en el código. El gráfico es pequeño y casi plano a esa escala.
