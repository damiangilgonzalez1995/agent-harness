# Rendimiento y móvil

Qué cuesta una escena por capas y cómo se mide. Lo básico está en el SKILL.md (solo `transform` y `opacity`,
`will-change` con medida, `100svh`); aquí van los números y las trampas.

## Presupuesto

| Concepto | Objetivo |
| --- | --- |
| Capas por escena | 3 a 5 |
| Peso por capa de fondo (WebP) | Menos de 300 KB |
| Peso por recorte (WebP) | Menos de 150 KB |
| Ancho de la imagen | El que se ve: 2000 px en escritorio, unos 1000 px en móvil |
| `will-change: transform` | Como mucho 5, solo en capas que se mueven |
| Recorrido (`--rango`) | Hasta 120 px en escritorio, 56 px en móvil |

Memoria: una imagen descomprimida ocupa ancho × alto × 4 bytes. Una capa de 2000 × 1125 son unos 9 MB y cinco
capas, unos 45 MB solo de texturas. En un móvil de gama baja eso es lo que hace que el scroll tire a trompicones,
más que el JavaScript.

## Servir la capa al tamaño que se ve

```html
<img class="capa" style="--prof: 0.5" alt="" width="2000" height="1125" decoding="async"
     src="capas/layer-1-1000.webp"
     srcset="capas/layer-1-1000.webp 1000w, capas/layer-1-2000.webp 2000w"
     sizes="100vw">
```

El navegador elige según el ancho y la densidad de pantalla. Las capas de una escena comparten proporción, así
que un `srcset` por capa no descuadra la composición.

## Por qué solo `transform` y `opacity`

El navegador pinta en tres fases: layout (qué mide y dónde va cada cosa), paint (los píxeles de cada capa) y
composite (apilar las capas ya pintadas, en la GPU). `transform` y `opacity` solo tocan la última. Mover `top`,
`margin` o `background-position` obliga a repetir las dos primeras en cada fotograma, y con imágenes grandes
eso es lo que se nota. `background-attachment: fixed` obliga a repintar en cada scroll y iOS lo ignora.

## Lo que rompe en móvil

- **`100vh`**: en móvil incluye la zona de la barra del navegador y recorta la escena. `100svh` es el alto con
  las barras visibles.
- **`overflow: hidden`** en la escena: la convierte en un contenedor de scroll, rompe el `position: sticky` de lo
  que lleve dentro y puede interferir con el scroll táctil. `overflow: clip` recorta sin crearlo.
- **`100vw`**: incluye la barra de desplazamiento y provoca scroll horizontal. Usa `100%`.
- **Listeners de scroll sin `{ passive: true }`**: el navegador espera a que acaben para poder hacer scroll.
- **Leer y escribir intercalado** (`getBoundingClientRect()` y `style.transform` por capa): fuerza un layout por
  capa. `parallax.js` lee todo primero y escribe después.

## Medir

1. **DevTools, panel Performance**, con el throttling de CPU en 4× o 6×, haciendo scroll por la escena. En la
   línea de tiempo no debe aparecer «Recalculate style» ni «Layout» por fotograma, solo «Composite layers».
2. **Capas**: en DevTools, el panel Layers (o Rendering → Layer borders) enseña cuántas capas hay y su memoria.
3. **Automático**: el revisor (`scripts/revisar-capas.mjs`) detecta lo que se puede ver en el código y el
   fragmento de Playwright del SKILL.md comprueba los `transform` y el scroll horizontal. Ninguno de los dos
   sustituye a mirar el panel Performance en un móvil real al menos una vez.

## Mover con otro motor de scroll

Si el proyecto ya usa GSAP ScrollTrigger o Lenis, no cargues `parallax.js`: usa una línea de tiempo por escena
con `scrub` y, por capa, `y` de `-rango × (1 - prof)` a `+rango × (1 - prof)`. Es la misma fórmula del CSS, y el
`prefers-reduced-motion: reduce` se respeta igual (con `gsap.matchMedia()` o comprobándolo antes de crear la
línea de tiempo).
