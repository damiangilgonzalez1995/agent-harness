# Diseño: `shortform-editing`, una sola skill que edita reels y guía todo el proceso

Rama: `exp/editor-video`. Sustituye a la `shortform-editing` actual del catálogo. Parte del experimento
`experimentos/editor-video/` (spec `2026-11-19-editor-video-design.md`) y del spike de prototipos A/B/C.

## Intención

Damián quiere que un creador que habla a cámara (primer caso: Carmen Arenas, psicóloga, @tuamigalapsicologa)
pueda decir «edita este vídeo» y obtener un reel al nivel de las versiones **B y C** del spike, sin saber de
vídeo y sin gastar tokens repitiendo lo que ya se resolvió. Una sola skill que:

1. se instala sola cuando, en `init`, el proyecto es de **contenido**;
2. **guía paso a paso**: prepara las herramientas, pregunta la marca (colores, fuentes, logo, tono, reels de
   referencia), edita, enseña una hoja de revisión, monta y corrige;
3. arranca sin repetir trabajo cuando el proyecto trae un **paquete de traspaso** (lo ya aprendido para Carmen).

## Objetivos
- Un reel 1080×1920 con cortes, subtítulos de marca, zooms, recursos animados y efectos con seguimiento facial,
  hecho en local.
- Estilo por defecto = la mezcla que gustó: **recursos visuales de C** (miniaturas de reels, `noise`,
  `phone-fan`, muro de reels, contador de vistas, campana, personas, móvil que se apaga) **con el tono de B**;
  más visual que texto; como mucho dos frases grandes por reel.
- La skill conduce la conversación: en cada paso dice dónde estamos, qué falta y termina en una pregunta.
- Lo de un creador concreto vive en su proyecto (`docs/`), nunca dentro de la skill.

## No objetivos
- Publicar en redes, programar publicaciones o escribir el guion (eso es `social-publisher` / `video-shorts`).
- Descargar reels ajenos con la sesión del navegador.
- Editar con una interfaz gráfica.

## Anti-objetivos (aunque funcione, sería un fracaso)
- **Subtítulos altos.** Van en el tercio inferior, no bajo la barbilla. Error repetido en el spike; Damián lo
  ha corregido varias veces.
- Tapar la cara con cualquier recurso o efecto.
- Subir algo a internet, usar cookies del navegador, o meter fotos o caras de terceros (las miniaturas de
  ejemplo son inventadas; las reales solo si las aporta la persona).
- Una entrevista de marca que se repite cuando ya hay un paquete de traspaso.
- Ridiculizar diagnósticos u otros contenidos sensibles en los recursos de humor.

## Enfoques considerados
1. **Una sola skill con todo dentro** — elegido por Damián («solamente quiero una skill, y que me vaya
   guiando»). Una instalación, un punto de entrada; pesa más (modelos de efectos ~450 KB, fuentes OFL,
   plantillas y recursos JS).
2. Tres skills (`shortform-editing` + `video-effects` + entrevista en `brand-identity`): más modulares, pero la
   regla de «contenido» debería instalar las tres y si falta una la edición queda coja. Descartado.
3. Skill ligera + herramientas en un repo aparte: depende de una descarga externa, choca con «todo local».
   Descartado.

## Lo decidido

### Sustituir la `shortform-editing` actual
- Se borra su cuerpo (guía en texto sin herramientas) y la nueva ocupa su **mismo id**. Así siguen válidas las
  referencias en `shortform-packaging`, `shortform-strategy`, `tiktok-api`, `viral-score`,
  `scripts/lib/domains.js`, `manifest.json` y `docs/catalogo.md`; en cada una se ajusta la descripción de lo que
  hace. `evals/cases.yaml` se reescribe para la skill nueva.

### Instalación automática en proyectos de contenido
- `scripts/lib/onboarding.js`: cuando `projectKind === 'content'`, el plan añade `shortform-editing` (como skill
  seleccionada con motivo «proyecto de contenido»), sin cambiar el perfil del resto. Test en la suite de
  onboarding: contenido → la incluye; software → no.

### El recorrido guiado (cuerpo de SKILL.md)
La skill empieza siempre leyendo el estado y retoma donde se quedó:

| Paso | Detecta | Hace |
|---|---|---|
| 0. Estado | ¿herramientas instaladas? ¿`docs/wiki/reels/marca.md`? ¿vídeos en `brutos/`? | Dice qué paso toca |
| 1. Preparar | No hay herramientas | Explica qué se instala y cuánto ocupa (~3 GB), **pide permiso**, instala Whisper, ffmpeg y HyperFrames en una carpeta propia del usuario |
| 2. Marca | No hay `marca.md` | Entrevista corta: colores, fuentes, logo, tono, 3-5 reels de referencia; analiza las referencias y escribe `marca.md` + `receta.md` |
| 3. Editar | Hay un bruto nuevo | Quita silencios, transcribe, escribe el plan, enseña la **hoja de contacto**, espera el sí |
| 4. Montar | Plan aprobado | Render 1080×1920, revisión fotograma a fotograma con la lista de comprobación, entrega `_vN` |
| 5. Corregir | «corrige: …» | Nueva versión sin pisar la anterior |

### Comprobar lo que ya existe y apuntarlo en `CLAUDE.md`
Petición de Damián: «esta skill tiene que comprobar si ya tenemos las plantillas creadas, todo creado o no; eso
tendrá que añadirse en el CLAUDE.md».
- El paso 0 hace un **inventario** antes de proponer nada: herramientas instaladas (y su ruta), `marca.md`,
  `receta.md`, referencias analizadas, plantillas y recursos ya adaptados a la marca (subtítulos, cierre,
  miniaturas, recursos propios), vídeos pendientes en `brutos/` y versiones en `exportados/`.
