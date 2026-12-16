# Variante C: kit GetLayers / textura-agency `ai-design-vault`

Archivo: `variantes/C.html`. Capturas: `capturas/C-1440.png`, `C-1440-scroll.png` y `C-390.png`, hechas con `notas/capturar.cjs`, el mismo script que el resto de variantes. Las pruebas de QA y las capturas del menú en modo claro y oscuro están en `notas/C-qa/`.

## Qué leí del kit

- `.claude/skills/motion-system/SKILL.md` y `qa-verify/SKILL.md`.
- Las reglas `rules/motion.md` y `rules/design-tokens.md`, y `AGENTS.md` (sus reglas duras).
- Del Obsidian: `frontend/motion-system.md`, `motion-bindings.md`, `text-motion.md` y `design-system.md`.
- `rules/menus.md` **no existe en el vault**. Está en el starter Next.js (`next16-claude-starter/.claude/rules/menus.md`, más la nota `obsidian/frontend/mobile-menus.md`), y lo usé desde allí.

## Qué aportó el kit

Todo lo que aportó es rigor de ingeniería. No aportó nada estético.

- **Tokens en 3 niveles con gramática fija.**
  - Nivel 1: `--raw-*`, el único con literales.
  - Nivel 2: semánticos que nombran el propósito (`--action-primary`, `--menu-surface`…).
  - Nivel 3: capa de tema `--color-x: var(--x)` y unos pocos tokens de componente (`--radius-button`, `--radius-card`, `--size-touch-target`).
  - El modo oscuro reescribe **solo el nivel 2**. Sin el kit no lo habría hecho tan estricto, y con él el tema oscuro salió gratis y quedó coherente.
- **El contrato de movimiento.**
  - Primitivos `Inview` / `SpringTrigger` / `Hover` / `Handle` con las props compartidas (`from`/`to`/`config`/`mode`/`delayIn`/`delayOut`/`disableOnMobile`).
  - En vanilla viajan como `data-*` sobre el elemento semántico real, así que `tag` es el propio elemento.
  - La gramática de scroll `"top bottom"`, `"top top-=40"`.
  - Solo transform y opacity. El contenido está siempre en el DOM.
  - Reduced motion lleva cada elemento a su estado final, primitivo a primitivo.
  - La puerta de móvil va por instancia (la parallax del registro de la portada se apaga en móvil).
- **El binding.** `motion-bindings.md` manda `motion` para HTML plano: `motion@14.14.0` por jsDelivr, la misma versión instalada en `prototipo-glass-ui`.
  - Muelles con `animate(..., {type:"spring"})`.
  - El scrub va por `motionValue → springValue`, que es interrumpible.
- **Un único ticker.** Lo monté sobre el propio bucle de frames del binding (`Motion.frame.read(loop, true)` / `cancelFrame`), así que la página tiene literalmente un solo bucle rAF.
  - Cuenta referencias, se pausa con la pestaña oculta y comparte un único `resize` con debounce.
  - Encima hay un único oyente de scroll que da de alta en el ticker los SpringTrigger cercanos al viewport y los da de baja a los 180 ms sin scroll.
- **La receta de texto partido** para el h1: palabra a palabra, con recorte, leading 1.1, `justify-content` + `text-align` juntos y una copia plana `sr-only` para lectores y crawlers.
- **El menú móvil según `menus.md`.**
  - Hijo directo de `<body>`, que es el equivalente vanilla del portal. Es necesario porque la cabecera lleva `backdrop-filter`.
  - `top:0` + `100dvh` + `env(safe-area-inset-bottom)`, scroll interno y `overscroll-behavior: contain`.
  - Tokens propios `--menu-*` también en oscuro.
  - Primero se muestra y luego recibe el foco.
  - Escape cierra. Un enlace cierra el menú y después desplaza a la sección.
  - Bloqueo de scroll, `aria-expanded`/`aria-controls`, `inert` cuando está cerrado. Con el menú abierto, el resto de la página también queda `inert`, lo que hace de trampa de foco.
  - En reduced motion es un fundido simple.
- **La CAPA 2 de qa-verify como checklist.** Es lo que más valor dio: convirtió «mírala» en una lista verificable.

