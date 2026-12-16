# Variante E: glass-ui como protagonista (estilo nocturna)

Archivo: `variantes/E.html`, un HTML sin build. Fuentes de Google (Instrument Sans, Space Grotesk, JetBrains Mono) y `@paper-design/shaders@0.0.82` desde esm.sh. Capturas en `capturas/E-*.png`, más `E-nogl.png`, `E-reduced-motion.png` y `E-reduced-transparency.png`.

**Por qué existe:** en D el cristal casi no se veía. La tabla era una superficie opaca al 86 % sin blur, y `dashboard` quitó sombras y degradados. En E manda glass-ui en superficies, fondo, sombras y degradados. De `ui-engineering` solo tomo la funcionalidad. Toda la lógica (datos, filtros en URL con `?est=`, estados, foco, `<dialog>`, validación, Deshacer) es la de D sin cambios: lo que cambia aquí es el material, no el producto.

## Estilo: nocturna

- **Bruma** es clara. Para que el texto pase AA sobre cristal claro, el cristal tiene que ser casi blanco, que es justo el fallo de D.
- **Nocturna** invierte el problema. El texto es claro sobre cristal oscuro y el fondo puede tener color saturado y brillo sin romper el contraste. El tinte oscuro *añade* contraste en vez de quitarlo.
- **Composición propia de nocturna:**
  - píldora activa con degradado dorado→ámbar y texto oscuro (navegación, «Solo míos», página actual, prioridad elegida, botón primario);
  - en móvil, cada tarjeta es una «fila de pista» con un botón circular turquesa→azul;
  - FAB con lente (`feDisplacementMap`, solo Chromium; `.has-lens` puesta por JS);
  - radios generosos (26/22/16 px) y controles en píldora.
- **Letra:** el proyecto no tiene una y, como subagente, no pude preguntar (desviación del paso 2).
  - Del catálogo de nocturna elegí Space Grotesk para titulares y cifras (tabular, peso 500).
  - El texto denso va en Instrument Sans, que lee mejor que Space Grotesk a 13 px.
  - Los IDs, en JetBrains Mono.
  - Todo vive en `--font-sans`, `--font-display`, `--font-dot` y `--font-mono`.

## Cómo se ve el cristal (y no solo se intuye)

- **Un degradado protagonista.** Un `MeshGradient` casi negro con turquesa profundo, índigo y violeta, a velocidad 0,15.
- **Orbes nítidos encima del mesh.** Son la clave. Un mesh ya es borroso, así que bajo un blur no se nota la diferencia; el cristal solo «se lee» cuando hay algo nítido detrás. Hay cuatro orbes de borde duro:
  - uno grande turquesa→índigo detrás de la tabla;
  - uno ámbar→magenta detrás de la parte baja de la tabla;
  - un aro turquesa arriba;
  - una esfera dorada **a caballo del borde superior de las cifras**: mitad nítida fuera, mitad esmerilada dentro. Es la prueba visual del material.
- **Material oscuro:** tinte `rgb(20 28 50/.50)→rgb(6 9 20/.62)`, `blur(22px) saturate(180%)`, borde de 1 px blanco al 14 %, luz interior arriba y reflejo especular diagonal (`::before`).
- **Detrás de la tabla se ven los orbes** difuminados y con su color: en `E-1440.png`, el halo azul tras las columnas Estado/SLA y el magenta tras Asunto. En `E-1440-cargando.png` se ve aún más claro, porque la bandeja es corta y los orbes salen nítidos por debajo.

## Contraste AA sin volver opaca la tabla

**Técnicas, todas de cristal:**

1. Tinte oscuro de la superficie al 50–62 %, no opaco.
2. Texto claro con peso: primario `#F4F7FB`. El secundario `#C9D3E0` sustituye al `#A3B2C6` de la referencia nocturna, que con orbes brillantes detrás no daba margen.
3. Filas pares tintadas con `rgb(2 4 10/.20)` y cabecera de tabla con `/.22`: son bandas de lectura translúcidas.
4. Una capa de lectura mínima detrás de cada glifo: `text-shadow: 0 1px 2px rgb(0 0 0/.45)` en las celdas. No la cuento para el cálculo, pero ayuda con el grano.
5. Brillo de los orbes acotado: el punto más claro es `#2FA9B8`, no `#6FF2E8`. Lo calibré con la cuenta tinte × orbe antes de medir.

**Medición contra el píxel real:** script Playwright en el scratchpad (`qa-E.cjs`, fuera del repo).

