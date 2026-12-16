# Variante B · Método de Ender López («Tu web con IA, con gusto»)

Archivo: `variantes/B.html` · Capturas: `capturas/B-1440.png`, `B-1440-scroll.png`, `B-390.png`, `B-390-scroll.png`

## Qué tomo de cada referencia (paso 1 del método)

Las referencias de estilo salen del MCP `inspo` (con captura: 1 `recommend`, 1 `search_screens` y 3 `get_screen`). Las de movimiento son de la lista de la guía; de esas no saqué captura y las usé de memoria (ver problemas).

1. **https://adcker.com/** (estilo general, con captura): fondo casi negro (#11100e), texto blanco roto, mayúsculas condensadas enormes que mandan sobre todo lo demás, y una foto pequeña dentro de la tipografía como «mirilla». De ahí sale la portada: la foto empieza pequeña detrás de SYMPLIA y crece.
2. **https://basement.studio/** (estilo general, color, con captura): un único acento naranja quemado sobre negro. En basement solo aparece en la luz de la foto; aquí lo subí a #ff5a1f y lo usé en el CTA, las cifras, los números de paso y la tarjeta 3.
3. **https://reactbits.dev/text-animations/split-text** + **https://ui.aceternity.com/components/3d-card-effect** (movimiento, sin captura): de React Bits, el título partido en letras que se animan una a una. De Aceternity, las tarjetas inclinadas en 3D con perspectiva. Reimplementado con GSAP, sin copiar su código React.

Vista y descartada: https://northkingdom.com (titular partido por una pieza de vídeo). Se parecía demasiado a la idea de adcker y además su acento es frío.

## Qué aportó el método

- **Las referencias antes que el prompt.** Obliga a decidir el look antes de escribir código: negro, una sola tipografía condensada y un solo acento. Sin ese paso habría salido el típico degradado violeta de «agencia de IA».
- **Una coreografía cerrada** (su PROMPT 1, adaptado). Es lo más valioso: seis comportamientos concretos y comprobables. Cumplidos:
  1. Portada fija durante 160 % del alto de pantalla. SYMPLIA se separa letra a letra desde el centro (desplazamiento, giro y desvanecido) y la foto de oficina pasa de rectángulo con esquinas redondeadas a pantalla completa con clip-path. Al final entra «Menos papeleo. Más empresa.».
  2. Servicios: las 3 tarjetas arrancan apiladas en el centro, inclinadas en 3D (rotateX 38°, rotateZ en abanico), y se separan una a una hasta su sitio en la cuadrícula. La sección queda fija 150 % del alto de pantalla.
  3. Fotos de Unsplash (circuito, panel de gráficas, oficinas) con parallax por scrub: se mueven entre ±7 % y ±15 % mientras el texto va a velocidad normal.
  4. Cada bloque `.rv` entra con y+opacidad al llegar a él. Las cifras cuentan hasta su valor.
  5. CTA magnético: el botón sigue al cursor en un radio de unos 120 px y la etiqueta se mueve un poco menos, para dar efecto de capas. Solo funciona con ratón (`hover:hover`).
  6. Lenis conectado al ticker de GSAP para el scroll suave. Los enlaces del menú también usan `lenis.scrollTo`.
- **«Ningún título se corta a mitad de palabra».** Una regla concreta que obliga a revisarlo: `hyphens:none`, `word-break:keep-all`, `text-wrap:balance` y SYMPLIA en `nowrap` a `min(25vw,340px)`. En las capturas no hay ninguna palabra partida, ni siquiera AUTOMATIZACIONES a 390 px.

## Qué hice por mi cuenta (el método no lo dice)

