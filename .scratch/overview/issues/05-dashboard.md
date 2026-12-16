# 05 — Dashboard HTML (`overview show`)

**Qué construir:** `render` genera `.rsc/overview/overview.html`, un único HTML estático que se abre con doble clic (file://). Lleva el estado incrustado en `<script type="application/json">`, CSS y SVG en línea y ninguna librería.

Tiene que ser fiel a la maqueta v4 validada (`D:/Usuario/Documents/GitHub/rsc-harness/.superpowers/brainstorm/18038-1794078143/content/dashboard-squares-v4.html`):

- tema claro y colores suaves, nada de estética de bolsa;
- KPIs: salud global, zonas que piden revisión, archivos sin cubrir, preguntas abiertas y última PR cubierta;
- cuadrícula de **cuadrados** (`aspect-ratio:1`): 1×1 y como mucho 3 de 2×2, elegidos por peso (urgencia × número de archivos), con su leyenda;
- al pulsar un cuadrado, un panel de detalle con las comprobaciones, los archivos y endpoints sin cubrir, el historial de revisiones de la zona y la skill recomendada;
- dos gráficas SVG: salud frente a commits por semana, y revisiones lanzadas este mes por skill.

Todo texto que venga del JSON sale escapado, y la página funciona a ancho de móvil. Se pule con los criterios de las skills `dataviz` y `mejor-*` del harness, si están disponibles. En SKILL.md se documenta el modo `show` (genera el HTML y lo abre).

Lee la spec y el diseño (rutas en el ticket 01).

**Bloqueado por:** 04

**Estado:** ready-for-agent

- [ ] Con el fixture del ticket 04, el HTML generado contiene las zonas con su color y los KPIs correctos (test sobre el HTML o sobre el estado incrustado).
- [ ] Un path con `<script>` en el JSON sale escapado.
- [ ] La entrega adjunta una captura del HTML abierto en el navegador: cuadrados, tema claro y panel de detalle abierto.
- [ ] Toda la suite en verde.
