# shortform-editing (skill única de reels) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sustituir la `shortform-editing` del catálogo por una skill única que prepara herramientas, entrevista la marca, edita reels al nivel B + C del spike y guía paso a paso, instalada sola en proyectos de contenido.

**Architecture:** Todo vive en `skills/shortform-editing/`. Lo que corre en CI (inventario del proyecto, sección `## Reels` de `CLAUDE.md`, posición de subtítulos, onboarding) es Node; el motor de vídeo (cortes, Whisper, composición HyperFrames, efectos) es Python + HTML/GSAP portado de `experimentos/editor-video/`. Los colores y fuentes salen de `reels/marca/estilo.json` del proyecto, nunca del código.

**Tech Stack:** Node ≥18 (`node --test`), Python 3 (venv en `~/.editor-video`), ffmpeg, faster-whisper, HyperFrames + GSAP, mediapipe/opencv (efectos).

**Spec:** `docs/superpowers/specs/2026-11-19-shortform-editing-design.md`

## Global Constraints
- Id de la skill: `shortform-editing` (se conserva). Frontmatter y `description` en inglés con el formato del catálogo (`Use when … NOT …`); la skill habla con la persona en su idioma.
- Solo `projectKind === 'content'` añade la skill; `mixed`, `software`, `research`, `operations` no.
- Subtítulos por defecto en el tercio inferior: borde superior de la caja ≥ 0,70·H y borde inferior ≤ 0,87·H (13 % inferior reservado). Con un recurso en zona «abajo», los subtítulos suben pero su borde superior nunca queda por encima de 0,60·H; con zona «pantalla» se ocultan; con «esquina» no se mueven.
- Nada sale a internet salvo la instalación del paso 1, con permiso explícito. Sin cookies del navegador. Sin fotos/caras de terceros: las miniaturas de ejemplo son inventadas.
- Herramientas en `~/.editor-video` (`rutas.json` con `python`, `node`, `ffmpeg`, `hyperframes`).
- Distribución del proyecto del usuario: `reels/brutos/`, `reels/trabajo/`, `reels/exportados/` (versiones `_vN`, nunca se pisan), `reels/marca/estilo.json`, `reels/marca/` (logos, fuentes), `reels/marca/miniaturas/`, conocimiento en `docs/wiki/reels/{marca,receta,referencias}.md`. `reels/brutos/` nunca se modifica.
- Sección de estado en `CLAUDE.md` entre `<!-- reels:inicio -->` y `<!-- reels:fin -->`; nunca se toca nada fuera de los marcadores.
- Licencias: efectos MIT con `LICENSE` y `models/NOTICE.md` (Vibha Ramprakash); fuentes OFL con su `OFL.txt`.
- Nada de Carmen (paleta, logos, textos) dentro de `skills/`. El paquete de traspaso se genera fuera del repo y no se commitea.
- Se portan subtítulos estilo B y recursos de C (más los del spike que sirvan a B); el estilo A no.

## Review Focus
1. Proyecto sin herramientas instaladas → el inventario lo dice y la skill propone el paso 1; ningún script revienta con traza. (Test en Task 2.)
2. `CLAUDE.md` inexistente, con contenido del usuario, o con la sección ya escrita → se crea / se añade al final / se reemplaza solo entre marcadores. (Tests en Task 2.)
3. Rutas con espacios y tildes (`D:\Usuario\Documents\Editor IA\…`) → cortes, transcripción, stills y render funcionan. (Comprobación en Task 4 y Task 8.)
4. Recurso en zona «abajo» mientras habla → subtítulos suben sin entrar en la cara (≥ 0,60·H). (Test en Task 3.)
5. Paquete de traspaso parcial (hay `marca.md` pero no `estilo.json`) → el inventario marca solo lo que falta y la skill no repite la entrevista entera. (Test en Task 2.)

---

### Task 1: Contenido instala `shortform-editing`

**Files:**
- Modify: `scripts/lib/onboarding.js` (en `buildOnboardingPlan`, tras calcular `skills`)
- Test: `tests/onboarding.test.js`

**Interfaces:**
- Produces: el plan de un proyecto `content` contiene `shortform-editing` en `skills` y una decisión `selected('shortform-editing','skill','Included because this is a content project.')`.

