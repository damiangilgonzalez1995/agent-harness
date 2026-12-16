# Prototipo: montaje como una composición HyperFrames

Spike desechable. Un reel = UNA composición HyperFrames (HTML + GSAP grabado a vídeo) con el vídeo de Carmen,
los zooms de cámara, los recursos animados y los subtítulos de marca.

## Uso

```
python -X utf8 motor\componer.py PLAN.json [--desde S --hasta S] [--still t1,t2,...] [--sin-render]
```

- Python del venv: `C:\Users\Usuario\.editor-video\venv\Scripts\python.exe`.
- Todos los tiempos (plan, `--desde/--hasta`, `--still`) van en tiempo de `cortado.mp4`; el motor quita los
  `cortes` y los remapea al vídeo final.
- Salidas junto a `salida`: el mp4 final (audio a -14 LUFS), `<nombre>_comp\` (la composición: index.html, fonts,
  gsap, subs.js, rec-*.js, base.mp4), `cara.json` y los stills `<nombre>_t<seg>.png`.
- Un render de 20 s tarda ~22 s (≈1,1 s por segundo de vídeo).

## Plan (`ejemplo_plan.json`)

```json
{"clip": "…/cortado.mp4", "palabras": "…/cortado.palabras.json",
 "cortes": [{"ini": 12.4, "fin": 12.86}],
 "estilo": "A",
 "camara": [{"ini": 19.7, "fin": 21.3, "tipo": "golpe", "zoom": 1.2}],
 "recursos": [{"ini": 21.3, "fin": 27.5, "tipo": "placa-prueba", "opts": {"texto": "hola"}}],
 "fx": [{"ini": 28.3, "fin": 31.5, "fx": "backdrop-word", "opts": {"text": "ETIQUETAS"}}],
 "salida": "…/proto/prueba_A.mp4"}
```

- `camara.tipo`: `golpe` (salto seco a `zoom`, 1.2 por defecto) o `empuje` (1.0 → `zoom`, 1.12 por defecto,
  durante el tramo). Máximo 1.35. Escala con origen en el centro de la cara; la capa de subtítulos baja con la
  barbilla para no quedar encima de ella.
- `fx` (opcional): efectos de `skills\efectos\scripts\fx.py` (los «detrás de la cabeza»: backdrop-word,
  huge-strike, crayon-write…). Se aplican sobre base.mp4 ya cortado, antes de HyperFrames.

## `window.CARA`

La cara se detecta una vez (YuNet, 1 fotograma/s, mediana) y se guarda en `cara.json`. Todo en fracciones del
cuadro 1080×1920: `cx, cy` (centro), `arriba, abajo, izq, der` (caja de la cara), `barbilla`, `cabeza`
(coronilla aprox., pelo incluido). Para multiplicar: `y_px = CARA.barbilla * 1920`.

## Interfaz de recursos

Cada recurso es `recursos\<tipo>.js` y define:

```js
window.REC["<tipo>"] = function (tl, capa, t0, dur, opts, ctx) {
  // capa: div 1080×1920 vacío, solo para ti (overflow hidden)
  // tl:   timeline GSAP maestra (pausada); añade tus tweens en tiempos absolutos
  // t0, dur: segundos del vídeo final; entrada, vida y salida dentro de [t0, t0+dur]
  // opts: lo que venga en el plan; ctx = {cara: window.CARA, estilo: "A"|"B"}
  return { zona: "abajo" };   // "abajo" | "arriba" | "izquierda" | "derecha" | "pantalla"
};
```

Reglas:
- Construye el HTML dentro de `capa`; mete el CSS con un `<style id="css-<tipo>">` (una sola vez).
- Antes de `t0` el recurso tiene que estar invisible: usa `fromTo(..., {immediateRender: true})` o `tl.set`.
- Nada de `Math.random` sin semilla, `Date`, timers ni red: el render salta a fotogramas sueltos.
- Fuentes cargadas: Outfit, Source Serif 4 (+ itálica), Caveat, Anton, Fraunces (+ itálica). Paleta de marca, sin emojis.
- `zona` le dice a los subtítulos qué evitar en `[t0, t0+dur]`. «abajo» = de la barbilla al 87 % del alto;
  «arriba» = por encima de la cabeza; «pantalla» = ocupa todo (los subtítulos se ocultan).
- Ejemplo completo y corto: `recursos\placa-prueba.js`.

## Subtítulos (`subtitulos\subs.js`)

`window.SUBS(tl, capa, palabras, {estilo, apartar, cara, enfasis})`. El motor rellena `apartar` con lo que
devuelven los recursos.

- **A «editorial cálido»**: Outfit 650 68 px, berenjena sobre pastilla blanco roto, 2-4 palabras, palabra activa en
  remate #8E73A0, entrada opacity + y 12 px (power3.out, 0,18 s).
- **B «cercano con humor»**: Outfit 800 86 px, blanco roto con trazo berenjena, 2-3 palabras, palabra activa
  lavanda con pop 1→1,08 (back.out).
- Posición: borde superior ~30 px bajo la barbilla, centrado, ancho máx. 84 %. Si «abajo» está ocupado, sube por
  encima de la cabeza; si tampoco hay sitio, no sale.
- Cortes de golpe en signos y pausas > 0,3 s; una palabra suelta se une al golpe vecino salvo que esté en
  `enfasis`; se quita la puntuación final (salvo ¿? ¡!).
