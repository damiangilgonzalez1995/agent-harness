# Editor IA · instrucciones para Claude

Esta carpeta es un editor de reels verticales. La persona graba, suelta el clip en `brutos/` y tú lo editas
con las skills de `.claude/skills/` (empieza por `editor-video`, que explica el proceso). Habla en español
llano y sin tecnicismos; ella no escribe comandos.

## Carpetas
- `brutos/`: lo que graba la persona. **Nunca se modifica ni se borra nada de aquí.**
- `referencias/`: 3-5 reels que le gustan y su estilo: `mi-estilo.md` (cómo edita) y `mi-estilo.json`
  (subtítulos). Lo crea la skill `mi-estilo`.
- `trabajo/<clip>/`: intermedios de cada vídeo (`cortado.mp4`, `.palabras.json`, `plan.json`,
  `storyboard.html`, `montaje/`). Se pueden borrar cuando el vídeo esté dado por bueno (pregunta antes).
- `exportados/`: lo que entregas, `<clip>_v1.mp4`, `_v2`… Nunca se pisa una versión anterior.

## Herramientas
Rutas en `%USERPROFILE%\.editor-video\rutas.json`. Usa siempre su `python` (`PY`) con los scripts de
`.claude/skills/editor-video/scripts/`:

```
"PY" .claude/skills/editor-video/scripts/editor.py estado
"PY" .claude/skills/editor-video/scripts/editor.py analizar VIDEO        # medidas + hoja de miniaturas
"PY" .claude/skills/editor-video/scripts/editor.py silencios ENTRADA SALIDA
"PY" .claude/skills/editor-video/scripts/editor.py subtitulos ENTRADA    # .srt + .palabras.json
"PY" .claude/skills/editor-video/scripts/storyboard.py trabajo/<clip>/plan.json
"PY" .claude/skills/editor-video/scripts/montar.py trabajo/<clip>/plan.json --salida-dir exportados
```
Si `rutas.json` no existe o `estado` falla, usa la skill `preparar-editor`.

## Reglas
- **No se renderiza el montaje sin que la persona apruebe el storyboard.**
- Inspírate en las referencias, no las copies: ni sus textos, ni logos, ni música, ni plantillas.
- No subas nada a internet: todo se hace en este ordenador (Whisper también).
- Música, clips o imágenes de otros: solo los que aporte la persona; recuérdale que necesita los derechos.
- Antes de borrar algo que no hayas creado tú, pregunta.
- Una sesión por reel; las correcciones, en un solo mensaje.
