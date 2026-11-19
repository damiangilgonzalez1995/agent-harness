---
name: editar-clip
description: Edita un clip de brutos/ como reel vertical - quita silencios, transcribe con Whisper, propone un storyboard con gancho, cortes, subtítulos, efectos y animaciones, espera aprobación y monta la versión final. Úsala cuando la persona diga "edita el último vídeo", "edítame este vídeo", "corrige: …", "haz otra versión" o "aprobado".
---

# Editar un clip

`PY` es el `python` de `%USERPROFILE%\.editor-video\rutas.json`. `S` es `.claude/skills/editor-video/scripts`.
Trabaja **desde el texto, no desde el vídeo**: mira como mucho 2-3 miniaturas pequeñas.

> **Regla dura:** nunca ejecutes `montar.py` hasta que la persona apruebe el storyboard con un «sí»,
> «aprobado», «adelante» o similar. Entonces, y solo entonces, pon `"aprobado": true` en el plan.

## 1. El clip
El último vídeo de `brutos/` (por fecha), o el que diga. `NOMBRE` = su nombre sin extensión; `T` =
`trabajo/NOMBRE`. `brutos/` nunca se toca. Si el clip no es vertical, avisa: sale en 1080×1920 con bandas.

## 2. Silencios y transcripción
```
"PY" "S/editor.py" silencios "brutos/<clip>" "T/cortado.mp4"
"PY" "S/editor.py" subtitulos "T/cortado.mp4"
```
Deja `T/cortado.srt` y `T/cortado.palabras.json` (`[{"p","ini","fin"}]`). Lee el `.palabras.json` y
**corrige en él** nombres propios y palabras mal oídas (el montaje usa este archivo para los subtítulos).

## 3. El plan (`T/plan.json`)
Lee `referencias/mi-estilo.md` si existe (si no, estilo limpio y sugiérele una vez «aprende mi estilo») y
`.claude/skills/editar-clip/referencias/gancho-y-cortes.md`. Tiempos en segundos sobre `cortado.mp4`:

```json
{"clip": "cortado.mp4", "gancho": "texto del gancho en pantalla (4-7 palabras)",
 "cortes_extra": [{"ini": 4.2, "fin": 5.1, "motivo": "muletilla «o sea»"}],
 "tramos": [{"ini": 0.0, "fin": 3.0, "texto": "lo que dice",
             "efecto": {"fx": "lean-in", "opts": {"zoom": 1.4}},
             "animacion": {"estilo": "tipografia-cinetica", "texto": "3 TRUCOS"}}],
 "aprobado": false}
```
- Un tramo por idea o frase (2-4 s). `efecto` y `animacion` son opcionales: pocos y con intención.
- `fx`: un nombre de la tabla de `.claude/skills/efectos/SKILL.md` (en inglés, tal cual) y sus opciones en `opts`.
- `estilo`: una carpeta de `.claude/skills/animaciones/plantillas/`; el texto, corto (1-4 palabras).
- Cortes extra: muletillas, tomas repetidas, frases a medias. Nunca cortes dentro de una palabra.

## 4. Storyboard
`"PY" "S/storyboard.py" "T/plan.json"` → `T/storyboard.html`. Dale la ruta completa para abrirlo y resume en
4-6 líneas: duración final, gancho, cortes, efectos y animaciones. Pregunta si lo aprueba o qué cambia.

## 5. Correcciones (antes o después del render)
Pídele todas las notas en un solo mensaje. Aplícalas al plan (o al `.palabras.json` si son de texto),
pon `"aprobado": false`, regenera el storyboard y espera otra vez el «sí». Una corrección vale para este vídeo;
solo si dice «para todos», cámbiala en `referencias/mi-estilo.md`/`.json`.

## 6. Montaje (solo con el «sí»)
```
"PY" "S/montar.py" "T/plan.json" --salida-dir exportados
```
Puede tardar varios minutos: lánzalo con el tiempo máximo de espera o en segundo plano. Sale una versión nueva
cada vez (`exportados/NOMBRE_v1.mp4`, `_v2`…); nunca pisa una anterior. Si falla, lee el mensaje y
`.claude/skills/preparar-editor/referencias/problemas.md`.

## 7. Entrega
En pocas líneas: ruta del MP4, duración, qué has decidido tú (para que pueda corregirlo) y que lo vea antes de
publicarlo. Si le encanta el resultado, propón apuntar lo aprendido en `referencias/mi-estilo.md`.
