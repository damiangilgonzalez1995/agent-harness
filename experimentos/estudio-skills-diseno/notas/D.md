# Variante D: skill `glass-ui`, estilo Bruma

Archivo: `variantes/D.html`, un solo HTML. Usa DM Sans y Fraunces de Google Fonts, `motion@14.14.0` y `@paper-design/shaders@0.0.82` cargados desde esm.sh, y CSS plano.
Capturas: `capturas/D-1440.png`, `D-1440-scroll.png` y `D-390.png`. Para revisar hay además `D-1440-full.png` y `D-390-full.png`, sacadas con `?nogl=1` porque la página completa con swiftshader agotaba el tiempo de captura. Las pruebas están en `D-test-meses.png`, `D-test-pasos.png`, `D-390-pasos.png`, `D-1440-nogl.png` y `D-1440-reduce.png`.

## Qué aportó la skill

- **Un lenguaje visual cerrado y ya probado.** Bruma trae la niebla fría con grano, la tarjeta héroe de cristal esmerilado *oscuro* que ancla la pantalla, las métricas en píldoras de degradado vivo con borde interior discontinuo y brillo de lente, y el titular con píldoras dentro de la frase. Copié casi literalmente el CSS de la demo (`.heroe-bruma`, `.kpi-pildora`, `.pildora-texto`, `.glass`/`.glass-flat`). Ahí está la mayor parte del aspecto "premium".
- **Reglas duras que evitan los fallos típicos del cristal:**
  - Presupuesto de `backdrop-filter`: como mucho 3 superficies a la vez (navegación, tarjeta héroe y lente; más abajo, navegación y panel de pasos, o navegación y cierre). Todo lo demás usa `.glass-flat`.
  - Ningún cristal está dentro de un padre con transform u opacidad animada. Al cambiar de paso se animan las piezas del panel y no el contenedor.
  - Fondo sin WebGL (`?nogl=1` o sin `webgl2`), con manchas CSS.
  - Con `prefers-reduced-motion` el shader va a velocidad 0, no hay deriva ni entradas y las cifras salen sin contar.
  - Con `prefers-reduced-transparency` las superficies son opacas.
  - Texto secundario en `#2C4A66` o más oscuro.
  - La lente lleva `.has-lens` solo en Chromium.
- **Patrones de interacción con física:**
  - El "selector de días" con un círculo que se desliza con muelle (400/30). Lo usé dos veces: en los meses de la tarjeta héroe, que mueve el punto de la curva y hace contar la cifra, y en los 4 pasos de "Cómo trabajamos". Ambos son pestañas ARIA con flechas, Inicio y Fin.
  - Las cifras cuentan con `animate()`.
- **Método de verificación:** capturas en navegador real, comprobación de scroll horizontal, una pasada con `?nogl=1` y otra con `reducedMotion: 'reduce'`, y consola con 0 errores y 0 avisos (cumplido).
- **Tipografía decidida por catálogo.** De `tipografia.md` elegí **DM Sans / Fraunces**, la pareja editorial que el catálogo marca para Bruma. Fraunces en titulares (peso ~340–480, eje óptico alto) da la autoridad de una agencia seria y una calidez de serif "de revista" que la hace cercana. DM Sans es sobria y muy legible en texto y tiene buenas cifras tabulares, así que se usa también para las cifras (`--font-dot` apunta a DM Sans y no se usa Doto). Descarté Instrument Serif (demasiado moda) y Manrope/Outfit (más app de bienestar que consultora).

## Qué hice por mi cuenta

