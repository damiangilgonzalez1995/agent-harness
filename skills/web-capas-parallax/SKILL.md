---
name: web-capas-parallax
description: "Use when building a site of stacked image layers that move at different speeds on scroll (hero scenes, product reveals): layer plan, parallax.css, JS fallback, reduced motion, mobile. NOT motion durations and easing (that is `motion-craft`), NOT one animation (that is `animar`), NOT an award-style site (that is `sitios-calidad-premio`)."
tags: [parallax, layers, scroll, web, depth, hero]
recommends: [nano-banana, motion-craft, animar, sitios-calidad-premio, animation-performance, mejor-accesibilidad, mejor-colores]
profiles: [ui, full]
origin: damiangil
---

# Webs por capas con parallax

La profundidad la dan las imágenes: una escena partida en planos (fondo, medios, sujeto, primer plano). El movimiento es solo un desplazamiento vertical distinto por plano mientras la página baja. Esta skill decide el plan de capas, monta la escena, mueve únicamente `transform` y la comprueba en escritorio, en móvil y con «reducir movimiento».

## Cuándo sí y cuándo no

- **Sí**: una portada con escena por capas, un producto que flota sobre varios planos, una sección de scroll con profundidad.
- **No**: duraciones, curvas y qué no animar (`motion-craft`); construir una animación concreta (`animar`); un sitio de calidad de premio con GSAP, shaders y coreografía (`sitios-calidad-premio`); fabricar o separar las imágenes (`nano-banana`).
- Si el proyecto ya tiene un motor de scroll (GSAP ScrollTrigger, Lenis), no añadas otro: mueve las capas desde ese, con la fórmula del paso 4.

## Qué hay en la skill

| Pieza | Para qué |
| --- | --- |
| [assets/parallax.css](assets/parallax.css) | La escena, las capas y el movimiento con `animation-timeline`, sin JS |
| [assets/parallax.js](assets/parallax.js) | Respaldo con `requestAnimationFrame` para los navegadores sin `animation-timeline` |
| [assets/ejemplo.html](assets/ejemplo.html) | Una escena completa que funciona sin imágenes: cópiala y cambia los `src` |
| [scripts/revisar-capas.mjs](scripts/revisar-capas.mjs) | Revisor estático: errores de rendimiento y accesibilidad antes de abrir el navegador |
| [references/plan-de-capas.md](references/plan-de-capas.md) | Cómo repartir la profundidad, recetas por tipo de escena y el selector de color |
| [references/rendimiento-y-movil.md](references/rendimiento-y-movil.md) | Presupuesto de peso y memoria, `srcset`, medición y lo que rompe en iPhone y Android |

## Paso 1. Plan de capas, antes de escribir código

Escribe la lista: una fila por capa, con su contenido y su `--prof`.

| `--prof` | Plano | Se nota |
| --- | --- | --- |
| `0` | Fondo lejano (cielo, pared, horizonte) | Recorre todo el rango: lo más lento respecto a la página |
| `0.3` a `0.7` | Planos medios (montañas, edificios) | Escalonado entre el fondo y el sujeto |
| `1` | El sujeto principal | Se mueve con la página: es el ancla de la mirada |
| `1.2` a `1.6` | Primer plano (hojas, rocas, borde) | Más rápido que la página |

- De 3 a 5 capas. Con más sube el coste de GPU y el efecto no mejora.
- `--prof` siempre entre 0 y 2: fuera, la capa deja ver su borde (el revisor lo marca).
- El titular tiene su hueco libre en la imagen y no se cruza con el sujeto.
- Si las capas no existen, salen de `nano-banana` (una imagen con separación clara de profundidad y espacio para el titular, y después `layers`). Si ya hay PNG, SVG o capas de un editor, úsalas tal cual.

Hecho cuando la lista está escrita, cada capa tiene su `--prof` y el titular tiene hueco.

## Paso 2. Preparar las imágenes

- WebP (o AVIF), a la medida que se ve. Capa de fondo por debajo de 300 KB y recortes por debajo de 150 KB; el límite que avisa el revisor son 300 KB.
- Todas las capas de una escena con la misma proporción. Las de `nano-banana layers` ya salen alineadas al píxel.
- `width` y `height` reales en cada `<img>` para que la página no salte; `alt=""` (son decorativas).
- La capa que pinta la portada lleva `fetchpriority="high"`; las demás, `decoding="async"`; las que quedan por debajo del primer pantallazo, `loading="lazy"`.

## Paso 3. Montar la escena

1. Copia `parallax.css` y `parallax.js` al proyecto (y enlázalos). El HTML:

```html
<section class="capas" data-capas>
  <img class="capa" style="--prof: 0"    src="capas/layer-0.webp" alt="" width="1920" height="1080" fetchpriority="high">
  <img class="capa" style="--prof: 0.5"  src="capas/layer-1.webp" alt="" width="1920" height="1080" decoding="async">
  <img class="capa" style="--prof: 1.3"  src="capas/layer-2.webp" alt="" width="1920" height="1080" decoding="async">
  <div class="titular"><h1>…</h1></div>
</section>
<script type="module" src="parallax.js"></script>
```

2. `--rango` (px que recorre una capa lejana) se ajusta en `.capas`; el CSS ya lo baja a 56 px en pantallas de hasta 640 px.
3. En React, Vue o Svelte el marcado es el mismo; el respaldo se arranca con `const parar = iniciar()` al montar y se llama a `parar()` al desmontar.

Hecho cuando la escena se ve completa y bien compuesta **sin moverse** (así la verá quien reduzca el movimiento).

## Paso 4. Cómo se mueve

