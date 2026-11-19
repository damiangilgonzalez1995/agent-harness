---
name: efectos
description: 51 efectos de vídeo para un reel de alguien hablando a cámara (zoom en una palabra, foco, palabra gigante detrás de la cabeza, widgets de cristal, checklist, sello, notificaciones de iMessage, gradación de color…). Siguen la cara y pueden ir detrás de la cabeza. Úsala cuando la persona pida un efecto, un zoom, un color, un rótulo con efecto o "qué efectos hay", o al elegir el campo efecto del plan de editar-clip.
---

# Efectos: 51 efectos de inicio (por @vibha.in.progress, MIT)

Copia de `claude-video-effects` (commit `60840ac`, licencia MIT en `LICENSE`; modelos en `models/NOTICE.md`),
traducida y adaptada a Windows. Los nombres `fx` se quedan en inglés, tal cual.

`PY` es el `python` de `%USERPROFILE%\.editor-video\rutas.json` (ya trae mediapipe, opencv, pillow y numpy).
El script es `.claude/skills/efectos/scripts/fx.py`.

## Dentro de un reel (lo normal)
No hace falta llamarlo a mano: en `editar-clip`, cada tramo del plan puede llevar
`"efecto": {"fx": "<nombre>", "opts": {...}}` y `montar.py` lo aplica con los tiempos ya ajustados a los cortes.

- Ventanas cortas: 1,5-4 s por efecto.
- Pocos y con intención: uno cada 5-10 s como mucho.
- Si dice «cuando digo X», busca la palabra en `trabajo/<clip>/cortado.palabras.json`.

## Revisar antes de renderizar (rápido)
Con un plan de efectos `{"effects": [{"fx": "orbit", "start": 3.2, "end": 6.0}, …]}`:
```
"PY" .claude/skills/efectos/scripts/fx.py --plan efectos.json VIDEO trabajo/check.png --still 4.5,15.2
```
Usa el centro de cada efecto y mira los PNG (pequeños). Si tapa la cara, se corta por el borde o no se lee,
cambia texto, tiempos u opciones. Ojo: `--still` no guarda PNG en rutas con tildes; usa `trabajo/`.

Un efecto suelto: `"PY" .claude/skills/efectos/scripts/fx.py orbit ENTRADA SALIDA --start 3 --end 6 --text "..." --opt clave=valor`.
Sale a 1080 de ancho por defecto (`--width 2160` para 4K, más lento) y conserva el audio.

