# Editor de vídeo con Claude: plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un set de 6 skills en español que, desde la carpeta `D:\Usuario\Documents\Editor IA\`, instala las herramientas, aprende el estilo de Damián y edita un reel con storyboard aprobado, efectos y animaciones.

**Architecture:** El set vive en `experimentos/editor-video/` (npm no lo publica). Un script `instalar-en.ps1` copia las skills a `<carpeta>\.claude\skills\` y crea `brutos/`, `referencias/` y `exportados/`. Los scripts Python comparten un venv en `%USERPROFILE%\.editor-video\venv`. El montaje sigue este orden: silencios, subtítulos, plan, storyboard, aprobación, montaje final y exportación.

**Tech Stack:** Python 3.12 (faster-whisper, mediapipe, opencv-python, pillow, numpy, pytest), FFmpeg 8 (ya instalado), Node 26 (ya instalado), HyperFrames 0.9.5 + GSAP, PowerShell 5.1.

**Spec:** `docs/superpowers/specs/2026-11-19-editor-video-design.md`

## Global Constraints

- Todo el texto para el usuario y los SKILL.md, en español con tildes.
- Nada se escribe en `~/.claude/skills` ni en la instalación global: las skills van a `<carpeta>\.claude\skills\` y las herramientas a `%USERPROFILE%\.editor-video\` (variable `EDITOR_VIDEO_HOME` para cambiarlo).
- No se usa winget. Se reutilizan el FFmpeg, el Node (≥22) y el Python (3.10-3.13) que estén en el PATH; lo que falte va en portable.
- HyperFrames se instala **sin** sus skills (`hyperframes skills update` no se ejecuta salvo con `-ConSkills`). Siempre `HYPERFRAMES_NO_TELEMETRY=1`.
- Whisper: `large-v3-turbo` en CUDA float16 si `ctranslate2.get_cuda_device_count() > 0` y carga sin error; si no, `small` en CPU int8. Solo descargas de Hugging Face; se elimina la vía npm `@skillninja/...`.
- Reels por defecto: 9:16, 1080×1920, 30 fps, 15-90 s; exportación a -14 LUFS.
- `brutos/` nunca se modifica. Cada render es `exportados/<nombre>_vN.mp4` con N nuevo; nunca se pisa una versión.
- No se renderiza el montaje final sin aprobación del storyboard (lo hace cumplir el SKILL.md de `editar-clip`).
- Sin Remotion: se quitan la plantilla `remotion-prueba` y la opción `-Motor`.
- Atribución: `efectos/` lleva el `LICENSE` MIT original y `models/NOTICE.md`; las piezas de becario y Vibha se citan en `fuentes/LEEME.md`.

## Review Focus

1. Ruta con espacios y tildes (`D:\Usuario\Documents\Editor IA\brutos\Mi vídeo 1.mp4`): todas las órdenes funcionan. Test en Task 3 y Task 5.
2. Clip sin voz (solo música o silencio): `subtitulos` falla con un mensaje claro y `montar` sigue sin subtítulos en vez de romperse. Test en Task 5.
3. Un efecto o animación cuyo tramo cae dentro de un corte extra: `remapear_tramo` lo recorta al tramo que queda, o lo descarta con aviso si no queda nada. Test en Task 4.
4. Faltan las DLL de CUDA (cuBLAS/cuDNN) o la GPU falla al cargar: `elegir_modelo` pasa a CPU sin abortar. Test en Task 3.
5. Repetir el montaje del mismo clip crea `_v2` y no pisa `_v1`. Test en Task 5.

---

## File Structure

```
experimentos/editor-video/
├── README.md                      cómo instalar el set en una carpeta y abrir la terminal
├── COMO-FUNCIONA.md               el proceso explicado en llano (para Damián)
├── instalar-en.ps1                copia skills + crea carpetas en la carpeta de trabajo
├── fuentes/                       material original, solo lectura
│   ├── LEEME.md                   de dónde sale cada cosa y su licencia
│   ├── vibha-guia.md
│   ├── globo-prompts.md
│   ├── toolandtea-animation-style-prompts.md
│   └── becario-editor-v1.0/       copia íntegra del ZIP extraído
├── skills/
│   ├── editor-video/              entrada + herramientas comunes
│   │   ├── SKILL.md
│   │   ├── scripts/editor.py      (de becario, adaptado)
│   │   ├── scripts/plan.py        remapeo de tiempos y validación del plan
│   │   ├── scripts/storyboard.py  plan + vídeo → storyboard.html
│   │   ├── scripts/montar.py      plan aprobado → exportados/<v>_vN.mp4
│   │   └── plantilla/CLAUDE.md    instrucciones de la carpeta de trabajo
│   ├── preparar-editor/
│   │   ├── SKILL.md
│   │   ├── scripts/preparar.ps1   (de becario, adaptado)
│   │   ├── referencias/problemas.md
│   │   └── ejemplo/voz_prueba.ogg
│   ├── mi-estilo/SKILL.md
│   ├── editar-clip/
│   │   ├── SKILL.md
│   │   └── referencias/gancho-y-cortes.md   (de video-shorts, reescrito)
│   ├── efectos/                   (claude-video-effects @60840ac, traducido)
│   │   ├── SKILL.md, LICENSE, requirements.txt
│   │   ├── scripts/fx.py, scripts/words.py
│   │   ├── models/, fonts/
│   └── animaciones/
│       ├── SKILL.md
│       └── plantillas/<estilo>/index.html   (10 estilos)
└── tests/
    ├── conftest.py                ruta a skills/editor-video/scripts en sys.path
    ├── test_editor.py
    ├── test_plan.py
    ├── test_storyboard.py
    ├── test_montar.py
    └── test_skills.py
