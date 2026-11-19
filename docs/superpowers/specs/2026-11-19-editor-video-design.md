# Editor de vídeo con Claude: set de skills experimental

Fecha: 2026-11-19 · Estado: borrador para aprobar · Uso: personal (no se publica en el catálogo)

## Intención

Damián quiere editar sus propios vídeos hablando con Claude Code. Ha reunido cinco recursos
(guía de Vibha, `claude-video-effects`, `becario-editor`, prompts del globo de its-applied-ai y
guía de estilos de toolandtea) y quiere **una mezcla propia de todos ellos** como set de skills,
probarla en una terminal aparte con un vídeo real y ver el resultado. Tampoco se ha leído los
recursos, así que el set tiene que **explicar el proceso** además de hacerlo.

Decisión suya: se apuesta por lo nuevo. De las skills del catálogo solo entra lo que ayude de
verdad; lo demás se descarta.

## Objetivos

1. Un set de skills en español que, desde una carpeta de trabajo, instale las herramientas,
   aprenda su estilo de 3-5 reels de referencia y edite un clip: quitar silencios, subtítulos con
   su estilo, efectos que siguen la cara y animaciones de entrada/rótulos.
2. Flujo con aprobación: Claude propone un **storyboard** (guion visual por tramos) y no
   renderiza hasta que Damián lo aprueba. Cada corrección produce una versión nueva (`_v2`, `_v3`).
3. Un documento `COMO-FUNCIONA.md` que explique en lenguaje llano qué hace cada herramienta y cada paso.
4. Prueba real: un clip suyo sale como MP4 editado.

## No-objetivos

- Publicarlo en el catálogo de npm ni adaptarlo a sus reglas de licencia/frontmatter.
- Efectos de sonido o música (la versión gratuita de Vibha no los trae).
- Soporte de Remotion; probar en Mac/Linux (se usa en Windows 11).
- Comparar formalmente contra las skills actuales.

## Anti-objetivos (fallaría aunque funcione)

- Ensuciar `~/.claude/skills` o la instalación global: el set vive en la carpeta de trabajo.
- Renderizar sin aprobación del storyboard o sobrescribir el original.
- Subir vídeo o audio a internet (todo local; Whisper local).
- Ejecutar código de terceros sin haberlo leído.

## Restricciones

- Windows 11, PowerShell y Git Bash disponibles. Plan Claude Pro/Max ya pagado: coste extra 0.
- Herramientas gratuitas: FFmpeg, faster-whisper, Node 22+, HyperFrames (Apache 2.0), Python 3.12.
- Licencias: `claude-video-effects` es MIT (se copia con su LICENSE y NOTICE de modelos);
  `becario-editor` permite usar y modificar; la guía de Vibha, el globo y toolandtea no tienen
  licencia: al ser uso personal se toman como base, reescritos en español.

## Enfoques considerados

| Enfoque | Qué es | Resultado |
|---|---|---|
| A · Set de skills pequeñas | Varias skills con una responsabilidad cada una, y una de entrada que orquesta | **Elegido**: se ve qué pieza funciona y cada una pesa poco en contexto |
| B · Una skill monstruo | Todo en un único SKILL.md | Descartado: mucho contexto y no se aísla qué falla |
| C · Originales tal cual | Instalar becario + efectos sin mezclar | Descartado: no es su mezcla |

Damián eligió ir a tope con lo nuevo (A), reaprovechando de lo existente solo lo útil.

## Diseño

### Dónde vive

- Rama `exp/editor-video` creada desde `main`.
- Código del set en `experimentos/editor-video/` (fuera de `skills/`, así que npm no lo publica:
  `package.json#files` solo incluye `scripts`, `targets`, `schema`, `skills` y `manifest.json`).
