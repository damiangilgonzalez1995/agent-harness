---
name: preparar-editor
description: Instala y comprueba las herramientas del editor de vídeo (FFmpeg, Whisper en la GPU, librerías de efectos y HyperFrames) y hace una prueba de 9 segundos. Úsala cuando la persona diga "prepara el editor", "comprueba el editor", "instala lo que falte" o cuando una orden del editor falle por algo que no está instalado.
---

# Preparar el editor

Habla en frases cortas y sin tecnicismos; la persona no escribe comandos. `SKILL_DIR` es la carpeta de esta
skill (`.claude/skills/preparar-editor`). No escribas nada dentro: las herramientas van a
`%USERPROFILE%\.editor-video` (o a `EDITOR_VIDEO_HOME`) y la carpeta de trabajo es la de la sesión.

## 0. Dónde estás
Tiene que ser una sesión local en Windows, abierta en la carpeta de trabajo (la que tiene `brutos/`,
`referencias/` y `exportados/`). Si no lo es, explícalo en dos líneas y para.

## 1. Comprueba qué falta
`powershell -NoProfile -ExecutionPolicy Bypass -File "SKILL_DIR\scripts\preparar.ps1" comprobar`

Script: `scripts/preparar.ps1`. Reutiliza el Node (≥22), el FFmpeg y el Python (3.10-3.13) del PATH.

## 2. Pide permiso una sola vez
En 3-5 líneas: qué falta y cuánto ocupa, y un único «sí». Tamaños: Whisper y librerías de efectos ~600 MB;
con tarjeta NVIDIA, unos 1,5 GB más de librerías CUDA; HyperFrames ~130 MB más su navegador (~150 MB); el
modelo de voz se baja en la prueba (large-v3-turbo ~1,6 GB con GPU, small ~240 MB sin ella). Todo queda en
`%USERPROFILE%\.editor-video` y se quita borrando esa carpeta. Si ya dio permiso, no vuelvas a preguntar.

## 3. Instala
`powershell -NoProfile -ExecutionPolicy Bypass -File "SKILL_DIR\scripts\preparar.ps1" instalar`

Puede tardar 5-15 minutos: lánzalo con el tiempo máximo de espera o en segundo plano. Si se corta, repite la
misma orden (salta lo hecho). Las skills globales de HyperFrames **no** se instalan (solo con `-ConSkills`, y
solo si la persona lo pide). Si algo falla, lee `referencias/problemas.md` antes de improvisar.

Al terminar existe `rutas.json` con el `python` del editor (`PY`).

## 4. Prueba corta
`"PY" ".claude/skills/editor-video/scripts/editor.py" prueba --carpeta "<carpeta de trabajo>"`

Monta un clip de 9 s con la voz de `ejemplo/voz_prueba.ogg`, quita silencios, transcribe (debe decir
`Whisper large-v3-turbo · cuda` si hay GPU), quema subtítulos, renderiza una entrada con HyperFrames y deja
`exportados/prueba_editor.mp4`. Si sale «CON FALLOS», arregla con `referencias/problemas.md` y repite.

## 5. Cierra
En 4-5 líneas: qué hay instalado, dónde está el vídeo de prueba y los siguientes pasos:
1. Poner 3-5 reels que le gusten en `referencias/` y decir «aprende mi estilo».
2. Grabar, soltar el clip en `brutos/` y decir «edita el último vídeo de brutos».