## Qué hice por mi cuenta (el kit no dice nada de esto)

- Toda la dirección estética:
  - Paleta: papel cálido, tinta, verde pino y un punto brasa.
  - Tipografías: Newsreader para titulares, Instrument Sans para texto, JetBrains Mono para datos.
  - La pieza de portada: un «registro de operaciones» con hora, herramienta y acción, en lugar de una ilustración.
  - Servicios como filas de libro contable en lugar de tres tarjetas iguales.
  - El raíl de progreso del método.
  - Los textos.
- El kit es una metodología de *cómo* construir, no de *qué* debe parecer. No tiene nada sobre paleta, tipografía, composición, jerarquía ni copy. Su `figma-to-section` da por hecho que **ya existe un diseño en Figma**, y aquí no había.
- El selector de casos por sector lo añadí para darle un uso real a `Handle`.
- El script de QA en Playwright (`C-qa/qa.cjs`): el kit describe los checks, pero no tiene herramienta que funcione sobre un HTML suelto.

## Adaptaciones que tuve que hacer a reglas pensadas para React/Tailwind

- La regla dice que `transition-*` va «en el atributo class, nunca en un archivo CSS». En un único HTML sin Tailwind eso no aplica. Puse las transiciones de hover/foco en `<style>`, solo de color/fondo/borde (y el giro del «+» del FAQ), con `var(--duration-fast)` y `var(--ease-entrance)`.
- `@layer components` sí lo respeté. En cambio, «el archivo de tokens solo tiene tokens» es imposible en un solo archivo.
- Las configuraciones de muelle viven en un objeto JS (`config.springs`), el equivalente a `lib/motion/config`. No son tokens CSS.

## Scripts del vault: qué se pudo usar

- **`verify.sh` (vault): sí, con truco.** El script lee `STACK_FILE` del entorno, así que le pasé un perfil propio (`C-qa/stack-c.json`: extensión `.html`, binding `motion`, styling `css`) y la ruta absoluta del HTML.
  - Resultado: **0 FAIL / 1 WARN / 3 SKIP** (`C-qa/verify.txt`).
  - El WARN son los hex del nivel 1. Lo mantengo a sabiendas: en un archivo único, la «entrada de estilos» es el propio HTML.
  - Control negativo: inyecté un `@keyframes` en una copia y dio FAIL, así que el check sí muerde.
  - **Bug encontrado en el kit:** si lo invocas con ruta *relativa* desde otra carpeta, hace `cd` y luego no encuentra `stack.sh`. Todas las llamadas a `stack_get` fallan… y aun así imprime **«0 FAIL — mechanical rules pass»**. Falla en abierto.
  - Los checks de niveles de token solo corren con Tailwind (`@theme inline`), así que aquí no aplican.
- **`tools/qa/*` (starter): no los usé.**
  - Exigen una URL HTTP de una build de producción: `checkTarget` hace `fetch`, que no acepta `file://`.
  - Además, `setup.mjs` instala Lighthouse, puppeteer-core, axe-core y WebKit en `~/.cache/next16-qa`. No lo ejecuté.
  - Con un servidor estático local (`python -m http.server`) y ese setup, `axe-sweep`, `check-motion` y `resize-check` probablemente funcionarían sobre este HTML, porque no dependen de Next. Lo dejo sin probar.

## Informe qa-verify (CAPA 2, a mano + `C-qa/qa.cjs`)

| Check | Resultado |
|---|---|
| Semántica | 1 h1, esquema 1-2-3 sin saltos, `header`/`nav`×2 con nombre/`main`/`footer`, todas las `section` con `aria-labelledby`, `lang="es"`, enlace «Saltar al contenido», foco visible (outline brasa) |
| Contraste AA | Sin fallos en claro y oscuro, a 1440 y 390, y en el menú abierto claro/oscuro. Se calcula componiendo los fondos con alfa |
| 320/360/390/430 px | `scrollWidth == innerWidth` en las cuatro; ningún elemento se sale |
| Objetivos táctiles | Ningún `a`/`button`/`summary` por debajo de 44×44 en móvil (también los enlaces del pie) |
| Reduced motion | Nada oculto ni a medio animar. El h1 no se parte; los raíles quedan llenos (estado final) |
| Un solo bucle | Como máximo 1 petición rAF por frame durante el scroll. Página quieta: 0 frames rAF en 1 s, 0 suscriptores. Pestaña oculta: ticker parado |
| Menú | Ocupa 0/844 = el viewport entero; el foco entra; el fondo queda `inert`; bloqueo de scroll; Escape cierra y devuelve el foco al botón; el enlace cierra, desplaza y lleva el foco al h2. Comprobado en claro y oscuro |
| Handle | Dos clics seguidos: gana el último y no queda a medio fundir |
| Consola | Sin errores a ningún ancho |

