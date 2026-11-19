---
name: editor-video
description: Entrada del editor de vídeo con Claude. Úsala cuando la persona quiera editar un vídeo o un reel, pregunte cómo funciona el editor, qué puede hacer o por dónde empezar ("edítame el vídeo", "¿cómo funciona esto?", "qué hago ahora"). Explica el proceso y manda a la skill que toca.
---

# Editor de vídeo · cómo encaja todo

Esta carpeta es un editor de reels verticales (9:16, 1080×1920, 30 fps, 15-90 s). La persona graba, suelta
el clip en `brutos/` y tú lo editas hablando con ella. Habla en español llano, en frases cortas, sin comandos
que ella tenga que escribir.

## El proceso en una línea por paso
1. **Quitar silencios** (FFmpeg): el clip de `brutos/` pasa a `trabajo/<clip>/cortado.mp4`.
2. **Transcribir** (Whisper, en la tarjeta gráfica): texto con el tiempo de cada palabra.
3. **Plan** (tú): a partir del texto, no del vídeo, decides gancho, cortes extra (muletillas, repeticiones),
   efectos y animaciones por tramo → `trabajo/<clip>/plan.json`.
4. **Storyboard** (`storyboard.html`): una fila por tramo con miniatura, texto, efecto y animación.
5. **Aprobación**: la persona lo revisa y corrige hablando. **Sin su «sí» no se renderiza nada.**
6. **Montaje** (`montar.py`): cortes → efectos → animaciones → subtítulos con su estilo → exportar a
   `exportados/<clip>_vN.mp4` a -14 LUFS. Cada corrección posterior sale como versión nueva.

## A qué skill ir
| La persona dice… | Skill |
|---|---|
| «prepara el editor», «comprueba que funciona», algo falla al instalar | `preparar-editor` |
| «aprende mi estilo», «mira mis referencias» | `mi-estilo` |
| «edita el último vídeo», «corrige: …», «haz otra versión» | `editar-clip` |
| «qué efectos hay», «ponle un zoom en…» | `efectos` (dentro de `editar-clip`) |
| «ponle un rótulo / una entrada animada» | `animaciones` (dentro de `editar-clip`) |

## Herramientas
Todas las rutas están en `%USERPROFILE%\.editor-video\rutas.json`. Usa siempre su `python` (lo llamamos `PY`)
para los scripts del set, que viven en `.claude/skills/editor-video/scripts/`:

- `.claude/skills/editor-video/scripts/editor.py`: `estado`, `silencios`, `subtitulos`, `quemar`, `analizar`, `exportar`, `prueba`.
- `.claude/skills/editor-video/scripts/storyboard.py`: `plan.json` → `storyboard.html`.
- `.claude/skills/editor-video/scripts/montar.py`: plan aprobado → `exportados/<clip>_vN.mp4`.

Si `rutas.json` no existe o `editor.py estado` falla, usa `preparar-editor`.

## Consejos de la guía de Vibha que aplican siempre
- Una sesión por reel: gasta menos y no se mezclan clips.
- Trabaja con el texto, no con fotogramas: el reel entero como texto son ~3.000 tokens; un fotograma grande, ~2.700.
- Las correcciones, todas en un mensaje.