Una capa de profundidad `prof` se desplaza `(p - 0.5) × 2 × rango × (1 - prof)` píxeles, donde `p` va de 0 (la escena entra por abajo) a 1 (sale por arriba). En el medio nada se mueve; `prof 1` no se mueve nunca.

- **Vía sin JS (la principal).** `view-timeline` en la escena y `animation-timeline` en cada capa, con `animation-range: cover`. Corre fuera del hilo principal. Chrome y Edge la traen desde la 115 y Safari desde la 26; en Firefox y otros, mira caniuse.com antes de darla por hecha.
- **Respaldo.** `parallax.js` hace lo mismo con `requestAnimationFrame` y un `IntersectionObserver` que solo mueve las escenas visibles. Si el navegador soporta `animation-timeline`, no hace nada. Lee todas las posiciones y después escribe todos los `transform`, con el listener de scroll en `passive`.
- **Puntero (opcional).** Mover capas con el ratón solo con `(hover: hover) and (pointer: fine)` y dentro del mismo `prefers-reduced-motion`. En táctil, nada.
- No secuestres el scroll: nada de `wheel` con `preventDefault`, ni de saltos forzados entre secciones.

## Paso 5. Que el texto se lea

- El titular va por delante de las capas (`.titular`, con `z-index`), con una sombra suave o un degradado de fondo detrás del texto. No uses `backdrop-filter` ni `filter: blur()` sobre capas grandes: es caro.
- Mide el contraste del texto contra la parte más clara de la imagen detrás de él, no contra la media: 4.5:1 mínimo (`mejor-colores`).
- Ningún texto horneado dentro de las imágenes. Lo que la escena cuenta va también en texto real.

## Paso 6. Movimiento reducido y accesibilidad

- Con `prefers-reduced-motion: reduce` no se mueve ninguna capa y la escena sigue entera. En el CSS el movimiento vive solo dentro de `@media (prefers-reduced-motion: no-preference)`; en JS se comprueba al arrancar y se escucha el evento `change`.
- Las capas son decorativas: `alt=""`. Nada esencial puede existir solo en una capa que se mueve.
- Recorrido moderado: hasta 120 px en escritorio y 56 px en móvil. Más marea a quien tiene sensibilidad vestibular, aunque no lo haya pedido.
- Para el resto de comprobaciones de accesibilidad, `mejor-accesibilidad`.

## Paso 7. Rendimiento

- Solo `transform` y `opacity`. Nunca `top`, `left`, `margin`, `width`, `height` ni `background-position`, y nunca `background-attachment: fixed`.
- `will-change: transform` únicamente en las capas que se mueven y solo mientras se mueven (el CSS lo pone dentro del `@supports`); como mucho cinco.
- Sin `filter: blur()` sobre capas grandes en movimiento: si quieres desenfoque, va horneado en la imagen.
- Cada capa 2000 × 1125 ocupa unos 9 MB descomprimida en memoria de GPU, así que cinco son unos 45 MB. En móvil sirve versiones más pequeñas (`srcset`, ver [references/rendimiento-y-movil.md](references/rendimiento-y-movil.md)).
- Una página con varias escenas funciona igual: cada una declara su propia línea de tiempo.

## Paso 8. Móvil

- Alto de la escena en `100svh`, no `100vh`: la barra del navegador móvil no la recorta.
- `--rango` más corto, imágenes más ligeras y sin parallax por puntero.
- `overflow: clip` en la escena (no `hidden`, que la convierte en un contenedor de scroll y rompe el `position: sticky` de lo que lleve dentro) y nada con `100vw` (la barra de desplazamiento provoca scroll horizontal).
- Al girar el teléfono la escena puede quedar muy baja: fija el encuadre con `object-position` en las capas que lo necesiten.

## Paso 9. Comprobar

```bash
node <skill>/scripts/revisar-capas.mjs <carpeta del sitio>
```

Sale con 1 si hay errores, 0 si no, y 2 si no encuentra nada que revisar. Después, con Playwright en el proyecto (la primera vez `npm i -D playwright && npx playwright install chromium`), abre la página y mide en escritorio (1440 × 900) y en móvil (390 × 844), con y sin reducir movimiento:

```js
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.goto(url);
for (const y of [0, 300, 600]) {
  await page.evaluate((y) => scrollTo(0, y), y);
  await page.waitForTimeout(250);
  const transforms = await page.$$eval('.capa', (els) => els.map((e) => getComputedStyle(e).transform));
  const sinScrollHorizontal = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  await page.screenshot({ path: `capas-${y}.png` });
}
```

Hecho cuando:

- [ ] El revisor sale con 0 errores.
- [ ] Con `reducedMotion: 'reduce'` todos los `transform` son `none`.
- [ ] Sin reducir, los `transform` cambian con el scroll y las capas de `--prof` distinto se mueven distinto.
- [ ] No hay scroll horizontal en ninguno de los dos tamaños.
- [ ] En las capturas el titular se lee y ninguna capa deja ver su borde.

## Fallos típicos

| Síntoma | Causa |
| --- | --- |
| Se ve el borde de una capa al llegar a un extremo | `--prof` fuera de 0 a 2 o `--rango` cambiado sin ajustar el sobrante de la capa |
| La escena parece plana | Los `--prof` están muy juntos: reparte de 0 a 1.4 |
| La página salta al cargar | Falta `width` y `height` en las imágenes |
| Va a tirones en iPhone o Android | `background-attachment: fixed`, un `filter` sobre capas grandes o JS que toca `top` en cada scroll |
| No se mueve nada en un navegador viejo | Falta cargar `parallax.js` |