**Qué falló y arreglé:**

1. **Bucle inactivo.** El SpringTrigger en scrub se suscribía al ticker mientras su objetivo estuviera visible, así que la portada quieta pedía un rAF cada frame. Eso viola «una página quieta no cuesta nada». Lo cambié a un único oyente de scroll con baja a los 180 ms, y ahora son 0 frames en reposo.
2. **Logo SVG.** Usaba `fill="var(...)"` en atributos de presentación, que no es fiable entre navegadores. Lo pasé a clases CSS.
3. **`parsePos`** leía `m[1]` antes de comprobar `m`. Corregido.
4. **Antetítulo de portada:** dejaba «PYMES» huérfano a 390 px. Lo acorté.
5. **El raíl del método** era un `<li role=presentation>` metido en el `<ol>`. Lo saqué a un `div` hermano para que la lista solo contenga pasos.

**Qué no pude verificar:**

- Fidelidad de diseño: no hay Figma, y es la primera sección de qa-verify.
- iPhone real: el bug de la barra de iOS y `dvh`, los 60 fps en un móvil medio.
- Lighthouse/axe reales (ver arriba).
- Que el muelle «se sienta» bien: es juicio, y Playwright no lo mide.
- El presupuesto de JS de cliente no aplica: no hay islands. Se cargan unos 90 KB de `motion` por CDN para pocas animaciones. El propio kit avisa de que «una web con tres reveals no necesita la opción más grande», y es una crítica legítima a esta variante.

## Tiempo aproximado

Unos 50 min: 15 de lectura, 20 de construcción, 15 de QA y arreglos.

## Valoración: ¿mejora el GUSTO o la CALIDAD?

**Calidad y rigor, claramente. El gusto, nada.**

El kit no tiene ni una línea sobre cómo debe *verse* una web. Es un sistema de convenciones (tokens, contrato de movimiento, menús, QA) sacado de unos 50 sitios Next.js con mucha animación. Lo que se nota en el resultado:

- modo oscuro sin coste;
- 0 fallos de contraste;
- menú accesible de verdad;
- movimiento interrumpible y sin coste en reposo;
- reduced motion correcto.

Lo que no se nota: lo bonito o lo distintivo. Eso salió de mi criterio, y con otro agente saldría otra cosa.

Necesita acompañarse de una skill de dirección estética (tastemaker / frontend-design o similar). Funciona como capa de ingeniería *debajo* de una de gusto, no como sustituta.

Problemas de la propia skill:

- Está muy atada a Next/React/Tailwind. Varias reglas («`transition` en el atributo class», `@theme inline`) no se trasladan.
- `menus.md` no está en el vault.
- `verify.sh` falla en abierto (ver arriba).
- Los `tools/qa` exigen una build de producción por HTTP.

## Autocrítica (qué sigue pareciendo «hecho con IA»)

- **Patrón conocido:** el titular con una parte en cursiva de color, el antetítulo en mono mayúsculas con un punto de color y la paleta papel-crema + verde oscuro son ya un cliché de las «agencias serias» generadas.
- **Ritmo uniforme:** cada sección es antetítulo → h2 → bloque. Falta algún momento que rompa el patrón (una imagen real, una cifra a sangre, un cambio de escala).
- **Datos inventados:** el registro de la portada, los casos por sector y el testimonio (Lucía Ferrer) son de relleno verosímil. En una web real serían clientes reales o no estarían.
- **Pocas animaciones vistosas:** el movimiento es correcto pero discreto (reveals, parallax suave, raíl). Cumple el contrato, pero no tiene ninguna idea de movimiento propia.