```

Rutas de las fuentes ya descargadas (las llamamos `$SRC`):
`C:\Users\Usuario\AppData\Local\Temp\claude\127669ac3ef6ec85\7e109731-9876-4e4c-8159-31b1ad3a0851\scratchpad\`
con `becario-zip\becario-editor\` y `effects-src\`.

## Formato del plan (lo comparten las Tasks 4, 5 y 6)

`trabajo/<clip>/plan.json`, escrito por Claude y leído por `storyboard.py` y `montar.py`. Los tiempos son segundos sobre `cortado.mp4`, el clip ya sin silencios:

```json
{
  "clip": "cortado.mp4",
  "gancho": "texto del gancho en pantalla (opcional)",
  "cortes_extra": [{"ini": 4.2, "fin": 5.1, "motivo": "muletilla «o sea»"}],
  "tramos": [
    {"ini": 0.0, "fin": 3.0, "texto": "Lo que dice", "efecto": {"fx": "lean-in", "opts": {"zoom": 1.4}},
     "animacion": {"estilo": "tipografia-cinetica", "texto": "3 TRUCOS"}}
  ],
  "aprobado": false
}
```

`efecto` y `animacion` son opcionales. `fx` debe ser uno de los 51 nombres de `efectos/SKILL.md`, y `estilo` una carpeta de `animaciones/plantillas/`.

---

### Task 1: Fuentes y esqueleto

**Files:**
- Create: `experimentos/editor-video/fuentes/` (todos), `experimentos/editor-video/README.md`
- Create: `experimentos/editor-video/tests/conftest.py`, `experimentos/editor-video/tests/test_skills.py`

**Interfaces:**
- Produces: la carpeta `fuentes/` que leen las Tasks 6-9, y `test_skills.py`, que las tasks siguientes amplían.

- [ ] **Step 1: Descargar las fuentes web a Markdown** (con WebFetch). Hay que guardar el **texto íntegro de los prompts**, no un resumen.
  - `https://vibha-ramprakash.github.io/claude-video-editor-setup/` → `fuentes/vibha-guia.md`: los 7 pasos y los 4 prompts literales. La página ocupa unos 140 k caracteres, así que hay que leerla por offsets.
  - `https://www.its-applied-ai.com/r/balloon` → `fuentes/globo-prompts.md`: los 10 prompts.
  - `https://toolandtea.com/downloads/animation-style-prompts.md` → `fuentes/toolandtea-animation-style-prompts.md`. **Sin** el parámetro `mcp_token`.
