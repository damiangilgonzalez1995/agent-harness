# Variante A · CONTROL (sin skills)

## Skills y fuentes
Ninguna. No se cargó ninguna skill de diseño ni MCP de referencias (inspo, mobbin). Solo el criterio por defecto del modelo.
Stack: un HTML con CSS y JS a mano, sin frameworks. Única dependencia externa: Inter de Google Fonts.

## Qué decidí y por qué
- **Estética**: la de un SaaS de operaciones al uso. Barra lateral azul marino, fondo gris muy claro, tarjetas blancas con borde fino, acento índigo (#4f46e5), Inter. Es lo que sale "por defecto", sin buscarlo: evita el cliché crema + verde + serif, pero cae en el otro cliché (Tailwind slate + indigo).
- **Cabecera**: 3 tarjetas de cifra y un gráfico de barras agrupadas en SVG a mano (abiertos frente a cerrados, 8 semanas). La cifra de SLA vencido va en rojo.
- **Tabla**: 8 columnas ordenables (botón dentro del `th`, `aria-sort`), paginación de 10, fila clicable y con Enter. Prioridad como insignia de color, estado como punto + texto, SLA en texto relativo ("Vencido · 34 h", "Quedan 2 h") con color según la urgencia.
- **Filtros**: búsqueda con debounce, 3 selects, casilla «Solo míos». Los activos aparecen como chips con ×, y «Quitar todos».
- **Detalle**: panel lateral de 560 px (pantalla completa en móvil) con estado y responsable editables (cambian la tabla al momento y lanzan un aviso), hilo de la conversación (cliente / equipo / nota interna) y caja de respuesta con la opción «Nota interna». Responder a un ticket nuevo lo pasa a «En curso».
- **Nuevo ticket**: modal (pantalla completa en móvil), prioridad con 4 botones de opción, validación al enviar con resumen arriba y error en cada campo, y revalidación en vivo. Al crear: aviso «Ticket #N creado» con acción «Ver».
- **Estados**: esqueleto en las cifras, el gráfico y la tabla (y tarjetas en móvil); vacío con chips visibles y botón «Quitar filtros»; error con «Reintentar» (al reintentar sí carga).
- **Móvil (390)**: la tabla se convierte en lista de tarjetas (n.º, fecha, SLA arriba; asunto en 2 líneas; cliente; prioridad, estado y avatar). Las cifras quedan en 3 columnas compactas, el gráfico se oculta y el botón «Nuevo ticket» pasa a botón flotante.
- **Contrato de URL**: `estado=cargando|vacio|error` y `abrir=detalle|nuevo`; sin parámetros, la carga simulada dura 450 ms. `vacio` aplica búsqueda «migración a SAP» + prioridad Urgente.

## Qué me costó
- La tabla a 1440 desbordaba y cortaba la columna SLA; tuve que estrechar el asunto (ahora se trunca bastante).
- La franja de chips aparecía vacía porque `display:flex` anulaba `[hidden]`.
- Los datos iniciales daban 19 de 22 tickets con el SLA vencido, poco creíble; reajusté la distribución.
- `capturar.cjs` tenía un error de sintaxis (`/\/g` en vez de `/\\/g`) y no arrancaba; lo arreglé (una línea).

## Autocrítica honesta
- Es correcto pero genérico: parece cualquier panel hecho con Tailwind. No tiene ninguna decisión visual que lo identifique como Ukoli.
- El gráfico es decorativo: no tiene eje ni valores visibles (solo un tooltip `<title>`), y las primeras 7 semanas son inventadas fijas.
- El asunto truncado a 250 px esconde información clave en escritorio; habría que priorizar columnas (por ejemplo, unir cliente y asunto).
- `?abrir=detalle` abre el primer ticket según el orden por actividad, que suele ser «Nuevo» y tiene un hilo de un solo mensaje: la captura enseña poco del hilo.
- Las horas son relativas a `Date.now()`, así que las capturas cambian un poco en cada ejecución.
- Accesibilidad a medias: el modal y el panel no atrapan el foco y no devuelven el foco al cerrar; las filas `tr` clicables no son la solución ideal.
- Sin modo oscuro.