- [ ] **Step 1: Test que falla**

```js
test('a content project gets shortform-editing; other kinds do not', () => {
  for (const [projectKind, want] of [['content', true], ['mixed', false], ['software', false], ['research', false], ['operations', false]]) {
    const plan = buildOnboardingPlan({ ...baseRecord, projectKind }, baseEvidence);
    assert.equal(plan.skills.includes('shortform-editing'), want, projectKind);
  }
});
```
(`baseRecord`/`baseEvidence`: reutiliza los que ya usa el test de la línea ~191.)

- [ ] **Step 2:** `node --test tests/onboarding.test.js` → FAIL en `content`.
- [ ] **Step 3:** Añadir la skill al conjunto cuando `normalized.projectKind === 'content'` y que exista en el catálogo.
- [ ] **Step 4:** `node --test tests/onboarding.test.js tests/onboarding-apply.test.js tests/onboarding-cli.test.js` → PASS.
- [ ] **Step 5:** Commit `✨ feat(onboarding): los proyectos de contenido instalan shortform-editing`.

### Task 2: Inventario del proyecto y sección `## Reels`

**Files:**
- Create: `skills/shortform-editing/scripts/inventario.mjs`
- Test: `tests/shortform-editing-inventario.test.js`

**Interfaces:**
- Produces:
  - `inventario(root: string, { home?: string }) -> { herramientas: boolean, rutaHerramientas: string|null, marca: boolean, receta: boolean, referencias: boolean, estilo: boolean, miniaturas: number, brutosPendientes: string[], exportados: string[], falta: string[] }` — `herramientas` = existe `<home>/.editor-video/rutas.json`; `brutosPendientes` = vídeos de `reels/brutos/` sin `reels/exportados/<nombre>_v*.mp4`; `falta` en orden `['herramientas','marca','estilo','receta','referencias']` con solo lo ausente.
  - `escribirSeccionReels(claudeMdPath: string, estado) -> void` — escribe entre marcadores; crea el fichero si no existe.
  - CLI: `node inventario.mjs [root]` imprime el JSON y actualiza `CLAUDE.md` de `root`.

- [ ] **Step 1: Tests que fallan** (carpetas temporales con `fs.mkdtempSync`):
  - `inventario of an empty project lists everything as missing` → `falta` deep-equals `['herramientas','marca','estilo','receta','referencias']`, sin lanzar.
  - `inventario detects tools, brand, templates and pending raw videos` → con `rutas.json`, `docs/wiki/reels/marca.md`, `reels/marca/estilo.json`, 3 PNG en `reels/marca/miniaturas/`, `reels/brutos/a.mp4`, `reels/brutos/b.mp4`, `reels/exportados/a_v1.mp4` → `herramientas:true, marca:true, estilo:true, miniaturas:3, brutosPendientes:['b.mp4']`.
  - `partial handoff package only reports what is missing` → solo `marca.md` → `falta` no contiene `'marca'` y contiene `'estilo'`.
  - `section is created when CLAUDE.md does not exist` → el fichero contiene `## Reels` entre ambos marcadores.
  - `section is appended without touching user content` → `CLAUDE.md` con `# Mi proyecto\nTexto mío.\n` → empieza igual, byte a byte.
  - `section is replaced only between markers` → segunda escritura con otro estado: un solo par de marcadores y el texto de fuera intacto.
  - `paths with spaces and accents work` → root bajo `mkdtemp('Editor IA ñá-')`.
- [ ] **Step 2:** `node --test tests/shortform-editing-inventario.test.js` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar. La sección lista, en español: ruta de herramientas, dónde están marca/receta/referencias/estilo/miniaturas, «hecho» y «falta», y vídeos pendientes.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** Commit `✨ feat(shortform-editing): inventario del proyecto y sección Reels en CLAUDE.md`.

### Task 3: Subtítulos abajo (estilo B, colores de marca)

**Files:**
- Create: `skills/shortform-editing/scripts/motor/subs.js` (desde `experimentos/editor-video/prototipos/subtitulos/subs.js`)
- Test: `tests/shortform-editing-subs.test.js`