- Carpeta de trabajo para la prueba fuera del repo: `D:\Usuario\Documents\Editor IA\` con
  `brutos/`, `referencias/`, `exportados/`, `CLAUDE.md` y `.claude/skills/` (copia del set). Se
  abre una terminal nueva en esa carpeta y `claude` carga las skills del proyecto.
- Herramientas en `%USERPROFILE%\.editor-video\` (Node portable, FFmpeg, venv de Python,
  HyperFrames, modelo de Whisper). Se quita todo borrando esa carpeta.

### Las skills del set

| Skill | Hace | Sale de |
|---|---|---|
| `editor-video` | Entrada: explica el proceso y enruta a las demás según lo que se pida | Nueva + `SKILL.md` de becario |
| `preparar-editor` | Comprueba e instala herramientas (un solo permiso), crea la carpeta de trabajo y hace una prueba de 9 s | `preparar.ps1`/`.sh` + `editor.py` de becario; HyperFrames **sin** sus skills globales (`-SinSkills` por defecto) |
| `mi-estilo` | Analiza 3-5 referencias (medidas + hoja de miniaturas) y escribe `referencias/mi-estilo.md` y `.json` («inspírate, no copies») | Prompt 2 de becario + paso 5 de Vibha; sustituye la skill «Watch» de terceros, que no se ha revisado |
| `editar-clip` | Transcribe con Whisper, edita desde el texto, genera un storyboard HTML (una fila por tramo: texto, corte, subtítulo, efecto, miniatura), espera aprobación, renderiza, versiona y acepta correcciones habladas en un solo mensaje | Prompts 3-4 de becario + pasos 6-7 de Vibha + reglas del gancho y hoja de cortes de `video-shorts` |
| `efectos` | Los 51 efectos con seguimiento facial, en español y con rutas de Windows | `claude-video-effects` (MIT, commit `60840ac`), copiado con LICENSE |
| `animaciones` | Entradas, rótulos y transiciones con HyperFrames en 10 estilos (papel recortado, plano técnico, isométrico, neón, tipografía cinética…) para meterlos en el montaje | Reescritura de los estilos del globo y de toolandtea como plantillas HyperFrames |

De lo existente: entra `video-shorts` (reglas del gancho y hoja de cortes, reescritas dentro de
`editar-clip`). Fuera: `remotion-video` (otro motor) y `ai-media` (genera con IA, no edita grabaciones).

### Flujo de una edición

1. Clip en `brutos/` → Whisper → transcripción con tiempos por palabra.
2. Claude propone cortes (silencios, muletillas, tomas repetidas), gancho, subtítulos, efectos y
   animaciones → `storyboard.html` en `exportados/<clip>/`.
3. Damián lo revisa y corrige hablando → se actualiza el storyboard.
4. Aprobado → FFmpeg corta → efectos → HyperFrames pone subtítulos y animaciones → MP4 a -14 LUFS.
5. Correcciones posteriores → `_v2`, `_v3`, sin tocar el original.

### Seguridad

- Los scripts de becario y de efectos se leen antes de copiarlos al repo (becario ya está revisado:
  descargas oficiales con sha256, nada ofuscado).
- Telemetría de HyperFrames desactivada (`HYPERFRAMES_NO_TELEMETRY=1`).

## Criterio de éxito

Con un clip real de Damián: el storyboard sale antes de renderizar, y el MP4 final tiene los silencios
quitados, subtítulos con su estilo y al menos un efecto y una animación, sin tocar el original.
Además, `COMO-FUNCIONA.md` le permite entender cada paso sin leer los recursos originales.

## Decisiones tomadas tras la revisión (decididas por Claude, Damián puede corregirlas)

- **Fuentes guardadas en el repo.** El primer paso de la construcción descarga y guarda en
  `experimentos/editor-video/fuentes/` la guía de Vibha (pasos y prompts), la página del globo
  (10 prompts) y el paquete `animation-style-prompts.md` de toolandtea (sin el `mcp_token` del
  enlace original). Becario y efectos ya están extraídos. Ninguna skill se escribe sin su fuente.
- **Los 10 estilos de `animaciones`**, elegidos porque sirven como rótulo o entrada sobre un vídeo
  de alguien hablando: tipografía cinética, terminal, interfaz (UI), rejilla de puntos (datos),
  mapa con ruta, papel recortado, plano técnico, isométrico, neón y pixel art. Se descartan los que
  piden una escena completa (globo 3D, plastilina, acuarela, tinta, mosaico, transformación líquida).
- **Instalación: se reutiliza lo que ya hay.** El equipo tiene FFmpeg 8.0 (gyan.dev), Node 26 y
  Python 3.12.5. No se usa winget. Lo que falte (venv de Python, HyperFrames y su navegador,
  modelos) va en portable a `%USERPROFILE%\.editor-video\`.
- **Whisper en GPU.** El equipo tiene una RTX 3060 con 12 GB. Se usa `large-v3-turbo` en CUDA
  (float16), con las librerías CUDA instaladas por pip dentro del venv, para tener buenos tiempos
  por palabra en español. Si CUDA falla, pasa a `small` en CPU (int8).
- **Formato (lo dijo Damián): reels verticales cortos.** Valores por defecto: 9:16, 1080×1920,
  30 fps, 15-90 s. Un único render del clip completo, sin trocear ni previsualizaciones aparte
  (el storyboard ya hace de previsualización). Horizontal solo si se pide.
- **Sin descargas de terceros no oficiales.** Se quita la segunda vía de becario que baja el modelo
  desde paquetes npm de terceros (`@skillninja/...`). Solo se usa Hugging Face.

## Queda en manos de quien lo construya

- Estructura interna de cada skill (referencias, scripts) y cómo se reparte `editor.py`.
- Formato exacto del storyboard HTML.
- Cómo se copia el set a la carpeta de trabajo (script de sincronización o copia manual).
- Adaptar `setup.sh` de efectos a PowerShell o reutilizar el venv de `preparar-editor`.
