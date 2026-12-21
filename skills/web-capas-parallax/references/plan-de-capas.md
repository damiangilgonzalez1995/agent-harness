# Plan de capas

Una escena por capas se decide en papel antes que en código: cuántos planos, qué lleva cada uno, a qué ritmo
se mueve y dónde queda el titular. Un `--prof` mal repartido no se arregla con más JavaScript.

## Recetas por tipo de escena

| Escena | Capas (de atrás hacia delante) | `--prof` | Hueco del titular |
| --- | --- | --- | --- |
| Paisaje (amanecer, océano, montañas) | Cielo · montañas lejanas · colinas · sujeto · hierba o rocas | 0 · 0.3 · 0.6 · 1 · 1.4 | El cielo, arriba |
| Producto flotando | Fondo liso o degradado · sombra o reflejo · producto · partículas o hojas | 0 · 0.5 · 1 · 1.5 | A un lado del producto |
| Ciudad o interior | Fondo · edificios o pared lejana · plano medio · primer plano con desenfoque horneado | 0 · 0.4 · 0.8 · 1.3 | Sobre la zona vacía del plano medio |
| Sección editorial | Textura de fondo · forma grande · recorte del sujeto | 0 · 0.5 · 1.2 | Columna de texto, no sobre el sujeto |

Tres capas bien repartidas dan más profundidad que seis juntas. Si dos capas tienen casi el mismo `--prof`,
fúndelas en una.

## Pedirle las capas a `nano-banana`

1. **Una imagen** con separación clara de profundidad y espacio vacío para el titular, sin texto ni logos
   (el cierre de prompt está en la skill `nano-banana`).
2. **`layers`** con tantas capas como filas tenga el plan. Salen alineadas al píxel: `layer-0` es el fondo con
   el hueco rellenado y `layer-1..N` son recortes transparentes de atrás hacia delante.
3. **Mira cada capa** antes de montar nada: un halo claro en el borde de un recorte, un objeto partido entre dos
   capas o un fondo mal rellenado se ven en cuanto se mueve la escena. Si falla una, repite esa separación una vez
   con otro número de capas.
4. Pasa a WebP y revisa el peso (ver [rendimiento-y-movil.md](rendimiento-y-movil.md)).

## Variantes de color de un producto

Cada variante es la misma capa del producto recoloreada con `nano-banana edit`, con la misma forma, posición y
luz. Se apilan en el mismo sitio, todas con el mismo `--prof`, y se cambia de una a otra con un fundido de
`opacity` (nunca moviendo ni escalando). Solo la variante visible lleva `opacity: 1`; las demás, `0` y
`aria-hidden="true"`. El selector es un grupo de botones reales, con foco visible y el nombre del color como
texto accesible.

## El titular

El texto va en el HTML, por delante de las capas, con su sombra o su degradado detrás. El hueco se decide aquí,
en el plan: si hay que tapar una parte del sujeto para que el texto se lea, el plan está mal y se rehace la
imagen, no el CSS.

## Si no hay imágenes todavía

`assets/ejemplo.html` monta una escena con cuatro capas SVG de relleno: sirve para validar el movimiento, el
reparto de `--prof` y el comportamiento en móvil antes de generar nada. Cuando lleguen las imágenes, solo
cambian los `src`.
