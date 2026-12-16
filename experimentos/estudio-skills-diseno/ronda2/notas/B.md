# Variante B · flujo `flujo-interfaz` seguido al pie de la letra

Pantalla «Tickets» de Ukoli. Receta `vignelli-swiss-helvetica`: negro + blanco + un acento rojo,
radio 0, sin sombras, rejilla de 8 px, Hanken Grotesk 400/500/700. El rojo solo significa
urgencia: SLA vencido, barras de prioridad urgente, errores.

## Recorrido por el flujo (en su orden)

| Paso del flujo | Qué hice | Skill cargada |
|---|---|---|
| 1 · Dirección | «Pantalla de app» → `ingeniero-diseno-web`. Lectura de diseño + 5 diales + receta | ingeniero-diseno-web (+ design-calibration, style-recipes/INDEX, vignelli, failure-patterns) |
| 2 · Espectáculo | Saltado: el propio flujo lo excluye para «herramienta de uso diario» | — |
| 3 · Movimiento | `animar`: puerta de frecuencia → panel 200 ms, aviso 200 ms, pulsación, esqueleto. Nada más | animar |
| (lateral) | El flujo dice que estados, formularios y URL son de `ui-engineering` y no del diseño → la cargué | ui-engineering |
| 4 · Pulido | `revision-interfaz` → las seis `mejor-*` en su orden; apliqué los arreglos | revision-interfaz, mejor-accesibilidad, -layout, -redaccion, -tipografia, -colores, -ui |
| 5 · Que no parezca IA | `tastemaker` en modo auditar + sus dos escáneres Python | tastemaker (+ verbs/audit, anti-slop-checklist) |
| 6 · Psicología | Las dos leyes; diagnóstico aplicado | leyes-de-percepcion, leyes-de-retencion |
| Hecho | Capturas en el navegador (9) + recorrido por teclado con Playwright | — |

**Lectura de diseño:** app operativa · 4–6 personas del equipo · arquitectura de la información
(suiza) · modo nuevo · varianza 3, movimiento 2, densidad 8, assets 1, fidelidad de marca 3.
Los diales sí movieron cosas: densidad 8 → filas de 48 px y tabla de 8 columnas; movimiento 2 →
sin entradas escalonadas; assets 1 → ninguna imagen, el gráfico y las cifras hacen de visual.

## Lectura: cuánto y en qué orden

14 skills, unas **2.900 líneas** de SKILL.md + referencias (sin contar el brief ni el código):
flujo 96 · ingeniero 479 + calibration 137 + INDEX 146 + receta 51 + failure-patterns 160 ·
animar 203 · ui-engineering 115 · revision-interfaz 146 · seis mejor-* 699 (solo los SKILL.md,
ninguna de sus ~25 referencias) · tastemaker 185 + audit 42 + checklist 119 · leyes 147 + 150.
Si hubiera abierto las referencias que cada `mejor-*` enlaza, serían otras ~2.500.

## Qué aportó cada una de verdad

- **ingeniero-diseno-web**: lo más útil del flujo. Me obligó a escoger receta y no inventar
  (Vignelli → radio 0, un acento, jerarquía por tamaño) y a fijar diales que cambiaron decisiones.
  `failure-patterns` (sección dashboards) recordó estados no felices y no usar estilo de marketing.
- **animar**: la puerta de frecuencia. El detalle se abre decenas de veces al día → solo 200 ms
  con transform y opacity, sin stagger, curvas exactas (`--ease-drawer`), movimiento reducido.
- **ui-engineering**: el filtro en la URL (`q`, `est`, `prio`, `cli`, `mios`, `orden`, `t`),
  validar al salir del campo, no borrar lo escrito, botón de enviar habilitado. Pura funcionalidad,
  justo lo que una app necesita y las skills de diseño no dan.
- **mejor-accesibilidad**: el hallazgo más grave. El anillo de foco era negro sobre barras negras
  (cabecera, panel, aviso) → invisible. También: enlace de salto, aviso con acción que no se va
  solo, foco en el resumen de errores.