## Los 51 efectos
| # | `fx` | Qué hace | Opciones (todas opcionales) |
|---|---|---|---|
| 1 | `noise` | Reels que se apilan detrás de tu cabeza, uno cada cuarto de segundo | `images` (carpeta de capturas o clips), `size` |
| 2 | `lineup` | Fichas numeradas que se abren en abanico sobre tu cabeza | `text` (nombres separados por `\|`) |
| 3 | `locked-on` | Corchetes que se clavan en tu cara; la cámara te sigue | `zoom` (1,35), `text` (etiqueta) |
| 4 | `orbit` | Tus reels giran alrededor de tu cabeza: delante abajo, detrás arriba | `images`, `count`, `speed`, `size` |
| 5 | `lean-in` | Zoom rápido en una palabra | `zoom` (1,45, máx. 2), `speed` |
| 6 | `backdrop-word` | Una palabra gigante cae detrás de ti | `text`, `color` (hex), `font` (`bold` o `serif`) |
| 7 | `spotlight` | Se apagan las luces y solo quedas tú iluminado | `text` (palabra brillante detrás), `color`, `push` |
| 8 | `the-bill` | Tus instrucciones salen impresas como un tique en la pared | `text` (líneas con `\|`) |
| 9 | `moody` | Gradación de color con ambiente | `grade` (`moody`, `bw`, `warm`, `cool`, `pop`) |
| 10 | `swipe` | Un deslizador de antes y después te cruza | `grade` (el aspecto del «después») |
| 11 | `todo` | Una tarjeta de checklist junto a tu cabeza se va marcando | `text` (puntos con `\|`), `ticks` (segundos con `\|`), `title` |
| 12 | `comment-box` | Una barra de comentario de Instagram escribe una palabra y la publica | `text` (EFFECTS) |
| 13 | `tap` | Aparece un botón Seguir y cambia a Siguiendo | `at` (segundo del cambio), `x`, `y` (0 a 1), `color` |
| 14 | `pause-point` | Congela la imagen y te señala con una flecha dibujada | `text` (etiqueta), `color`, `label_x` |
| 15 | `uninstall` | Una barra de desinstalar con fallos rompe la imagen | `text` |
| 16 | `reel-frame` | Tu vídeo se encoge en una tarjeta de reel de Instagram | `text` (usuario) |
| 17 | `shortcut-rain` | Teclas que llueven detrás de ti | `text` (teclas con `\|`), `count` |
| 18 | `reject-stamp` | Un gran sello rojo golpea la pantalla | `text`, `color`, `angle`, `y` |
| 19 | `countdown-flip` | Reloj de cuenta atrás 3, 2, 1 sobre tu cabeza | `from` |
| 20 | `rabbit-hole` | La imagen se mete en sí misma girando | `ratio`, `speed`, `spin` |
| 21 | `cover-star` | Te conviertes en portada de revista, con el título detrás de tu cabeza | `text` (título), `lines` (con `\|`), `issue`, `color` |
| 22 | `scribble` | Garabatos de rotulador se dibujan a tu alrededor | `text` (etiqueta), `color` |
| 23 | `glass-widgets` | Widgets de cristal esmerilado flotan alrededor de tu cabeza | `text` (número grande), `name`, `handle`, `look` (`simple`) |
| 24 | `red-collage` | Tú en blanco y negro, una palabra roja gigante detrás y tres líneas que entran de golpe | `text` (palabra roja), `lines` (con `\|`), `tag` |
| 25 | `split-headline` | Un titular baja y te empuja a la mitad de abajo | `text` (líneas con `\|`), `hl` (palabra resaltada), `pill` |
| 26 | `pastel-word` | Sala lavanda, palabra gigante detrás y una ficha de perfil que recibe un seguir | `text`, `name`, `handle` |
| 27 | `check-pills` | Sala de papel cuadriculado, tableros de reels y un cursor que pulsa pastillas azules | `text` (pastillas con `\|`), `images` |
| 28 | `timeline` | Película roja oscura con una línea de tiempo de edición, REC y cabezal brillante | `text` (título), `sub`, `tc` |
| 29 | `headline-box` | Zoom con un titular de dos líneas; la segunda en caja blanca | `text` (líneas con `\|`), `zoom` |
| 30 | `profile-wall` | Tu cuadrícula de reels llena la pared mientras sube un contador | `images`, `count`, `label` |
| 31 | `tier-list` | Cae una tier list y Claude vuela al nivel S | `title`, `item`, `others` |
| 32 | `broll-split` | Recurso arriba con etiqueta de precio y tú abajo | `images`, `text` (etiqueta) |
| 33 | `phone-fan` | Tus reels se abren como un abanico de móviles bajo un titular | `images`, `text` (líneas con `\|`) |
| 34 | `dot-reveal` | Tu plano se forma con puntos brillantes y luego salta a la imagen | `color`, `cell` |
| 35 | `headline-wall` | Tus titulares se apilan detrás de tu cabeza y salta un total delante | `text` (`titular::dato\|...`), `total`, `label` |
| 36 | `checklist` | Lista de tareas de Claude bajo tu barbilla: cada paso gira y se marca en verde | `text` (`paso::dato\|...`), `title` |
| 37 | `liquid-glass-graph` | Tarjeta de cristal líquido con una gráfica verde que sube y un número que cuenta | `text` (etiqueta), `from`, `to` (p. ej. `197K`, `59%`), `color` |
| 38 | `carousel-spin` | Tus reels giran a tu alrededor en un carrusel 3D y se paran | `images`, `count`, `size`, `turns` |
| 39 | `match-cut` | Páginas de noticias cortan sobre una palabra, fija en una caja roja detrás de tu cabeza | `text` (la palabra, Claude), `color` |
| 40 | `apple-toggles` | Una tarjeta de ajustes de iPhone activa sus interruptores línea a línea | `text` (filas con `\|`), `ticks` (segundos con `\|`), `color` |
| 41 | `led-sign` | Bajan las luces y un cartel LED se escribe detrás de ti | `text` (líneas con `\|`), `color`, `push` |
| 42 | `slow-push` | Acercamiento lento y cinematográfico mientras el fondo se desenfoca | `zoom` (1,6), `blur` |
| 43 | `over-the-shoulder-zoom` | La cámara entra en una esquina y aparece una gráfica de cristal junto a tu cabeza; luego la otra esquina con otra gráfica | `text` (dos etiquetas con `\|`), `to` (dos números con `\|`), `zoom` (2,0) |
| 44 | `messages` | Notificaciones de iMessage que aparecen y se apilan | `text` (mensajes con `\|`), `title` (Messages), `y` |
| 45 | `place-in-grid` | Te encoges en la casilla central de tu cuadrícula 3×3 y aparecen 8 reels alrededor | `images`, `views` (9 cifras con `\|`; la 9.ª es la tuya) |
| 46 | `tape-label` | Una tira de cinta amarilla con tu frase cae en tu pecho, lejos de la cara | `text` |
| 47 | `select-resize` | Una caja de selección azul agarra tu número sobre tu cabeza y un cursor la agranda | `text` (2X) |
| 48 | `wave-trim` | Un panel oscuro sobre tu cabeza muestra tu voz y los silencios rojos de los extremos se recogen | ninguna |
| 49 | `huge-strike` | Una palabra enorme con serifa entra detrás de tu cabeza y una línea roja la tacha | `text`, `at` (segundos hasta el tachón, 0,6) |
| 50 | `crayon-write` | Una cera roja escribe tu palabra detrás de tu cabeza, la subraya y se va | `text` |
| 51 | `fan-build` | Las portadas de tus reels se reparten en abanico detrás de tu cabeza | `images` (carpeta de portadas), `count` (13) |

