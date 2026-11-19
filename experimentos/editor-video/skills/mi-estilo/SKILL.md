---
name: mi-estilo
description: Aprende el estilo de edición de la persona a partir de 3-5 reels de referencia y lo guarda en referencias/mi-estilo.md y mi-estilo.json. Úsala cuando diga "aprende mi estilo", "mira mis referencias", "quiero que edites como estos vídeos" o quiera cambiar su estilo para todos los vídeos.
---

# Aprender el estilo

Es el paso más caro en tokens: se hace una vez y se guarda. Trabaja con medidas y hojas de miniaturas, no
con fotogramas sueltos a tamaño completo.

## 1. Las referencias
Mira qué vídeos hay en `referencias/` de la carpeta de trabajo. Hacen falta 3-5. Si hay menos, pídele que
añada más (vale guardar el vídeo; los enlaces de Instagram a menudo no se abren). Si hay más de 5, usa los 5
más recientes y dilo.

## 2. Medir cada uno
`"PY" ".claude/skills/editor-video/scripts/editor.py" analizar "referencias/<vídeo>"`

Da duración, tamaño, cambios de plano por minuto, plano medio en segundos y volumen, y deja una hoja de
miniaturas (4×3) en `trabajo/`. Mira **la hoja**, no cada fotograma. Si un vídeo tiene voz, puedes sacar su
texto con `editor.py subtitulos` para ver cómo arranca.

## 3. Qué apuntar (de la guía de Vibha y de becario)
- **Los primeros 3 segundos**: qué pasa, qué texto aparece, cómo se engancha.
- **Ritmo**: cada cuánto cambia el plano, cortes en seco (jump cuts), pausas.
- **Zooms y movimientos de cámara**: cuándo y cuánto.
- **Subtítulos**: tamaño, color, borde, posición, palabras por línea, mayúsculas.
- **Textos y gráficos**: rótulos, emojis, flechas, entradas animadas.
- **Color**: cálido, frío, contrastado, blanco y negro.
- **Sonido**: música, efectos de sonido (el set aún no los añade: apúntalo igual).
- **Cómo terminan**: bucle, llamada a la acción, corte seco.

Inspírate, **no copies**: ni sus textos, ni logos, ni música, ni plantillas. Busca lo que tienen en común.

## 4. Guardar
- `referencias/mi-estilo.md`: reglas cortas que puedas seguir al editar (10-20 líneas), incluidos qué efectos
  de la skill `efectos` y qué estilos de la skill `animaciones` encajan con su estilo.
- `referencias/mi-estilo.json`, con este formato (tamaños en puntos sobre 288 de alto: 18 ≈ 120 px en 1920):

```
{"subtitulos": {"fuente": "Arial", "tamano": 18, "color": "#FFFFFF", "borde": "#000000",
                "grosor_borde": 2, "negrita": true, "margen_abajo": 60,
                "palabras": 4, "mayusculas": false}}
```

## 5. Cerrar
Enséñale un resumen de 5 líneas y pregúntale qué cambiaría. Aplica sus cambios a los dos archivos.