- Lo que existe **no se rehace**: se reutiliza y se dice en una línea («ya tienes marca y plantillas; vamos
  directos a editar»). Solo se crea lo que falta.
- El estado queda escrito en una sección **`## Reels`** del `CLAUDE.md` del proyecto (se crea si no existe; nunca
  se borra contenido ajeno): ruta de las herramientas, dónde están marca, receta y plantillas, qué está hecho y
  qué falta. Así cualquier sesión nueva sabe por dónde va sin volver a mirar todo.
- La sección se actualiza al terminar cada paso. Test: el inventario detecta «marca hecha / plantillas
  hechas / herramientas instaladas» en una carpeta de prueba y escribe la sección sin tocar el resto del fichero.

### Contenido de la skill
- `SKILL.md`: el recorrido y las reglas duras (subtítulos bajos, cara libre, nada a internet).
- `references/`: entrevista de marca, cómo analizar referencias, receta por defecto B + C, catálogo de recursos
  (con opts), catálogo de los 51 efectos, subtítulos y zonas seguras, lista de revisión de la hoja.
- `scripts/`: preparación (PowerShell y sh), corte y transcripción, motor de composición (`componer.py`),
  `subs.js`, `recursos/*.js`, generador de miniaturas inventadas, `fx.py` + modelos (con `LICENSE` MIT y
  `NOTICE` de Vibha Ramprakash), fuentes OFL por defecto (Outfit, Source Serif 4, Caveat).
- Sale de `experimentos/editor-video/` (skills + `prototipos/`), unificado.

### Subtítulos
- Posición por defecto: **tercio inferior**, línea base hacia el 75-80 % de la altura, siempre por encima del
  13 % inferior reservado por Instagram. Ya no se colocan relativos a la barbilla.
- Cuando un recurso ocupa abajo, los subtítulos se apartan, pero nunca suben a la cara.
- Test que falla si la caja de subtítulos por defecto queda por encima del 70 % de la altura.

### Paquete de traspaso (el conocimiento de este repo, para el proyecto nuevo)
Una carpeta que Damián copia en su proyecto nuevo; la skill la reconoce en el paso 0 y se salta la entrevista:
- `docs/wiki/reels/marca.md` — paleta, fuentes, logos (abrazo), ética (no ridiculizar diagnósticos), sin emojis.
- `docs/wiki/reels/receta.md` — la mezcla B + C, qué gustó y qué no, defectos conocidos.
- `docs/wiki/reels/referencias.md` — el análisis de los 3 reels (sin los vídeos).
- `docs/raw/reels/ejemplo-plan-C.json` — el plan C como ejemplo de plan.
- `docs/raw/reels/marca/` — logos y fuentes de la marca.
- Lecciones: subtítulos abajo; la cara se mueve (cara fija media = provisional); fuente 576×1024 queda blanda
  con zoom (pedir el vídeo en mejor calidad).

## Decisiones tomadas tras la revisión externa (mías, revisables)
- **Skill genérica.** Los recursos (muro de reels, vistas, campana, personas, móvil, miniaturas inventadas) son
  genéricos y toman colores y fuentes de `marca.md`. La receta por defecto es la estructura B + C sin nada de
  Carmen; lo suyo solo va en el paquete de traspaso.
- **El paquete de traspaso no entra en git** (el repo es público y son datos de un tercero). Un script
  `exportar-traspaso` lo arma desde el spike en una carpeta local fuera del repo
  (`D:\Usuario\Documents\Editor IA\traspaso\`), lista para copiar al proyecto nuevo.
- **Solo `projectKind === 'content'`** instala la skill; `mixed` no.
- **Binarios:** fuentes OFL y modelos de efectos (~450 KB medidos) dentro de la skill; GSAP y HyperFrames se
  instalan en el paso 1, junto a Whisper y ffmpeg, en `~/.editor-video`.
- **Tests en Node** (lo que corre en CI): inventario + sección de `CLAUDE.md`, posición de subtítulos leyendo
  la configuración de `subs.js`, onboarding. Los pytest del experimento que sigan sirviendo se migran como
  comprobación local del motor.
- **Revisión del render:** un script saca los stills y la hoja; el modelo los revisa con la lista. Control duro
  solo para la posición de subtítulos.
- La sección `## Reels` va entre marcadores de inicio y fin para reemplazarla sin tocar el resto.
- Del spike se portan los subtítulos de B y los recursos de C; el estilo A no.

## Lo que queda al constructor
- Cómo se reparte el código de los prototipos en `scripts/` y qué se descarta.
- Idioma: frontmatter y descripción en inglés como el resto del catálogo; la skill habla con la persona en su
  idioma. *(Decisión mía, revisable.)*
- Qué pasa con `experimentos/editor-video/` tras la fusión (propuesta: se borra cuando la skill nueva pase sus
  pruebas). *(Decisión mía.)*
- Seguimiento de la cara por tiempo: deseable, no bloquea esta entrega.

## Cómo se comprueba
- Tests del repo: onboarding (contenido → skill), posición de subtítulos, `npm run validate`, `manifest:check`,
  `drift:check`, `originality:check`, suite completa en verde.
- Prueba real (Damián): proyecto nuevo + paquete de traspaso + el mismo vídeo en mejor calidad → reel al nivel
  de B/C, subtítulos abajo, sin repetir la entrevista.