**Aspectos con nombre** (mismo efecto, más vistoso; no cuentan en los 51):
- `glitter-spotlight` = `spotlight` con `look=sparkle`: rayos dorados detrás de tu cabeza, palabra dorada con brillo y destellos. `text`, `color`, `push`.
- `cover-star` con `look=editorial`: película cálida, cabecera con serifa clásica detrás de tu cabeza. `text`, `issue`, `lines` (3 con `\|`), `right`, `color`, `accent`, `lines_y`, `right_y`.
- `liquid-glass-graph` con `look=bento`: la gráfica en una pantalla de cristal ahumado detrás y fichas bento delante. `text`, `from`, `to`, `donut` (`29%::etiqueta`), `kpi` (`672K::etiqueta`), `bars` (`197\|140\|124::etiqueta`).
- `apple-toggles` va encima de ti, metida detrás de tu cabeza (`pos=below` para la tarjeta bajo la barbilla; `overlap`, `zoom`).

Alias que también valen: `bill`, `to-do`, `follow`, `stamp`, `countdown`, `cover`, `rain`, `pause`.

## Reglas
- Nunca tapar la cara. Todo va detrás de la persona o la esquiva solo; si un PNG de revisión muestra texto
  sobre la cara, muévelo (`x`, `y`) o acorta el texto.
- Los efectos se aplican en el orden del plan. Los de cámara (`locked-on`, `lean-in`, `spotlight`) van primero
  cuando se solapan con otros.
- El zoom nunca pasa de 2×, para que el vídeo siga nítido.
- Solo añade imagen: ni sonido ni subtítulos (eso lo hace el montaje).
- Son versiones de inicio: dilo con honestidad si la persona los compara con un reel que ha visto.
- `images` y las fotos de otros: solo las que aporte la persona.
