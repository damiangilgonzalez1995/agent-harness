# Estado del estudio de skills de diseño (30/11/2026)

PROTOTIPO DESECHABLE. Rama actual: `exp/editor-video` (nada commiteado de esto).

## Ronda 1 · Landings (HECHA)

Mismo brief (`brief.md`, landing de «Symplia» — nombre deducido del conector Ukoli, datos inventados)
construido 5 veces. Visor: `index.html?variant=A..E`. Capturas en `capturas/`, notas en `notas/`.

| | Método | Veredicto |
|---|---|---|
| A | Sin skill | La «web de IA» de siempre (Inter, violeta, todo centrado) |
| B | Guía Ender López (`d:\Usuario\Downloads\webs-gusto-ia.pdf`) | Impacta, pero plantilla Awwwards genérica; sin accesibilidad; logo se monta sobre «01» al hacer scroll |
| C | GetLayers `ai-design-vault` (`d:\Usuario\Downloads\getlayers-skills.md`) | Rigor sí (tokens, QA, a11y, menú), gusto no. `verify.sh` con ruta relativa da falso verde |
| D | glass-ui (Bruma) | La más distinta y de marca; sus pasos de responsive/verificación son de app, no de landing |
| E | tastemaker + inspo + qa-verify | La más «hecha por persona»; mejor pipeline |

Hallazgo: C y E convergieron sin coordinarse en crema + verde + serif Newsreader con cursiva →
el «anti-IA» de Claude ya es un cliché propio.

Repos GetLayers clonados (no confiables) en el scratchpad de la sesión 28/11 (puede haberse borrado):
`textura-agency/ai-design-vault` y `textura-agency/next16-claude-starter` (Unlicense).

## Diagnóstico del harness

- ~25 skills de interfaz; `skills/flujo-interfaz/SKILL.md` las ordena en 6 pasos pero sigue habiendo demasiadas puertas.
- Dirección visual triplicada: `ingeniero-diseno-web`, `tastemaker`, `design`.
- `flujo-interfaz` pone `tastemaker` en el paso 5 (auditoría); el estudio dice que referencias + dirección van PRIMERO.
- MCP `inspo` (webs) y `mobbin` (apps) dieron el gusto y ninguna skill los nombra.
- glass-ui es un «look» = lo que produce `design-dna`; hoy desconectados.

## Propuesta aceptada por el usuario (30/11)

4 estaciones en vez de 25 puertas:
1. **Dirección**: referencias reales (inspo webs / mobbin apps) + UNA skill de dirección → documento de dirección.
2. **Look**: si existe (glass-ui u otro), se aplica; si un diseño gana, `design-dna` lo guarda.
3. **Construir por tipo**: landing → `diseno-landing`; app/panel → `ui-engineering` + `dashboard` + framework; espectáculo → `sitios-calidad-premio`.
4. **Puerta de calidad**: `revision-interfaz` + capturas multi-ancho / contraste / reduced-motion (de `qa-verify`).
`mejor-*`, `leyes-*`, `animar`, `diseno-apple`, `vocabulario-animacion` → referencias internas, no puertas.

## Ronda 2 · App con funcionalidad (HECHA 30/11)

Panel «Tickets» de Ukoli (datos inventados). Brief `ronda2/brief.md`, visor `ronda2/index.html?variant=A..D`,
9 capturas por variante (`ronda2/capturar.cjs`), notas en `ronda2/notas/`, scripts de calidad en `notas/C-qa` y `notas/D-qa`.

| | Método | Veredicto |
|---|---|---|
| A | Sin skill | Funciona entero pero «panel Tailwind gris-añil»; foco no vuelve al cerrar, gráfico sin eje |
| B | flujo-interfaz actual al pie de la letra | Look más distinto (suizo negro/rojo). 14 skills, ~2.900 líneas. Contradicciones entre skills sin árbitro |
| C | 4 estaciones (sin look) | El más pulido (chips con icono+texto, SLA legible, móvil en tarjetas, 0 fallos AA). Visualmente cerca de A |
| D | 4 estaciones + glass-ui formal | Atmósfera bonita, pero el cristal solo sobrevive casi desapareciendo (tabla 86 % opaca) |

Hallazgos:
- En apps las 4 convergen en la misma estructura (lateral + cifras + tabla): es convención y está bien.
  Las skills aportan sobre todo CORRECCIÓN (estados, URL, foco, contraste), menos gusto que en landings.
- `ui-engineering` fue la skill más rentable en B, C y D → debe ser estación principal para apps.
- `tastemaker` sobra casi entero en apps (pensado para landings). La «receta» de `ingeniero-diseno-web` dio el look más propio.
- **Mobbin no funciona: pide plan de pago.** Inspo apenas tiene pantallas de producto → la estación de Dirección para apps no tiene fuente de referencias.
- Falta una guía de patrones de app (cajón con trampa y devolución de foco, tabla→tarjetas, atajos): el único fallo ALTO de C salió ahí.
- Falta un script de puerta de calidad reutilizable: C y D lo escribieron desde cero (contraste, 44 px, reduced-motion, teclado).
- glass-ui choca con `dashboard` (sin sombras/degradados) y con AA; solo vale su estilo `formal` para herramientas densas.
- **Variante E (glass-ui protagonista, nocturna)**, hecha tras la queja del usuario de que en D no se notaba el cristal:
  cristal claramente visible y 0 fallos AA medidos contra píxeles reales. Claves: modo oscuro (el tinte suma contraste),
  formas nítidas detrás (orbes) para que el blur se perciba, filas tintadas y sombra fina tras el texto.
  Regla para las 4 estaciones: **si hay look, el look manda en lo estético sobre la skill de construcción** (en D `dashboard` se lo comió).
- Error del brief (mío): `?estado=` choca con el filtro de estado.

## Siguiente paso

1. (hecho: ronda 2)
2. Ahora `grill-with-docs` (qué skill de dirección se queda, qué pasa a referencia, qué se borra) → `to-spec` → `to-tickets` → reescribir `flujo-interfaz`.