- [ ] **Step 2: Copiar** `$SRC\becario-zip\becario-editor\` a `fuentes/becario-editor-v1.0/`.
- [ ] **Step 3: Escribir `fuentes/LEEME.md`**: una línea por fuente con URL, fecha (2026-11-19) y licencia. Efectos: MIT. Becario: «uso y modificación libres». Las otras tres: sin licencia, uso personal.
- [ ] **Step 4: Escribir el test que falla**, `test_skills.py::test_cada_skill_tiene_frontmatter`. Para cada carpeta de `skills/`, `SKILL.md` existe, el frontmatter YAML tiene `name` igual al nombre de la carpeta y una `description` no vacía. También tiene que haber exactamente las skills `{"editor-video","preparar-editor","mi-estilo","editar-clip","efectos","animaciones"}`.
- [ ] **Step 5: Ejecutar** `python -m pytest experimentos/editor-video/tests -q`. Esperado: FAIL, porque no existen las skills.
- [ ] **Step 6: Commit** `📝 docs(editor-video): fuentes originales y test de estructura del set`.

### Task 2: `preparar.ps1` adaptado

**Files:**
- Create: `skills/preparar-editor/scripts/preparar.ps1` (desde `fuentes/becario-editor-v1.0/scripts/preparar.ps1`)
- Create: `skills/preparar-editor/referencias/problemas.md`, `skills/preparar-editor/ejemplo/voz_prueba.ogg`

**Interfaces:**
- Produces: `preparar.ps1 comprobar|instalar [-ConSkills]`, que escribe `%USERPROFILE%\.editor-video\rutas.json` con las claves `node`, `ffmpeg`, `ffprobe`, `python`, `hyperframes`, `chrome`, `modelo` y `editor`. `python` es el del venv.

- [ ] **Step 1: Adaptar.**
  - Base: `$env:EDITOR_VIDEO_HOME` o `%USERPROFILE%\.editor-video`.
  - Quitar `Instalar-Winget` y sus llamadas: si falta algo se usa el portable, y si no, se busca en el PATH.
  - Quitar `-Motor` y Remotion.
  - Cambiar `-SinSkills` por `-ConSkills` (por defecto no se instalan las skills).
  - `Instalar-Whisper` instala en el venv: `faster-whisper==1.2.1`, `mediapipe`, `opencv-python`, `pillow`, `numpy`, `pytest`, `nvidia-cublas-cu12` y `nvidia-cudnn-cu12==9.*`. Los dos paquetes nvidia solo si `nvidia-smi` responde.
  - `Informe` ya no comprueba `whisper-small\model.bin`, porque el modelo se baja en la prueba.
- [ ] **Step 2: Comprobar en este equipo.** Ejecutar `powershell -NoProfile -ExecutionPolicy Bypass -File experimentos/editor-video/skills/preparar-editor/scripts/preparar.ps1 comprobar`. Esperado: `OK` en FFmpeg, Node y Python (los del PATH), `FALTA` en Whisper y HyperFrames, y ninguna mención a winget.
- [ ] **Step 3: Revisar el diff contra el original** (`git diff --no-index`). No debe quedar `winget`, `skillninja` ni `remotion`: `grep -niE "winget|skillninja|remotion"` no devuelve nada.
- [ ] **Step 4: Commit** `✨ feat(editor-video): instalador sin winget ni skills globales`.

### Task 3: `editor.py` adaptado

**Files:**
- Create: `skills/editor-video/scripts/editor.py` (desde becario)
- Test: `tests/test_editor.py`

**Interfaces:**
- Produces:
  - `BASE: Path`, igual a `EDITOR_VIDEO_HOME` o a `~/.editor-video`.
  - `elegir_modelo() -> tuple[str, str, str]`, que devuelve `(modelo, device, compute_type)`.
  - `cargar_whisper() -> WhisperModel`, que prueba GPU y, si falla, pasa a CPU.
  - Las órdenes `estado`, `carpeta`, `silencios`, `subtitulos`, `quemar`, `analizar`, `exportar` y `prueba` se mantienen como en becario.
  - `subtitulos` deja `<x>.srt` y `<x>.palabras.json` (`[{"p","ini","fin"}]`). `silencios` deja `<x>.cortes.json`.

- [ ] **Step 1: Escribir los tests que fallan.**
  - `test_base_usa_variable_de_entorno`: con `monkeypatch.setenv("EDITOR_VIDEO_HOME", tmp)` y `importlib.reload(editor)`, comprobar `editor.BASE == Path(tmp)`.
  - `test_sin_via_npm`: `not hasattr(editor, "NPM_PARTES") and not hasattr(editor, "modelo_npm")`.
  - `test_elegir_modelo_gpu`: con `ctranslate2.get_cuda_device_count` parcheado a 1, devuelve `("large-v3-turbo", "cuda", "float16")`.
  - `test_elegir_modelo_cpu`: con el contador a 0, devuelve `("small", "cpu", "int8")`.
  - `test_cargar_whisper_cae_a_cpu`: si `WhisperModel` lanza `RuntimeError("cublas64_12.dll not found")` con `device="cuda"`, la segunda llamada se hace con `device="cpu"` y no se propaga la excepción.
  - `test_rutas_con_espacios_y_tildes`: genera con ffmpeg (`-f lavfi -i sine=d=3` + `color=c=black:s=1080x1920:d=3`) el clip `tmp/"Mi vídeo 1.mp4"`. `editor.py silencios` sobre él devuelve código 0 y crea `Mi vídeo 1_sin_silencios.mp4`, o el nombre que ponga `lado()`.
- [ ] **Step 2: Ejecutar** `python -m pytest experimentos/editor-video/tests/test_editor.py -q`. Esperado: FAIL.
- [ ] **Step 3: Implementar.**
  - `BASE` con `EDITOR_VIDEO_HOME`.
  - Quitar `NPM_PARTES` y `modelo_npm`. `asegurar_modelo(nombre)` baja desde Hugging Face a `BASE/modelos/whisper-<nombre>`.
  - `elegir_modelo` y `cargar_whisper` como en la interfaz. Antes de cargar en CUDA, `os.add_dll_directory()` sobre cada `site-packages/nvidia/*/bin` que exista.
  - `cmd_subtitulos` usa `cargar_whisper()`.
  - Quitar la rama Remotion de `render_motor` y cambiar los textos «becario-editor» por «editor-video».
- [ ] **Step 4: Ejecutar los tests.** Esperado: PASS.
- [ ] **Step 5: Commit** `✨ feat(editor-video): editor.py con Whisper en GPU y sin descargas de terceros`.

### Task 4: `plan.py`, remapeo y validación

**Files:**
- Create: `skills/editor-video/scripts/plan.py`
- Test: `tests/test_plan.py`

**Interfaces:**
- Produces:
  - `leer_plan(ruta: Path) -> dict`, que lanza `ValueError` con un mensaje en español si el plan es inválido.
  - `tramos_que_quedan(cortes: list[dict], total: float) -> list[tuple[float, float]]`.
  - `remapear(t: float, cortes: list[dict]) -> float | None`.
  - `remapear_tramo(ini: float, fin: float, cortes: list[dict]) -> tuple[float, float] | None`.
  - `NOMBRES_FX: set[str]` (leído de la tabla de `efectos/SKILL.md`) y `ESTILOS: set[str]` (carpetas de `animaciones/plantillas/`).

- [ ] **Step 1: Escribir los tests que fallan.**
  - `test_remapear_antes_de_un_corte`: con `cortes=[{"ini":4,"fin":5}]`, `remapear(3, cortes) == 3`.
  - `test_remapear_despues_de_un_corte`: `remapear(6, cortes) == 5`.
  - `test_remapear_dentro_de_un_corte`: `remapear(4.5, cortes) is None`.
  - `test_tramo_que_cruza_un_corte_se_recorta`: `remapear_tramo(3, 6, cortes) == (3, 5)`.
  - `test_tramo_entero_dentro_de_un_corte_se_descarta`: `remapear_tramo(4.2, 4.8, cortes) is None`.
  - `test_cortes_desordenados_y_solapados`: con `[{"ini":8,"fin":9},{"ini":4,"fin":5},{"ini":4.5,"fin":6}]`, `remapear(10, …) == 7`. Los cortes se ordenan y se fusionan (4-6 y 8-9, 3 s cortados).
  - `test_plan_rechaza_fx_desconocido`: `leer_plan` con `"fx":"explosion"` lanza `ValueError` y el mensaje contiene `explosion`.
  - `test_plan_rechaza_tramo_invertido`: `ini >= fin` lanza `ValueError`.
- [ ] **Step 2: Ejecutar.** Esperado: FAIL.
- [ ] **Step 3: Implementar.** Los cortes se ordenan y se fusionan. `remapear(t)` resta la duración cortada antes de `t` y devuelve `None` si `t` cae dentro de un corte. `remapear_tramo` recorta a los tramos que quedan y devuelve el primero que no esté vacío, tras remapearlo.
- [ ] **Step 4: Ejecutar.** Esperado: PASS.
- [ ] **Step 5: Commit** `✨ feat(editor-video): plan de edición con remapeo de tiempos`.

### Task 5: `storyboard.py` y `montar.py`

**Files:**
- Create: `skills/editor-video/scripts/storyboard.py`, `skills/editor-video/scripts/montar.py`
- Test: `tests/test_storyboard.py`, `tests/test_montar.py`

**Interfaces:**
- Consumes: `plan.leer_plan` y `plan.remapear_tramo` (Task 4), y las órdenes de `editor.py` (Task 3). `fx.py --plan` llega en la Task 7 y las plantillas en la Task 9; hasta entonces, los tests usan planes sin `efecto` ni `animacion`.
- Produces:
  - `python storyboard.py <plan.json>` escribe `storyboard.html` junto al plan. Es una tabla con una fila por tramo: miniatura PNG del centro del tramo (extraída con ffmpeg a `miniaturas/`), tiempos, texto, efecto y animación. Encima van los cortes extra tachados y el gancho.
  - `python montar.py <plan.json> --salida-dir <exportados>` sale con código 3 si `aprobado` no es `true`. Si lo es: aplica los cortes extra (`renderizar_tramos`) para obtener `final.mp4`, vuelve a sacar los subtítulos sobre `final.mp4`, aplica los efectos remapeados con `fx.py --plan`, monta las animaciones remapeadas con HyperFrames (una composición sobre `hf-montaje`, con un `<div class="clip">` por animación), quema los subtítulos con `mi-estilo.json` y exporta con `--vertical` a `<salida-dir>/<nombre>_vN.mp4`.
  - `siguiente_version(dir: Path, nombre: str) -> Path`.

- [ ] **Step 1: Escribir los tests que fallan.**
  - `test_storyboard_una_fila_por_tramo`: un plan de 3 tramos sobre un clip sintético de 6 s produce un HTML con 3 `<tr class="tramo">` y 3 PNG en `miniaturas/`.
  - `test_storyboard_tacha_cortes`: el HTML contiene `<del` con el `motivo` de cada corte extra.
  - `test_montar_sin_aprobar_no_renderiza`: con `aprobado: false`, el código de salida es 3 y `exportados/` queda vacío.
  - `test_siguiente_version`: con `clip_v1.mp4` presente, devuelve `clip_v2.mp4`; con la carpeta vacía, `clip_v1.mp4`.
  - `test_montar_sin_voz_sigue_sin_subtitulos`: clip sintético solo con tono, plan aprobado sin efectos. Sale con código 0, crea `clip_v1.mp4` y avisa por stdout con `sin subtítulos`.
  - `test_montar_ruta_con_tildes`: lo mismo con la carpeta `tmp/"Editor IA"/exportados` y el clip `"Mi vídeo 1"`.
- [ ] **Step 2: Ejecutar.** Esperado: FAIL.
- [ ] **Step 3: Implementar los dos scripts** según la interfaz. Los intermedios van en la carpeta del plan (`trabajo/<clip>/`). `montar.py` imprime una línea por fase (`· cortes`, `· subtítulos`, `· efectos`, `· animaciones`, `· exportar`) y al final la ruta del MP4.
- [ ] **Step 4: Ejecutar.** Esperado: PASS.
- [ ] **Step 5: Commit** `✨ feat(editor-video): storyboard y montaje versionado`.

### Task 6: Skills `editor-video`, `preparar-editor`, `mi-estilo` y `editar-clip`, más `instalar-en.ps1`

**Files:**
- Create: los cuatro `SKILL.md`, `skills/editor-video/plantilla/CLAUDE.md`, `skills/editar-clip/referencias/gancho-y-cortes.md` y `instalar-en.ps1`
- Test: amplía `tests/test_skills.py`

**Interfaces:**
- Consumes: los scripts de las Tasks 2-5.
- Produces: `instalar-en.ps1 -Carpeta "<ruta>"` crea `brutos/`, `referencias/`, `exportados/` y `trabajo/`, copia `plantilla/CLAUDE.md` a la raíz y `skills/*` a `<ruta>\.claude\skills\`. No pisa `CLAUDE.md` ni `referencias/mi-estilo.*` si ya existen, y sí actualiza las skills.

- [ ] **Step 1: Escribir los tests que fallan** en `test_skills.py`.
  - `test_rutas_citadas_existen`: toda ruta relativa entre comillas invertidas que acabe en `.py`, `.ps1`, `.md`, `.json` o `.html` en un SKILL.md existe, resuelta desde la skill o desde `../editor-video/`.
  - `test_ninguna_skill_menciona_remotion_ni_winget`.
  - `test_instalar_en`: ejecuta `instalar-en.ps1` sobre `tmp/"Editor IA"` y comprueba que existen las 4 carpetas, `CLAUDE.md` y las 6 skills. Una segunda ejecución con un `CLAUDE.md` modificado no lo pisa.
- [ ] **Step 2: Ejecutar.** Esperado: FAIL.
- [ ] **Step 3: Escribir los SKILL.md**, en español llano y con descripciones que se activen con frases normales («edítame el vídeo», «prepara el editor», «aprende mi estilo»).
  - `editor-video`: qué es el set, el mapa del proceso (silencios, subtítulos, plan, storyboard, aprobación, montaje y versión), a qué skill ir según la petición y cómo encontrar el Python de `rutas.json`.
  - `preparar-editor`: los pasos 0-6 de `fuentes/becario-editor-v1.0/SKILL.md` adaptados a `preparar.ps1` sin `-Motor`, con una sola pregunta de permiso que diga los tamaños y que la GPU añade unos 1,5 GB de librerías CUDA.
  - `mi-estilo`: el prompt 2 de becario más el paso 5 de Vibha (de `fuentes/vibha-guia.md`: ritmo, cortes, zooms, subtítulos, color, sonidos y los primeros 3 s). Usa `editor.py analizar` y la hoja de miniaturas, escribe `referencias/mi-estilo.md` y `.json`, y termina con un resumen de 5 líneas y una pregunta.
  - `editar-clip`: el flujo completo con las órdenes exactas. El plan sigue el formato de este documento. Regla dura: **no ejecutar `montar.py` hasta que Damián apruebe**, y entonces poner `"aprobado": true`. Las correcciones se reciben en un solo mensaje y regeneran el storyboard. Elegir efectos de la tabla de `efectos` y animaciones de `animaciones`. Consejo de Vibha: una sesión por reel.
  - `gancho-y-cortes.md`: las reglas del gancho y de la hoja de cortes de `skills/video-shorts/SKILL.md` (secciones «The hook», «The edit decision sheet» y «Captions & safe zones»), reescritas en español y para un clip ya grabado.
  - `plantilla/CLAUDE.md`: la versión de becario con `rutas.json` en `.editor-video`, sin Remotion, apuntando a las skills y no a `.editor/`.
- [ ] **Step 4: Ejecutar.** Esperado: PASS, salvo `test_cada_skill_tiene_frontmatter`, que espera a `efectos` y `animaciones`.
- [ ] **Step 5: Commit** `✨ feat(editor-video): skills de entrada, preparación, estilo y edición`.

### Task 7: Skill `efectos`

**Files:**
- Create: `skills/efectos/` desde `$SRC\effects-src\` (commit `60840ac`): `scripts/`, `models/`, `fonts/`, `LICENSE` y `requirements.txt`, más un `SKILL.md` traducido.
- Test: amplía `tests/test_skills.py`

**Interfaces:**
- Consumes: el venv de `rutas.json` (Task 2), que ya trae mediapipe, opencv, pillow y numpy.
- Produces: `NOMBRES_FX` legible desde la tabla de `efectos/SKILL.md`, con la columna `fx` en inglés, sin cambios. La orden sigue siendo `fx.py --plan <json> <video> <salida>`.

- [ ] **Step 1: Leer `fx.py` y `words.py` enteros** antes de copiarlos. No se aceptan descargas de red, `subprocess` con `shell=True` ni escrituras fuera de la carpeta de salida. Apuntar cualquier hallazgo en el commit.
- [ ] **Step 2: Escribir los tests que fallan.**
  - `test_efectos_tiene_51`: la tabla del SKILL.md tiene 51 filas y `plan.NOMBRES_FX` tiene 51 elementos.
  - `test_fx_render_corto`: un clip sintético de 3 s (ffmpeg `testsrc2` a 1080×1920 + tono) pasado por `fx.py moody`, que no necesita cara, da un MP4 de unos 3 s según `ffprobe`. Los efectos que siguen la cara se prueban con el clip real en la Task 10.
- [ ] **Step 3: Copiar y traducir el SKILL.md.** Quitar el paso de `setup.sh`: se usa el Python de `rutas.json` y las rutas de Windows. Mantener la atribución «por @vibha.in.progress, MIT».
- [ ] **Step 4: Ejecutar.** Esperado: PASS.
- [ ] **Step 5: Commit** `✨ feat(editor-video): 51 efectos con seguimiento facial (MIT, Vibha Ramprakash)`.

### Task 8: `COMO-FUNCIONA.md`

**Files:**
- Create: `experimentos/editor-video/COMO-FUNCIONA.md`

- [ ] **Step 1: Escribirlo** para alguien que no ha leído nada:
  - qué hace cada herramienta (Whisper, FFmpeg, HyperFrames y efectos), una línea cada una;
  - el diagrama mermaid del flujo;
  - qué se mete en cada carpeta;
  - los 4 momentos en que hablas con Claude (preparar, estilo, editar y corregir), con la frase exacta;
  - qué hay y cómo se borra (`%USERPROFILE%\.editor-video` y la carpeta `Editor IA`).
- [ ] **Step 2: Commit** `📝 docs(editor-video): cómo funciona el editor, en llano`.

### Task 9: Skill `animaciones`

**Files:**
- Create: `skills/animaciones/SKILL.md` y `skills/animaciones/plantillas/<estilo>/index.html` para `tipografia-cinetica`, `terminal`, `interfaz`, `rejilla-puntos`, `mapa-ruta`, `papel-recortado`, `plano-tecnico`, `isometrico`, `neon` y `pixel-art`.
- Test: amplía `tests/test_skills.py`

**Interfaces:**
- Consumes: el formato HyperFrames de `fuentes/becario-editor-v1.0/plantilla/hf-montaje/index.html`, que lleva `data-composition-id`, `data-start`, `data-duration` y `window.__timelines["main"]`.
- Produces: cada plantilla es una capa de 1080×1920 con fondo transparente y 2,5 s por defecto. Tiene un elemento `#texto` que `montar.py` sustituye y anima con GSAP desde `gsap.min.js` local. `montar.py` inserta su contenido como un `<div class="clip">` con `data-start` y `data-duration` del tramo remapeado.

- [ ] **Step 1: Escribir los tests que fallan.**
  - `test_diez_plantillas`: existen exactamente esas 10 carpetas.
  - `test_plantilla_formato_hyperframes`: cada `index.html` tiene `data-composition-id`, `#texto` y `window.__timelines`, y no carga nada de `http`.
- [ ] **Step 2: Ejecutar.** Esperado: FAIL.
- [ ] **Step 3: Escribir cada plantilla** tomando el estilo de `fuentes/globo-prompts.md` y `fuentes/toolandtea-animation-style-prompts.md` (paleta, texturas, filtros SVG, tiempos), adaptada a rótulo sobre persona: ocupa el tercio superior y deja libre la cara. El SKILL.md lleva una tabla de estilo, cuándo usarlo y una línea de ejemplo para el plan.
- [ ] **Step 4: Ejecutar.** Esperado: PASS, incluido `test_cada_skill_tiene_frontmatter`.
- [ ] **Step 5: Commit** `✨ feat(editor-video): 10 estilos de animación como plantillas HyperFrames`.

### Task 10: Prueba de punta a punta en la carpeta real

- [ ] **Step 1:** `powershell -NoProfile -ExecutionPolicy Bypass -File experimentos/editor-video/instalar-en.ps1 -Carpeta "D:\Usuario\Documents\Editor IA"`. Esperado: carpetas y skills creadas.
- [ ] **Step 2:** `preparar.ps1 instalar` (pide permiso a Damián antes: descarga unos 2 GB). Esperado: `rutas.json` escrito y `OK` en todo con `comprobar`.
- [ ] **Step 3:** `<python> editor.py prueba --carpeta "D:\Usuario\Documents\Editor IA"`. Esperado: `exportados/prueba_editor.mp4` y la línea `modelo large-v3-turbo · cuda`.
- [ ] **Step 4:** Clip sintético en `trabajo/`, con un plan aprobado que lleva un efecto (`moody`) y una animación (`tipografia-cinetica`). Pasar `montar.py` sobre él. Esperado: `_v1.mp4` de 1080×1920 a 30 fps según `ffprobe`.
- [ ] **Step 5:** `python -m pytest experimentos/editor-video/tests -q`. Esperado: todo en verde.
- [ ] **Step 6: Commit** `✅ test(editor-video): prueba de punta a punta en la carpeta real`.
- [ ] **Step 7:** Entregar a Damián el comando para la terminal nueva (`cd "D:\Usuario\Documents\Editor IA"; claude`) y las 3 frases: «aprende mi estilo», «edita el último vídeo de brutos» y «corrige: …».
