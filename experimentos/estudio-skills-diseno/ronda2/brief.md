# Ronda 2 · Brief común: panel de tickets de clientes (PROTOTIPO DESECHABLE)

Pregunta que responde: ¿las skills de diseño sirven para una APP con funcionalidad, no solo para una landing?

## El encargo

Pantalla «Tickets» de **Ukoli**, la app interna de operaciones de una agencia que automatiza
empresas con IA. La usan 4–6 personas del equipo a diario para atender incidencias de clientes.
Datos 100 % inventados (nada real).

Debe tener, funcionando de verdad en el navegador (estado en memoria):
1. **Cabecera con 3 cifras**: tickets abiertos, con SLA vencido, tiempo medio de primera respuesta;
   más un gráfico pequeño de tickets abiertos/cerrados de las últimas 8 semanas.
2. **Tabla** de ~30 tickets: id, asunto, cliente, prioridad (baja/media/alta/urgente), estado
   (nuevo/en curso/esperando cliente/resuelto), responsable, última actividad, SLA.
   Ordenable por columna, paginada o con scroll razonable.
3. **Filtros**: búsqueda por texto, estado, prioridad, cliente, «solo míos». Los filtros activos se ven y se quitan.
4. **Detalle** al pulsar una fila (panel lateral o página): conversación con el cliente, cambiar estado y responsable, responder.
5. **Formulario «Nuevo ticket»** con validación (cliente, asunto, prioridad, descripción) y mensaje de éxito.
6. **Estados**: cargando (esqueleto), vacío (filtro sin resultados, con salida), error (con reintentar).
7. Funciona en **1440 px y 390 px** (en móvil la tabla debe resolverse bien, no solo encogerse).

## Contrato técnico (obligatorio, para comparar)

- Un único HTML autocontenido en `variantes/<letra>.html` (CDN permitido; sin build).
- Parámetros de URL que la página DEBE respetar:
  - `?estado=cargando` → se queda en esqueleto · `?estado=vacio` → filtro aplicado sin resultados · `?estado=error` → estado de error
  - `?abrir=detalle` → abre el detalle del primer ticket · `?abrir=nuevo` → abre el formulario vacío y muestra los errores de validación (como si se hubiera enviado vacío)
  - sin parámetros → la carga simulada dura ≤ 600 ms y luego datos.
- Capturas: `node ronda2/capturar.cjs <letra>` desde `experimentos/estudio-skills-diseno/` genera
  `capturas/<letra>-*.png`. Revisa tus capturas y corrige antes de terminar.
- Notas en `notas/<letra>.md`: qué skills/fuentes usaste, qué decidiste y por qué, qué te costó, autocrítica honesta.

## Prohibido

- La estética «anti‑IA» que ya es cliché de Claude: fondo crema + verde botella + serif Newsreader/cursiva de color.
- Lorem ipsum. Los textos, en español de España, de producto real.