**Interfaces:**
- Produces: `window.SUBS(tl, capa, palabras, opts)` como en el spike, con `opts.estilo` (objeto de `estilo.json`: `colores.{texto,acento,trazo}`, `fuentes.subtitulos`) en vez de las constantes de Carmen; y la función pura `window.SUBS_POS(H, altoCaja, zonaRecurso) -> { top: number } | null` (`null` = ocultos, para `pantalla`). El fichero también hace `if (typeof module !== 'undefined') module.exports = { SUBS_POS }` para el test.

- [ ] **Step 1: Tests que fallan**
  - `default captions sit in the lower third` → `SUBS_POS(1920, 140, null)`: `top >= 0.70*1920` y `top + 140 <= 0.87*1920`.
  - `a bottom resource lifts captions but never into the face` → `SUBS_POS(1920, 140, 'abajo').top` está entre `0.60*1920` (incluido) y el top por defecto (excluido).
  - `full-screen resource hides captions` → `SUBS_POS(1920, 140, 'pantalla') === null`.
  - `corner resource does not move captions` → igual que `null`.
  - `no Carmen palette in the engine` → el texto de `subs.js` no contiene `#B09BBA`, `#8E73A0`, `#3A2E39`.
- [ ] **Step 2:** `node --test tests/shortform-editing-subs.test.js` → FAIL.
- [ ] **Step 3:** Portar solo el estilo B; colocar la caja por `SUBS_POS` (ya no por `cara.barbilla`). Top por defecto ≈ 0,74·H.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** Commit `✨ feat(shortform-editing): subtítulos en el tercio inferior con colores de marca`.

### Task 4: Motor de composición, recursos y miniaturas