- **mejor-colores**: medí los pares. El rojo de la receta (#E2231A) da 4,22:1 sobre la fila en
  hover → token `--accent-text` #CC1F17 (5,0:1), mismo tono. Y «un color, un significado»: el
  subrayado rojo de la navegación activa contradecía «rojo = urgencia» → blanco.
- **mejor-redaccion**: «Nuevo ticket» / «Crear un ticket» / «Crear ticket» → un solo verbo;
  error en impersonal con salida; el placeholder pasa a ser un ejemplo.
- **mejor-tipografia**: inputs a 16 px en móvil (zoom de iOS), `balance` en títulos, suavizado.
- **mejor-layout / mejor-ui**: poco nuevo; escala 0.96 al pulsar (mejor-ui manda ese valor).
- **tastemaker (auditar)**: el escáner cazó dos `href="#"` muertos (uno real, uno falso positivo
  de concatenación en JS) y la puerta 45 (el borde de error pasaba de 1 a 2 px y movía el layout).
  La puerta 48 sacó los hex sueltos a tokens. El resto de sus 50 puertas es de landing.
- **leyes-de-percepcion**: Von Restorff. Había rojo en «Urgente» y en «Vencido» en la misma fila:
  quité el texto rojo de la prioridad (quedan sus barras rojas) para que el rojo marque solo el SLA.
- **leyes-de-retencion**: Fitts (en móvil «Crear ticket» baja a la zona del pulgar), Tesler (el
  cliente filtrado se precarga en el alta), Zeigarnik (el borrador de respuesta sobrevive al
  cerrar el panel).

## Pasos del flujo que no encajan con una app (hallazgos)

1. **El atajo contradice los pasos.** «Dashboard o pantalla nueva: ingeniero → revision-interfaz»
   se salta animar, tastemaker y leyes, pero los pasos 3, 5 y 6 no dicen «solo si toca». Seguí los
   pasos; el atajo habría dejado fuera los tres arreglos de las leyes, que fueron de los mejores.
2. **Falta `ui-engineering` en la cadena.** Para una app es la mitad del trabajo (estados, URL,
   formularios) y el flujo solo la nombra de pasada en «Cómo se construye por dentro». Debería
   ser un paso, o al menos parte del atajo de pantalla de app.
3. **Los checkpoints de ingeniero-diseno-web** (confirmar el sistema, enseñar una v0, confirmar
   decisiones) suponen que hay alguien. Sin usuario: saltados y anotados. El Paso 0 (verificar la
   marca) y «el logo es innegociable, para y pregunta» chocan con «Ukoli, datos inventados»:
   dejé la marca como texto y lo apunto como hueco.
4. **ingeniero pide navegador solo si se pide QA explícito**, pero el flujo dice que nada está
   hecho sin captura. Mandó el flujo.
5. **revision-interfaz es de solo lectura** («no edites salvo que te lo pidan»), pero en el
   flujo es un paso de construcción. Lo interpreté como «revisa y aplica».
6. **tastemaker está pensado para landings.** En modo construir exigiría GSAP en toda pantalla,
   entradas escalonadas en tablas, assets en cada sección, `.tastemaker/style-lock.md`,
   `log.json`, `generate_palette.py`. El flujo lo pone después del pulido, cuando todo eso ya
   llega tarde. Usé el modo auditar (el que el flujo menciona). Sobra casi entero para una app.
7. **Contradicciones entre skills, sin árbitro:** el escalonado de tastemaker contra la puerta
   de frecuencia de animar y el «sin movimiento» de la receta; el `ease` para hover de animar
   contra «nada del ease por defecto» de tastemaker; la escala 0.96 obligatoria de mejor-ui
   contra «estático» de Vignelli. Decidí: animar > tastemaker, mejor-ui en la pulsación.
8. **La receta pide Helvetica**, que en Windows cae a Arial, y no nombra sustituto web.
   Usé Hanken Grotesk.
9. **Gris de la receta (#8A8A8A) = 3,45:1**: no vale para texto. Lo dejé para trazos y gráfico
   y derivé `--ink-2` #565656 para texto secundario.
10. **Choque de nombres con el contrato:** `?estado=` del brief es la fase de carga, así que el
    filtro de estado va en `?est=`.
11. Suggest/instalar: nada que instalar; todas las skills estaban en el repo.

## Contrato de URL (verificado en las 9 capturas)

- sin parámetros: carga simulada de 450 ms, luego datos (1440 y 390) ✔
- `?estado=cargando`: esqueleto fijo ✔ · `?estado=vacio`: dos filtros activos, «Ningún ticket
  coincide» con «Quitar filtros» ✔ · `?estado=error`: error con «Reintentar» (probado: carga datos) ✔
- `?abrir=detalle`: el primer ticket según el orden por SLA (TK-1048) ✔ · `?abrir=nuevo`:
  formulario vacío con los 4 errores y el resumen enfocado ✔
- Sin errores de JS. Además, con Playwright: 320 px sin scroll horizontal; orden de Tab correcto;
  ordenar, «solo míos», quitar chip, cambiar estado, responder, Esc cierra, alta válida → aviso.

## Autocrítica

- La cabecera de cifras y el gráfico ocupan casi toda la primera pantalla en 390 px; la lista
  empieza abajo. Habría que plegar el gráfico en móvil.
- El esqueleto es discreto; la animación de brillo (1,2 s, la marca el auditor de movimiento) la
  dejo porque es progreso continuo, no movimiento de UI.
- Sin marca real de Ukoli: el logo es el nombre en texto, lo que tastemaker (puerta 12) e
  ingeniero consideran un fallo.
- El estilo suizo de líneas finas roza la puerta 52 de tastemaker («semibrutalismo por reflejo»);
  aquí es una receta elegida, pero es justo el aspecto al que tienden estas skills.
- Coste: unas 2.900 líneas de instrucciones para una pantalla. Lo que más rindió (ingeniero +
  receta, mejor-accesibilidad, mejor-colores, ui-engineering, leyes) cabría en un tercio.
