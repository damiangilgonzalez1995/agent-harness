# Variante E: combinado (tastemaker + inspo + animar + QA de qa-verify)

Hipótesis: el gusto sale de referencias reales junto con una skill de dirección estética, y la calidad sale de un bucle de QA.

## Qué aportó cada pieza

**tastemaker (dirección).**
- Obligó a decidir antes de escribir: arco narrativo, macroestructura con nombre (*narrative-workflow*) y arquetipos por sección.
- La regla «enseña, no cuentes» es lo que más pesó. Por eso el hero es un proceso real (factura → agente → n8n → panel) y no una ilustración.
- Por la misma regla, cada servicio lleva su propio artefacto: una conversación, una cadena de nodos o un mini panel. Así se evitan las tres tarjetas iguales con icono.
- `check_contrast.py --matrix` validó la paleta, que hice a mano, y dejó escrita la lista de pares legales. La usé al elegir cada combinación.
- Los escáneres encontraron cosas reales: 4 enlaces `href="#"`, un exceso de etiquetas tipo *eyebrow* y dos `scale(0)`. Los arreglé todos. Quedan dos avisos MEDIOS de duración (0,6 s y 1,2 s) que mantengo porque es marketing y solo se ven una vez.
- Lo que no usé de la skill: GSAP por defecto, el reparto de fotos con las API de imágenes y el `style-lock` completo. Me pareció demasiado ceremonial para un HTML desechable, así que solo dejé `log.json` y una entrada `pending-review`.

**inspo (referencias).** 1 recommend, 1 search_screens y 3 get_screen. La recomendación devolvió la tendencia del sector: el 88 % usa grotesca. Me posicioné en contra con una serif, para no parecer otra agencia de IA.
- `duckdb-org`: tomo el diagrama técnico como protagonista del hero, aquí convertido en una lista de pasos con marcas de tiempo.
- `alma-food--about`: tomo el papel crema y la serif display con un texto cálido, sin pasteles ni ilustraciones.
- `deepagency-com`: tomo una sola anotación manuscrita con flecha (en Caveat) como guiño humano junto al visual.
- `detroit-paris` (solo visto en recommend): tomo el salto de escala tipográfica para las cifras, que van en serif de 132 px.

**animar (movimiento).** No hizo falta abrir la skill, porque la puerta de movimiento de tastemaker ya pregunta lo mismo: cuántas veces se verá, para qué sirve y si cabe en el presupuesto. Hay tres cosas, todas con un propósito:
1. Los pasos del hero se encienden en orden una sola vez, para contar la automatización.
2. La regla temporal del proceso se dibuja con `clip-path` al entrar en pantalla.
3. Las secciones aparecen con un fundido de 16 px.

No hay parallax, contadores ni librería.

**QA (capa 2 de qa-verify), en bucle con Playwright:**
- Semántica: un solo h1 y orden h1 → h2 → h3 sin saltos. Hay landmarks (header/nav con etiqueta, main, section con `aria-labelledby`), enlace para saltar al contenido, FAQ con `details`/`summary` nativos y un panel con `role="img"` y descripción.
- Contraste AA: todos los pares de texto son legales según la matriz. El más bajo es paper/muted, con 6,3:1.
- Desbordamiento a 320, 360, 390 y 430 px: `scrollWidth` igual al ancho del viewport y ningún elemento fuera.
- Objetivos táctiles: el bucle encontró el logo a 22 px de alto. Lo subí a 44 px y quedó sin fallos.
- Reduced-motion: con la emulación activada, 0 elementos ocultos y los 4 pasos del hero encendidos desde el principio.
- También corregí un `<span>` metido dentro de un `<ol>`, que era HTML inválido.
- Mirando la captura de 390, cambié el punto de corte de la fila del flujo del hero de 420 a 370 px, porque la hora se partía en una tercera línea.
- Lo que no apliqué: fidelidad al diseño (no hay Figma), tokens de tres niveles y la arquitectura de componentes. Son puntos de la capa 2 pensados para un repo con sistema de diseño.

## Qué hice por mi cuenta
- Todo el texto.
- La paleta: verde botella sobre papel crema, el amarillo marcador solo en un subrayado y en el CTA final sobre noche, y el cierre oscuro.
- Que los servicios sean un índice numerado en vez de tarjetas.
- La regla «semana 0 → después» del proceso.

## Tiempo
Unos 35 minutos de agente.

## Problemas de las propias skills
- tastemaker es larguísima y presupone React, GSAP y descarga de assets. En un HTML único hay que saltarse la mitad a conciencia.
- Su escáner trata un `scale(0)` para dibujar una línea igual que si hiciera aparecer un elemento de golpe. El cambio a `clip-path` es equivalente, pero me lo impuso la herramienta, no la calidad.
- `qa-verify` está escrita para un proyecto concreto (bindings, primitivas Inview y SpringTrigger, Figma). Solo los bloques *Semantics & a11y* y *Responsive* sirven tal cual.

## Autocrítica: qué sigue pareciendo «hecho con IA»
- La combinación serif con cursiva de color en el titular es ya un recurso muy repetido en las landings «con gusto» de 2025 y 2026.
- La etiqueta en mono mayúsculas sobre el titular y las píldoras de etiquetas también tienen aire de plantilla.
- Los artefactos de servicio son verosímiles pero inventados (pedido 4471, 42.300 €). Una agencia real pondría capturas suyas.
- Sin fotos ni marca real, la página depende por completo de la tipografía.
- En móvil no hay menú: solo el CTA. Es una decisión consciente para una página única, pero discutible.
- Hay un hueco vertical generoso entre secciones que en la captura de scroll se lee como vacío.
