# Catálogo de animaciones: una distinta por idea

Para decks de clase (y para cualquier deck que quiera más que el diagrama por pasos). Cada
diapositiva de contenido avanza por clics con `<Build at={n}>` (o con un componente que lea `clicks`
de `useDeck()` y llame a `registerMax(n)`, ver [fondos-y-diagramas.md](fondos-y-diagramas.md)), en
3 a 5 pasos. Cada clic **cambia el propio objeto**: se dibuja, se tacha y se reescribe, crece, se
separa o se gira. Una rejilla de tarjetas quietas unidas por flechas no cuenta como animación; un
proceso por pasos va con `FlujoIlumina` o con uno de estos tipos.

Las reglas del movimiento de [fondos-y-diagramas.md](fondos-y-diagramas.md) valen también aquí:
solo `transform`, `opacity`, `clip-path` o `stroke-dashoffset`; quieto con
`prefers-reduced-motion`; colores con `var(--…)`; sin dependencias nuevas.

## Cómo se nombra y se elige

Cada animación se nombra con **tipo + estilo** («mapa de ideas que crece, en estilo pizarra»). Al
planificar el deck, apunta en las `notes` de cada diapositiva el tipo y el estilo elegidos.

| Lo que se enseña | Tipo |
|---|---|
| Un proceso o flujo | pizarra dibujada a mano · flujo de partículas · línea de tiempo |
| Una definición, una idea fuerza | tipografía cinética · morph de formas |
| De qué está hecho algo | vista explosionada · capas en profundidad |
| Un antes y un después | cortinilla · historia con datos |
| Un detalle concreto en algo real | zoom de cámara · foco · anotaciones sobre una captura |
| Clasificar, agrupar | ordenar el desorden · mapa de ideas que crece |
| Un comando y su respuesta | terminal que escribe |
| Comprobar que se ha entendido | tarjeta de pregunta |

## Los 16 tipos

| Tipo | Cómo se ve | Técnica |
|---|---|---|
| Pizarra dibujada a mano | Trazos que se dibujan, letra manuscrita, papel claro | SVG con `pathLength` y `stroke-dashoffset` |
| Tipografía cinética | Palabras que entran, se tachan y se sustituyen; una frase grande en el centro | `Build` por palabra, `transform` y `opacity` |
| Vista explosionada isométrica | Las capas de un objeto se separan en vertical y se etiquetan | `translateY` por capa en una vista isométrica |
| Zoom de cámara | El plano entero y luego la cámara se acerca al detalle | `translate` + `scale` hacia el elemento |
| Cortinilla antes/después | Una barra barre la pantalla y revela la versión nueva | `clip-path: inset()` |
| Historia con datos | Un gráfico sobrio que se dibuja y se anota con la conclusión | SVG que se dibuja; una sola anotación |
| Flujo de partículas | Puntos de luz que viajan por un recorrido sobre fondo oscuro | `canvas` con `requestAnimationFrame` |
| Tarjeta de pregunta | La pregunta delante; se gira y enseña la respuesta | `rotateY` con `backface-visibility: hidden` |
| Foco | Pantalla oscurecida y un círculo de luz que salta de detalle en detalle | `@property` para `--x`, `--y`, `--r` |
| Morph de formas | Una figura plana que se transforma en otra | `clip-path: polygon()` con el mismo número de puntos |
| Ordenar el desorden | Fichas revueltas que vuelan a su grupo | técnica FLIP |
| Terminal retro | Un comando que se escribe letra a letra y su respuesta en verde fósforo | `Build` por línea; `steps()` para el tecleo |
| Línea de tiempo | Un eje que crece y en él se encienden los hitos | `scaleX` del eje y `Build` por hito |
| Capas de cristal 3D | Paneles translúcidos en perspectiva que se separan | `perspective` + `translateZ` |
| Anotaciones sobre una captura | Círculos y flechas de rotulador sobre una imagen real | SVG encima de la imagen, trazos que se dibujan |
| Mapa de ideas que crece | Una idea central de la que brotan ramas una a una | SVG; `Build` por rama |

## Variedad

- Un mismo tipo no aparece en más de 2 diapositivas seguidas.
- Un deck de clase usa al menos 5 tipos distintos.
- Las capturas reales van dentro de un `BrowserFrame` o anotadas encima.
- Una web dibujada en miniatura solo se usa cuando el tema es el diseño mismo.
- Si el proyecto ya tiene escenas o piezas animadas de decks anteriores (cursores, sellos,
  contadores), se reutilizan antes de escribir otras.