- **Método:**
  - Saca la caja de cada nodo de texto con `Range.getClientRects` y descarta lo tapado (comprobación con `elementFromPoint`).
  - Vuelve transparente todo el texto, captura la pantalla y decodifica la PNG en un canvas.
  - Calcula el contraste del color del texto contra **cada píxel** de su caja (paso 3 px) y toma el **percentil 5**, el peor 5 %, no la media.
- **Resultado** (12 escenarios: base, detalle, nuevo, vacío, error y nogl, a 1440 y 390): **0 fallos AA**.
  - Peor caso a 1440: 5,66:1 («hace 6 h» sobre el orbe azul).
  - Peor caso a 390: 5,36:1 («En objetivo»).
  - El único aviso que dio el script es el placeholder del buscador tapado por la hoja en móvil: el filtro de oclusión no se aplica a placeholders. Es un falso positivo.

## Presupuesto de cristal (≤ 4 a la vez, medido)

| Escenario | Superficies con `backdrop-filter` visibles |
|---|---|
| 1440 base, vacío, error | 3: barra lateral, **una** superficie de cifras (las 4 cifras agrupadas con divisores, no 4 tarjetas) y bandeja |
| 1440 con detalle o formulario | 2: bandeja y capa (con `body:has(dialog[open])`, la lateral y las cifras pasan a tinte sin blur; el velo las tapa) |
| 390 base | 4: cifras, bandeja, barra inferior y FAB lente |
| 390 con hoja | 3: barra, FAB y hoja (la bandeja y las cifras se apagan) |

- Para que la tabla fuera cristal real sin pasarme del presupuesto, **agrupé las cifras en una sola superficie**.
- Las tarjetas móviles, el aviso, el formulario dentro de la capa y las filas son tinte sin blur.
- Sin `backdrop-filter` anidados ni padres con `transform` u `overflow` (las animaciones de entrada van en el propio `dialog`).

## Shader y fallbacks

- **El shader SE RENDERIZA en las capturas con swiftshader.** Lo comprobé con la clase `con-gl` en los 10 escenarios con WebGL. Comparando `E-1440.png` con `E-nogl.png`, el mesh da más azul e índigo en la lateral y en la esquina superior derecha.
- **`?nogl=1`:** manchas CSS desenfocadas con deriva, más los mismos orbes nítidos. Es igual de rico, porque los orbes, que son lo que hace legible el cristal, son CSS en los dos modos. Sale con 0 fallos de contraste.
- **`prefers-reduced-transparency`** (emulado por CDP): `backdrop-filter: none` en todo, superficies opacas `#121A2B`, sin shader ni orbes, y velo del diálogo más denso. Captura `E-reduced-transparency.png`.
- **`prefers-reduced-motion`:** shader a velocidad 0, sin deriva ni flotación de orbes, sin brillo del esqueleto, y las capas entran con un fundido. Medido: 0 animaciones en marcha.
- **Consola y layout:** 0 errores y 0 avisos en consola, y 0 scroll horizontal en todos los escenarios.

## Qué se sacrificó

- **La sobriedad de `dashboard`.** Hay sombras, degradados y brillos que no codifican datos. Es una elección deliberada del encargo.
- **El presupuesto en móvil está al límite** (4). Si se añade otra pieza flotante, algo tiene que perder el blur.
- **Densidad.** Con radios y píldoras, las filas son algo más altas que en D (2 px más de relleno) y algún asunto largo pasa a 3 líneas a 1440 (columna Asunto de unos 190 px).
- **El rendimiento de un blur de 22 px sobre una tabla de 10 filas con scroll** no está medido en hardware modesto. Con 30 filas sin paginar habría que vigilarlo.
- **Sin muelles reales ni `layoutId`:** HTML sin build, así que la curva de muelle es una aproximación en `cubic-bezier`.
- **Sin pasada a 820 px ni con lector de pantalla real (no verificado).**
- **No pregunté estilo ni letra** (subagente sin `AskUserQuestion`): desviación de los pasos 1 y 2 de la skill.

## Autocrítica

- El cristal se nota sobre todo donde los orbes cruzan los bordes: la esfera dorada en las cifras y los orbes que asoman por debajo de la bandeja en estados cortos. Con la tabla llena, la zona baja se lee como «cristal oscuro con luz de color detrás», no como un esmerilado de forma reconocible. Quizá falta un segundo cruce nítido en el borde derecho de la bandeja.
- El texto secundario más claro (`#C9D3E0`) reduce la jerarquía entre primario y secundario. El peso y el tamaño la sostienen, pero menos que en D.
- Los orbes son decoración fija. Con mucho scroll, la tabla se desliza sobre ellos y el efecto mejora, pero en la primera pantalla su posición está elegida para las capturas.
