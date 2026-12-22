# El tema de un deck a partir de un DESIGN.md

Dónde sale el tema cuando hay una marca detrás, qué calcula `crear-deck.mjs --design-md` y qué no se hace nunca. El resumen está en el Paso 1 del `SKILL.md`.

## De dónde sale el fichero

1. **El del proyecto**: `DESIGN.md` en la raíz, o la identidad escrita en `docs/wiki/brand/`. Es la fuente de verdad: no se pregunta por `noche` o `dia`, se usa. `crear-deck.mjs deck-x --design-md DESIGN.md`.
2. **Uno de la colección** de la skill `design` (marcas reales, un hash por fichero), cuando no hay ninguno y quieren algo "como" una marca. Siempre en este orden y desde la carpeta del proyecto:

```bash
npx @damiangilgonzalez/agent-harness design-md list --filtro <palabra>   # nunca sin filtro: imprime cien líneas
npx @damiangilgonzalez/agent-harness design-md get <slug>                # deja .agent-harness/design-md/<slug>.md
npx @damiangilgonzalez/agent-harness design-md check <slug>              # ok | falla | ilegible
node <skill>/scripts/crear-deck.mjs deck-x --design-md <slug>      # solo si el check salió ok
```

`falla` (algún par por debajo de 4.5:1 o 3:1) e `ilegible` (no se pudo medir) se descartan: no se proponen con un aviso. Sin red, `get` sale con código 3; se dice en una línea y se sigue con otra fuente.

**No se ofrecen `claude` ni `anthropic`**, ni ninguna entrada que `list` oculte, salvo que la persona las pida con palabras: son el crema con verde, terracota o serif que esta skill evita. Nada lo deduce.

## Qué se toma y qué no

Se toma el **lenguaje visual**: proporciones, escala de tipo, radios, ritmo, el tipo de acento. **Nunca** el nombre, el logo, los textos ni las ilustraciones de la marca de origen. El script no los copia: el tema solo lleva valores (colores, radios, nombres de fuente de Google), y ni el `name:` del fichero ni el slug llegan al deck. Una marca registrada tampoco se calca con su firma de color exacta si la persona no es esa marca: si pasa, se dice.

## Qué calcula `--design-md`

- **Colores**: del bloque `colors:` salen el fondo (`canvas`, `background`…), la tinta del texto (`ink`; una `ink-mute` no se usa como tinta) y el acento (`primary`). El esquema (claro u oscuro) se decide por la luminosidad del fondo. Con dos lienzos (de día y de noche) se mide la tinta sobre el que mejor la sostiene.
- **Derivados**: `fg-muted` y `fg-faint` se acercan al fondo solo hasta que aún dan 4.5:1; superficies, líneas, brillo y sombra salen del acento y del fondo. Todas las variables que usa el motor quedan definidas, con el mismo formato que `noche` y `dia`.
- **Contraste medido**: 4.5:1 el cuerpo y 3:1 el acento, sobre el fondo **y** sobre el peor instante del fondo animado (el mismo `FONDO_ALFA_MAX` que mide `capturas.mjs`).
- **Radios**: de `rounded:`.
- **Fuentes**: de `typography:` (titular, cuerpo, mono). El `@import` va en la línea 1 de `base.css`.

## Errores que paran antes de clonar

El script resuelve el tema **antes** de crear la carpeta o clonar nada. Si falla, sale con código 1, la carpeta no existe y el mensaje dice qué falta. Nunca queda un tema a medias.

- El fichero no tiene bloque `colors:` (en la colección, diez no lo tienen).
- Falta un rol (fondo, tinta o acento) o un valor no es `#rrggbb`.
- Un contraste no llega: el mensaje dice cuál y con qué cifra. Se le explica a la persona y se ofrece `noche` o `dia`; no se rebaja el mínimo.
- El slug no está bajado: el mensaje trae el `design-md get <slug>` exacto.
- `--design-md` junto a `--tema`, `--oscuro` o `--claro`: el tema sale de uno o del otro.

## Fuentes de pago

Una cara propia o de pago (`Airbnb Cereal`, `Linear Display`) no se aproxima para que "parezca la misma". El script usa la tabla de sustitutas de [design-md-collection.md](../../design/references/design-md-collection.md) (§4) cuando la cara está en ella; si es una de Google, la usa tal cual; si es una pila del sistema, no importa nada; si no la conoce, cae en una neutra (`Inter Tight`, `Inter`, `JetBrains Mono`) y **lo avisa por pantalla** con `AVISO:`. En el resumen de entrega se dice qué fuente se puso y por qué, y se ofrece otra de Google con métricas parecidas si no encaja.
