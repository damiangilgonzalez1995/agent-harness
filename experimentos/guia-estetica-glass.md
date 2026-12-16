# Guía: cómo conseguir la estética glass en tus apps web

Complementa el informe de 2026-11-23. El prototipo está en `experimentos/prototipo-glass-ui/` (desechable).

## ¿Eres capaz? Sí. El 80 % es CSS

El look descansa en tres decisiones de diseño, no en tecnología difícil:

1. **Paleta acotada**: fondo casi negro (o gris claro) y **un solo** degradado vivo por pantalla.
2. **Todo redondo**: píldoras (`border-radius: 9999px`) y tarjetas de 28–36 px.
3. **Cristal con borde luminoso**: relleno translúcido, `backdrop-filter: blur() saturate()`, un borde de 1 px blanco al 18 % y un brillo interior arriba.

Con esas tres cosas en CSS plano ya tienes el 80 % del efecto. El otro 20 % (fondos que se mueven, refracción tipo lente, cifras de puntos, muelles) son librerías que se instalan y se usan con poco código.

## Escalera de dificultad: qué técnica conseguir primero

| Nivel | Técnica | Herramienta | Dificultad | Navegadores |
|---|---|---|---|---|
| 1 | Cristal básico, píldoras, tokens | CSS plano o Tailwind v4 | Baja | Todos |
| 1 | Grano anti-bandas | SVG `feTurbulence` en data-URI | Baja (copiar y pegar) | Todos |
| 1 | Fondo de manchas de color | `radial-gradient` + `filter: blur()` | Baja | Todos |
| 2 | Cifras de puntos | Fuente **Doto** (Fontsource) | Baja | Todos |
| 2 | Movimiento con muelles, `layoutId` | **Motion** (`motion/react`) | Media | Todos |
| 2 | Fondo fluido animado | **Paper Shaders** (`MeshGradient`, `GrainGradient`) | Media | Navegadores con WebGL2 |
| 3 | Gráficas a mano (curva, onda) | SVG + Motion | Media | Todos |
| 4 | Refracción tipo "Liquid Glass" | SVG `feDisplacementMap` en `backdrop-filter` | Alta y frágil | **Solo Chromium**; Safari y Firefox reciben blur normal |
| 5 | Objetos 3D (vaso, botella) | Spline / Blender → PNG; o React Three Fiber | Alta | — |

Recomendación: no persigas el nivel 4 ni el 5 al principio. Los niveles 1 a 3 ya dan el look.

## Stack recomendado (versiones vigentes a 2026-11-26)

| Capa | Paquete | Versión | Nota |
|---|---|---|---|
| Build | `vite` + `react` + TypeScript | 8.4.0 / 19.3.1 | Arranque rápido, recarga instantánea |
| Estilos | `tailwindcss` + `@tailwindcss/vite` | 4.3.5 | Tokens con `@theme`; también sirve CSS plano |
| Animación | `motion` | 14.14.0 | Antes Framer Motion; muelles, gestos, `AnimatePresence` |
| Fondos | `@paper-design/shaders-react` | 0.0.82 | **Instalar con `--save-exact`**: rompe la API entre versiones 0.0.x |
| Cifras | `@fontsource/doto` | 5.3.0 | Solo números cortos, siempre con `aria-label` |
| Texto | `@fontsource-variable/geist` | 5.3.0 | O Inter / Instrument Sans |
| Iconos | `lucide-react` | 1.81.0 | Trazo fino |
| Verificación | `playwright` | 1.65.1 | Capturas a 390×844 |

**¿Y si no uso React?** La estética no depende de React. En Vue o Svelte: el CSS es idéntico, Paper Shaders tiene versión en JS puro (`@paper-design/shaders`) y Motion tiene versión JS (`motion`). En **Preact** (tu frontend de Vera) funciona el CSS, y Motion para React a través de `preact/compat`. Para **app nativa**: Expo con `expo-blur` y `@shopify/react-native-skia`.

## Herramientas que no son código

| Para qué | Herramienta |
|---|---|
| Diseñar y exportar fondos o mapas de refracción | Figma |
| Fondos de shader sin código | Paper (paper.design, el editor de los mismos shaders), Unicorn Studio |
| Objetos 3D como PNG | Spline (en el navegador), Blender |
| Retratos y portadas con desenfoque | Generador de imágenes con IA + desenfoque direccional y grano en post. Sin parecidos a personas reales |
| Referencias visuales | Mobbin, Refero, Dribbble ("glassmorphism app", "dot matrix UI") |
| Vídeo de presentación | Jitter, Rive, After Effects |

## Lo que ya tienes en Claude Code y te ayuda

Skills instaladas que encajan con este trabajo:

- `tastemaker`: aplica una estética a tu app y extrae el look de una captura.
- `diseno-apple`: materiales translúcidos, profundidad y muelles al estilo de Apple.
- `animar`: construye cada microinteracción.
- `mejor-colores` y `mejor-accesibilidad`: contraste del texto sobre degradados y `prefers-reduced-motion` / `prefers-reduced-transparency`.
- MCP `mobbin` e `inspo`: buscar referencias reales antes de maquetar.

## Las 5 trampas que más se ven

1. **Degradado vivo en todo**: se pierde el lujo. Uno protagonista por pantalla.
2. **`backdrop-filter` dentro de un padre con `transform` u `overflow: hidden`**: el cristal sale plano.
3. **Demasiadas superficies de cristal**: más de 3–4 visibles a la vez hacen sufrir la GPU del móvil.
4. **Animar el `blur`**: anima `opacity` y `transform`, nunca el filtro.
5. **Texto blanco sobre degradado sin velo**: no llega a contraste 4,5:1. Pon un degradado oscuro debajo.

## Cómo llevarlo a una app tuya

1. Copia `tokens.css` y `glass.css` del prototipo a tu proyecto. Con eso ya tienes el nivel 1.
2. Añade Motion y los presets de muelle.
3. Pon Paper Shaders en **un** fondo (el héroe o el reproductor), con fallback CSS.
4. Deja la refracción para el final, en uno o dos botones como mucho.