**Files:**
- Create: `skills/shortform-editing/scripts/motor/componer.py` (desde `prototipos/motor/componer.py`), `scripts/motor/recursos/*.js` (C: `reels-muro, vistas, campana, personas, movil-feed, hueco`; y del spike: `frase-remate, palabra-caja, chat-comentarios, doodle, subrayado-circulo, cierre-firma, tarjeta-lista, pregunta-publico, mito-realidad, acotacion`), `scripts/motor/miniaturas.py` (desde `proto/C/gen/` en `D:\Usuario\Documents\Editor IA\trabajo\reel-2026-11-17\proto\C\gen\`), `scripts/motor/fonts/` (Outfit, Source Serif 4, Caveat + `OFL.txt`), `scripts/motor/ejemplo_plan.json`
- Test: `skills/shortform-editing/tests/test_motor.py` (pytest, local; no CI)

**Interfaces:**
- Consumes: `subs.js` (Task 3), `estilo.json` del proyecto.
- Produces: `python componer.py PLAN.json --proyecto ROOT` → `reels/exportados/<clip>_vN.mp4`; el plan es el formato del spike (`clip, palabras, cortes, camara, recursos, fx, congelar_final, salida`) sin campo `estilo` "A"|"B": el estilo se lee de `ROOT/reels/marca/estilo.json`. `python miniaturas.py --estilo estilo.json --n 16 --salida DIR` → PNG inventados con la paleta de la marca. Cada recurso lee colores de `ctx.estilo`.
- Formato `estilo.json`: `{ "colores": {"fondo","texto","acento","trazo","suave","extra"}, "fuentes": {"titulos","texto","manuscrita","subtitulos"}, "logo": "ruta|null", "handle": "@...", "cierre": {"frase"} }`.

- [ ] **Step 1: Tests que fallan**: `test_no_brand_constants_in_resources` (ningún `.js` de `recursos/` contiene `#B09BBA`, `#8E73A0`, `#3A2E39`, `tuamigalapsicologa`); `test_componer_rechaza_plan_sin_estilo` (sin `estilo.json` → sale con código ≠ 0 y mensaje «falta reels/marca/estilo.json»); `test_version_no_pisa` (si existe `_v1`, la salida es `_v2`).
- [ ] **Step 2:** `PY -m pytest skills/shortform-editing/tests/test_motor.py` → FAIL.
- [ ] **Step 3:** Portar; sustituir constantes de color/fuente por `ctx.estilo`; quitar el estilo A.
- [ ] **Step 4:** Tests → PASS, y render de humo de 6 s con `ejemplo_plan.json` y un `estilo.json` neutro en una carpeta con espacios y tilde → mp4 1080×1920 (comprobar con `ffprobe`) y un still con subtítulos en el tercio inferior.
- [ ] **Step 5:** Commit `✨ feat(shortform-editing): motor de composición y recursos con colores de marca`.

### Task 5: Cortes, transcripción, hoja de contacto, efectos y preparación

**Files:**
- Create: `skills/shortform-editing/scripts/editor.py` (desde `skills/editor-video/scripts/editor.py`: quitar silencios, Whisper con extracción previa de audio y DLL de `nvidia/*/bin` en PATH), `scripts/plan.py`, `scripts/hoja.py` (stills cada 2 s + hoja de contacto, desde `storyboard.py`), `scripts/fx/` (`fx.py`, `words.py`, `models/`, `LICENSE`, `requirements.txt`, desde `skills/efectos/`, con el cambio de `phone-fan` del spike), `scripts/preparar.ps1`, `scripts/preparar.sh`, `references/problemas.md`
- Test: `skills/shortform-editing/tests/test_editor.py`, `test_plan.py` (portados de `experimentos/editor-video/tests/`, ajustados a `reels/…`)

**Interfaces:**
- Produces: `python editor.py cortar ROOT reels/brutos/X.mp4` → `reels/trabajo/X/cortado.mp4` + `cortado.palabras.json`; `python hoja.py ROOT X [--plan plan.json]` → `reels/trabajo/X/hoja.png`; `preparar.ps1`/`.sh` escriben `~/.editor-video/rutas.json` y no descargan nada sin `-Acepto`/`--acepto`.

- [ ] **Step 1:** Portar los tests; añadir `test_preparar_no_descarga_sin_permiso` (lanza `preparar.ps1` sin `-Acepto` en modo `-SoloComprobar` → código 0, no crea `~/.editor-video/venv`).
- [ ] **Step 2:** pytest → FAIL.
- [ ] **Step 3:** Portar y ajustar rutas al layout `reels/`; `hoja.py` guarda PNG vía ffmpeg (no `cv2.imwrite`) para que funcione con tildes.
- [ ] **Step 4:** pytest → PASS; `editor.py cortar` sobre un bruto de 10 s en carpeta con espacios → `cortado.mp4` y palabras.
- [ ] **Step 5:** Commit `✨ feat(shortform-editing): cortes, transcripción, hoja de contacto, efectos y preparación`.

### Task 6: SKILL.md guiado, referencias, evals y sustitución en el catálogo

**Files:**
- Replace: `skills/shortform-editing/SKILL.md`, `skills/shortform-editing/evals/cases.yaml`, `evals/README.md`
- Delete: `skills/shortform-editing/references/captions.md`, `references/ffmpeg-pipeline.md`, `scripts/verify.sh`
- Create: `skills/shortform-editing/references/{entrevista-marca.md, analizar-referencias.md, receta-por-defecto.md, recursos.md, efectos.md, subtitulos.md, revision.md}`
- Modify: `skills/shortform-packaging/SKILL.md`, `skills/shortform-strategy/SKILL.md`, `skills/tiktok-api/SKILL.md`, `skills/tiktok-api/evals/README.md`, `skills/viral-score/SKILL.md` (solo la frase que describe qué hace `shortform-editing`); `manifest.json` y `docs/catalogo.md` regenerados.

**Interfaces:**
- Consumes: todos los scripts de Tasks 2-5 por sus rutas.
- Produces: `SKILL.md` con el recorrido de 6 pasos del spec (0 estado vía `node scripts/inventario.mjs` → 1 preparar → 2 marca → 3 editar → 4 montar → 5 corregir); cada paso termina en pregunta; reglas duras arriba (subtítulos abajo, cara libre, nada a internet, `brutos` intocable, sin fotos de terceros). `receta-por-defecto.md` = estructura B + C genérica (gancho con `noise`, `phone-fan`, muro de reels, contador de vistas, campana, personas, móvil que se apaga, ≤ 2 frases grandes, un recurso cada 5-8 s). `revision.md` = lista de la hoja (subtítulos abajo primero, cara libre, nada encimado, huecos > 6 s sin recurso).
- `description` (inglés): «Use when a creator who talks to camera wants a raw vertical clip turned into a finished branded reel, guided step by step — installs local tools (Whisper, ffmpeg, HyperFrames) with consent, interviews the brand (colours, fonts, logo, tone, reference reels), cuts silences, burns branded captions in the lower third, adds face-tracked effects and animated visual resources, shows a contact sheet for approval and exports 1080×1920 versions; checks what already exists and records progress in CLAUDE.md. NOT writing the script or hook (that is `video-shorts`), NOT a Remotion codebase (that is `remotion-video`), NOT scheduling or publishing (that is `social-publisher`).»

- [ ] **Step 1:** Escribir `cases.yaml` nuevo (should_trigger: «edita el último vídeo de brutos», «ponle subtítulos con mis colores», «prepara el editor de reels», «corrige: el gancho más grande»; should_not_trigger: guion de un short, programar publicación, proyecto Remotion) y correr `node --test tests/eval-lint.test.js tests/eval-integrity.test.js` → FAIL si el resto aún no encaja.
- [ ] **Step 2:** Escribir SKILL.md y references; ajustar las 5 skills vecinas; `npm run manifest`.
- [ ] **Step 3:** `npm run validate && npm run manifest:check && npm run drift:check && npm run originality:check` → todo OK.
- [ ] **Step 4:** `npm test > .superpowers/sdd/2026-11-19-shortform-editing/test.log 2>&1` y leer la cola → todo en verde.
- [ ] **Step 5:** Commit `♻️ refactor(shortform-editing): la skill guiada sustituye a la guía de texto`.

### Task 7: Paquete de traspaso (fuera del repo)

**Files:**
- Create: `experimentos/editor-video/exportar-traspaso.py` (se va con el experimento)
- Output (sin commit): `D:\Usuario\Documents\Editor IA\traspaso\`

**Interfaces:**
- Consumes: `D:\Usuario\Documents\GitHub\post-carmen\brand\` (MARCA.md, fonts, logos del abrazo; nunca `.env`), `D:\Usuario\Documents\Editor IA\referencias\analisis.md`, `…\trabajo\reel-2026-11-17\proto\plan_C.json`, `proto\C\miniaturas\`, memorias de preferencias (subtítulos abajo; gustan B y C).
- Produces: `traspaso/docs/wiki/reels/{marca.md, receta.md, referencias.md}`, `traspaso/reels/marca/{estilo.json, logos…, fuentes…, miniaturas/}`, `traspaso/docs/raw/reels/ejemplo-plan-C.json`, `traspaso/LEEME.md` (qué copiar y dónde, en llano).

- [ ] **Step 1:** Script que arma la carpeta; `estilo.json` con la paleta de Carmen (lavanda #B09BBA, blanco roto #FAF6F0, beige #E2DACE, salvia #A3B19B, berenjena #3A2E39, remate #8E73A0) y fuentes Outfit / Source Serif 4 / Caveat; `receta.md` = B + C, lo que gustó, defectos conocidos y lecciones (subtítulos abajo, cara se mueve, pedir el vídeo en mejor calidad, ética: no ridiculizar diagnósticos, sin emojis).
- [ ] **Step 2:** Ejecutarlo; `node skills/shortform-editing/scripts/inventario.mjs "D:\Usuario\Documents\Editor IA\traspaso"` → `falta` = `['herramientas']` o vacío (nunca `marca`, `estilo`, `receta`, `referencias`).
- [ ] **Step 3:** Commit solo del script: `🔧 chore(editor-video): script del paquete de traspaso`.

### Task 8: Prueba de punta a punta y retirada del experimento

**Files:**
- Delete (commit aparte, solo si la prueba pasa): `experimentos/editor-video/` excepto lo que ya esté portado; quitar `prototipos/` sin commitear.

- [ ] **Step 1:** Proyecto temporal `D:\Usuario\Documents\Editor IA\prueba-skill\` con el contenido de `traspaso/`, `node scripts/rsc.js add shortform-editing` (o copia de la skill) y el bruto del reel en `reels/brutos/`.
- [ ] **Step 2:** Seguir la skill: inventario → editar con la receta → hoja → render de los primeros 30 s. Expected: mp4 1080×1920, subtítulos con top ≥ 0,70·H en todos los stills, al menos `noise` y un recurso de C visibles, `CLAUDE.md` con la sección actualizada.
- [ ] **Step 3:** Commit `🔥 chore(editor-video): retirar el experimento ya portado a shortform-editing` y ledger.