- **Pasar de React a vanilla.** Monté el `MeshGradient` a mano con `new ShaderMount(el, meshGradientFragmentShader, uniforms, undefined, speed)` y tuve que reconstruir todos los uniforms de tamaño (`u_fit`, `u_scale`, `u_originX`…) leyendo el wrapper de React. La skill no documenta la ruta vanilla más allá de decir que "tiene versión JS". Los muelles con `motion.animate(el, {x}, {type:'spring'})` sustituyen a `layoutId`, que no existe fuera de React. La posición del indicador se calcula con `getBoundingClientRect`.
- **Dónde va el degradado protagonista.** En Bruma la demo usa una silueta de persona desenfocada, que aquí choca con "sin personas inventadas". La cambié por una mancha de `MeshGradient` con máscara radial *detrás* de la tarjeta héroe: así el cristal oscuro tiene algo vivo que esmerilar y la regla de un degradado protagonista se cumple. Puse una lente decorativa sobre su borde.
- **Contenido de la landing.** Todos los textos, la estructura de 7 secciones, la tarjeta héroe como "ejemplo de panel de un cliente" (curva de horas recuperadas y dos automatizaciones), el panel de pasos con su entregable, las FAQ con `<details>` nativos y el cierre reutilizando el material héroe oscuro.
- **Arreglos tras mirar las capturas:**
  - Las píldoras del titular se quedaban huérfanas a principio de línea. Agrupé cada palabra con su píldora en `nowrap` y bajé el cuerpo de 76 a 66 px.
  - La lente tapaba el chip "2026".
  - El indicador del selector vertical salía desplazado por un `left` de CSS que se sumaba al cálculo.
  - En móvil la etiqueta "Acompañamiento" desbordaba la píldora. Ahora en móvil solo se ven los números, con la etiqueta accesible oculta.
  - Una "estela" oscura del fondo de la demo se veía como un borrón horizontal a media página y la quité.
  - En móvil había 41 px de desborde por la máscara de la malla. Lo resolví con `overflow-x: clip`.
- Formateo manual de "1.200": `toLocaleString('es-ES')` no agrupa los números de 4 cifras.

## Tiempo aproximado

Unos 50 minutos: 10 leyendo la skill y la demo, 20 construyendo y 20 en tres rondas de captura y corrección. Cada ronda de Playwright tarda 2–3 minutos porque el shader en swiftshader es lento.

## Problemas de la propia skill

- **Está pensada para apps y paneles, no para landings.** Cubre la barra lateral, la barra inferior flotante, las hojas que se cierran arrastrando, kanban y tablas. Nada de eso sirve en una landing. No dice nada de jerarquía de secciones, ritmo vertical, CTA, testimonios ni FAQ, así que todo eso salió de mi criterio. El paso 7 (responsive por barra lateral/iconos/barra inferior) no aplica.
- **Ruta vanilla sin documentar.** "Sin React: `@paper-design/shaders` y `motion` tienen versión JS" se queda corto: faltan el constructor de `ShaderMount`, la lista de uniforms y el equivalente de `layoutId`.
- **Bruma y las personas.** El fondo de Bruma se apoya en una silueta humana, que choca con briefs que prohíben personas y con la propia regla de la skill de "siluetas y formas" (es ambigua).
- **El paso 1 obliga a preguntar siempre,** incluso cuando el encargo ya lo decide. Aquí se saltó porque venía respondido.
- **El presupuesto de cristal ("visibles a la vez") se piensa por pantalla de app.** En una página con scroll hay que razonarlo por tramos de viewport. Funcionó, pero no está escrito.
- **La verificación pide `?bar=0`, kanban y hojas:** son pruebas de la demo, no genéricas.

## Autocrítica: qué sigue pareciendo "hecho con IA"

- **El héroe "titular serif + tarjeta de panel con gráfica"** es el arquetipo de landing SaaS de 2024–2026. El cristal lo viste, pero la composición es previsible.
- **Las píldoras dentro del titular** quedan vistosas pero algo de pegatina. "más empresa [n8n]" no significa gran cosa: la píldora decora más de lo que dice.
- **Los datos de la tarjeta héroe son de atrezo,** con la etiqueta "Ejemplo" pero inventados, y el testimonio es inventado (Marta Ibáñez, Zaragoza). En una web real serían lo primero en caer.
- **Las tres tarjetas de servicio con icono en círculo de degradado, título, párrafo y viñetas** son el bloque más genérico de la página. La skill no ofrece nada mejor para "3 servicios".
- **Las métricas en píldora** se ven bien a 1440, pero en móvil se apilan tres estadios gigantes y el efecto pierde gracia. El texto pequeño sobre la parte clara del degradado anda justo de contraste (~4,5:1).
- **Mucho aire uniforme entre secciones.** Todas tienen el mismo ritmo y falta un cambio de escala o de fondo que marque capítulos.
