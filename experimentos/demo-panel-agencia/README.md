# Demo panel de agencia (DESECHABLE)

Demo de usar y tirar, **sin tests**: panel de proyectos de **Nácar Estudio**, una agencia inventada
(personas, clientes y proyectos ficticios). Estética de cristal claro sobre un gradiente lento de
turquesas y azules, con el dorado como único acento. No se reutiliza: sirve para ver la estética y el movimiento.

```bash
npm install
npm run dev   # http://localhost:5196
```

Pantallas (navegación interna por hash): `#/resumen`, `#/proyectos`, `#/proyectos/p3` (detalle), `#/equipo`.

- Arrastra las tarjetas del tablero entre columnas (ratón: toda la tarjeta; táctil: el asa ⋮⋮). En móvil también
  puedes soltar sobre las píldoras del selector de columnas.
- En móvil, la hoja de detalle se cierra arrastrándola hacia abajo desde el asa o la portada.
- `?nogl=1` fuerza el fondo CSS sin WebGL2.
- Cuatro estilos con `?estilo=` (conmutador negro abajo a la izquierda, cicla Suave → Formal → Bruma → Nocturna sin
  perder la ruta; se oculta con `?bar=0`):

  | Estilo | URL | Qué es |
  |---|---|---|
  | Suave (por defecto) | http://localhost:5196/#/resumen | Cristal claro sobre gradiente vivo turquesa/azul, dorado como acento. |
  | Formal | http://localhost:5196/?estilo=formal#/resumen | Fluent: Mica/Acrylic, radios pequeños, cifras Geist tabulares, muelles sin rebote. |
  | Bruma | http://localhost:5196/?estilo=bruma#/resumen | Clara: niebla fría con silueta desenfocada, tarjeta héroe esmerilada con curva de horas y selector de días, KPIs en píldora con degradado vivo y borde discontinuo, titular con píldoras dentro de la frase, "+" en esfera de lente. |
  | Nocturna | http://localhost:5196/?estilo=nocturna#/resumen | Oscura: azul noche con un brillo, filtros en píldora con activo dorado, proyectos como portadas con desenfoque de movimiento, filas con botón circular en degradado, barra inferior de 4 iconos en móvil, detalle tipo reproductor (carátula, onda de progreso, completar la siguiente tarea). |

- **Paleta de bruma y nocturna**: todos sus colores están en el bloque `PALETA de bruma y nocturna` al principio de
  `src/styles.css`. Por defecto se queda la marca (turquesa, azul, blanco, dorado) y los degradados vivos de las
  referencias (rosa, violeta, naranja) solo van en los KPIs (`--kpi-1..4`). Para pasar a la paleta de las referencias
  basta con cambiar `--acento-grad` / `--acento-ink` (filtros y navegación activos) y `--play-grad` (botón circular de
  las filas y "+"), y si se quiere, las portadas `--cov-N-*`.

Datos en `src/data/mock.ts`, tipados como si vinieran de una API REST. Stack y versiones exactas copiadas de
`../prototipo-glass-ui`.

Capturas de verificación en `capturas/` (`node shoot.mjs [--formal|--bruma|--nocturna]` con el servidor arrancado;
cada variante escribe `capturas/<estilo>-*.png`, la suave sin prefijo) y prueba de interacciones con
`node probar.mjs [suave|formal|bruma|nocturna]` (sin argumento, las cuatro).