- Elegí la tipografía: Archivo con eje de anchura (62–72 %) para los títulos e Instrument Sans para el texto.
- Escribí todo el texto, con la estructura de 7 secciones del brief.
- **La técnica de las tarjetas.** Primero se colocan en su cuadrícula final y GSAP las anima *desde* el punto de la pila. El punto se calcula con `offsetLeft/offsetTop`, sin transformaciones. Así la misma coreografía vale para 3 columnas en escritorio y para una columna en móvil.
- Respeto `prefers-reduced-motion`: sin GSAP, la página queda estática y legible.
- Los arreglos que salieron al mirar las capturas:
  - clip-path de la portada descentrado: el navegador resume `inset(30% 38% 34% 38%)` en 3 valores y GSAP los mezclaba mal. Lo arreglé con `fromTo` explícito.
  - columnas descompensadas por AUTOMATIZACIONES: `minmax(0,1fr)` y un h3 más pequeño.
  - el menú con `mix-blend-mode: difference` se ensuciaba sobre los titulares en móvil: lo cambié por un degradado opaco.
  - `toLocaleString('es-ES')` no pone el punto en 1200 (agrupa a partir de 5 cifras): lo formateo a mano.
  - un titular de resultados de 5 líneas a 1440 px: lo acorté.
  - en móvil, las tarjetas no cabían en 844 px: compacté tamaños.

## Tiempo aproximado

~35 min: 5 de lectura y referencias, 12 de código, 18 de 4 rondas de capturas y arreglos.

## Problemas que encontró el propio método

- **Está pensado para una persona con navegador**, que mira las webs de movimiento y las captura. Un agente no puede capturar *movimiento*: de React Bits y Aceternity solo tengo el nombre del efecto, y la guía misma reconoce que con un enlace «no ve cómo se mueve». El paso de «capturas» solo funcionó para el estilo, a través de `inspo`.
- Las referencias que recomienda para el estilo (Figma for Motion y MotionSites) son de pago. Tuve que sustituirlas por webs reales del archivo de `inspo`.
- El prompt no habla de accesibilidad, de movimiento reducido ni de qué hacer con una sección fija en móvil. «Revisa que se vea bien en el celular» se queda corto para coreografías fijas.
- La coreografía es la misma para cualquier negocio: sirve igual para una peluquería que para una agencia de IA. El resultado tiene oficio, pero es intercambiable.

## ¿La coreografía cumplió en móvil?

**Sí, con matices**, comprobado en capturas de 390×844 en varios puntos del scroll:
- **Portada:** fija, letras separándose y foto creciendo, todo bien (el recorte inicial es más estrecho, 22 % lateral).
- **Tarjetas:** se separan de la pila a una columna vertical y las tres caben en pantalla, pero justas. Con fuentes más grandes del sistema, la tercera se cortaría.
- **Lenis:** no suaviza el táctil (`syncTouch` desactivado, a propósito), así que en móvil el scroll es el nativo y no hay tirones.
- **Botón magnético:** desactivado en táctil (no tiene sentido).
- **No lo probé en un móvil real.** Ender pide «bájala de principio a fin en tu celular» y Playwright no mide si va fluido: las dos secciones fijas con `clip-path` y transformaciones 3D son lo que más podría trabarse en un Android de gama baja.

## Autocrítica: qué sigue pareciendo «hecho con IA»

- **El lenguaje de «agencia oscura con mayúsculas condensadas y un acento naranja».** Es exactamente lo que la guía propone para «que se vea de agencia». Pero se ha convertido en otro molde: parece una plantilla de Awwwards de 2024.
- **Las fotos de Unsplash** (oficina vacía, circuito, gráficas en un monitor) son genéricas y no cuentan nada de pymes españolas. El circuito en concreto es el cliché de la tecnología.
- **El testimonio sin nombre** («Responsable de operaciones, Zaragoza») resulta poco creíble, aunque era lo honesto sin inventar personas.
- **La retícula de secciones** es la misma en todas: etiqueta «01 — …» + titular gigante + texto gris. Las secciones de pasos y de FAQ son listas con líneas finas, correctas pero sin idea propia.
- **Detalle pendiente:** en la lista de pasos, el texto queda algo despegado del titular cuando este ocupa una sola línea (alineación por línea base). No lo pulí.
