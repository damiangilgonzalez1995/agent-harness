---
name: nano-banana
description: "Use when an image must be generated, split into depth layers (a background plus transparent cutouts) or recolored with Nano Banana 3 through scripts/nb3.mjs and a GEMINI_API_KEY in .env. NOT picking models or gluing audio and video (that is `ai-media`), NOT Replicate (that is `replicate-images`), NOT fal endpoints (that is `fal`)."
tags: [images, nano-banana, gemini, layers, recolor, image-generation]
recommends: [web-capas-parallax, presentaciones-web, replicate-images, ai-media]
profiles: [ui, full]
origin: damiangil
---

# Nano Banana 3 con nb3.mjs

Genera imágenes, las separa en capas y cambia una parte (color, material, fondo) con Nano Banana 3 de Google. Todo pasa por `scripts/nb3.mjs`, que está en la carpeta de esta skill (la ruta base aparece al cargarla). Se llama con `node "<carpeta de la skill>/scripts/nb3.mjs" …` desde la carpeta del proyecto. Solo necesita Node 18 o superior; no instala nada.

Comprobados el 2026-12-21 contra la documentación de Gemini: modelo `gemini-nano-banana-3`, `POST https://generativelanguage.googleapis.com/v1beta/interactions`, clave en la cabecera `x-goog-api-key` y `Api-Revision: 2026-05-20`. Si Google cambia el modelo o la revisión, se cambian las constantes `MODEL` y `API_REVISION` de `nb3.mjs` y nada más.

## La clave

`nb3.mjs` busca `GEMINI_API_KEY` en la variable de entorno y, si no está, en un `.env` de la carpeta actual o de las de arriba hasta la raíz del repo. Nunca imprime la clave ni la escribe en ningún fichero, ni siquiera dentro de un mensaje de error.

- **No la pidas por el chat ni la leas.** Si falta, el script sale con código 2 y lo dice; dile a la persona que la cree en https://aistudio.google.com/apikey, que active el saldo de prepago (Nano Banana 3 no tiene nivel gratis) y que la pegue ella misma en `.env` como `GEMINI_API_KEY=<su clave>`.
- `.env` tiene que estar en `.gitignore`. Compruébalo antes de la primera llamada y, si no está, propón añadirlo.
- Sin clave no se puede generar nada: dilo y sigue con lo que no la necesite. No inventes una imagen de relleno.

## Qué se envía a Google

El prompt y cualquier imagen de entrada (`layers`, `edit`) salen hacia Google. No mandes fotos de personas, documentos ni material de un cliente sin que la persona lo haya aceptado.

## Pasos

1. **Generar la foto** (una imagen):
   ```
   node <skill>/scripts/nb3.mjs gen "<prompt en inglés>" assets/<nombre>.png --ar 16:9 --size 2K
   ```
   Si se va a separar en capas, el prompt pide **separación de profundidad clara** (fondo, plano medio, sujeto, primer plano) y **espacio vacío para el titular**, sin texto ni logos. Cierre de ejemplo: `Clear depth separation between background, <sujeto> and foreground. Empty sky in the upper area for a headline. No text, no logos.`
   Hecho cuando el script imprime `ok →` y el PNG existe. Ábrelo y mira que sea lo que se pidió antes de seguir.

2. **Separar en capas** (devuelve N imágenes; tarda de 1 a 3 minutos):
   ```
   node <skill>/scripts/nb3.mjs layers assets/<nombre>.png assets/<nombre>-capas --n 4
   ```
   De 3 a 5 capas (`--n` admite de 2 a 8). `layer-0.png` es el fondo con el hueco rellenado; `layer-1..N` son recortes transparentes de atrás hacia delante, alineados al píxel. La proporción se toma de la imagen de entrada; `--ar` la fuerza.
   Hecho cuando has **abierto cada capa** y le has dicho a la persona qué contiene cada una. Si una capa trae a medias un objeto o deja un halo, repite la separación una vez con otro `--n` antes de seguir.

3. **Cambiar una parte** (opcional: variantes de color, otro fondo, otro material). Una llamada por variante; salen alineadas al píxel con la original:
   ```
   node <skill>/scripts/nb3.mjs edit assets/<nombre>-capas/layer-3.png "Recolor only the <objeto> to <color>. Keep exactly the same shape, position, size, angle, materials, lighting and shadows. Nothing else changes." assets/<nombre>-<color>.png --transparent
   ```
   Sin `--transparent` si la capa es el fondo (`layer-0`), por ejemplo para cambiar el cielo o el planeta. La salida siempre es PNG: el script rechaza cualquier otra extensión antes de llamar.

4. **Usarlo en una web**: convierte los PNG a WebP con la herramienta que ya tenga el proyecto. El montaje por capas, el movimiento y la accesibilidad son de `web-capas-parallax`. Para un selector de color, apila las variantes en el mismo sitio y cambia de una a otra con un fundido de opacidad. En un deck de `presentaciones-web`, las ilustraciones salen de `gen`.

## Coste

Se cobra por imagen devuelta; el script imprime el cálculo antes de llamar. Precio de lista (2026-12-21): 1K 0,0336 $, 2K 0,0504 $, 4K 0,113 $, 8K 0,3402 $. Una separación en 4 capas son 4 imágenes (unos 0,20 $ en 2K). Prueba en 1K y genera la buena en 2K. Antes de lanzar más de 10 llamadas, di a la persona cuánto costará.

## Códigos de salida y errores

| Código | Significa | Qué hacer |
| --- | --- | --- |
| 0 | Bien | Abre el resultado |
| 1 | Entrada mala (tamaño, proporción, `--n`, extensión, fichero que no existe) | Corrige y repite; no gastó nada |
| 2 | Falta `GEMINI_API_KEY` | Pasos de «La clave» |
| 3 | Error de la API o de la red | `HTTP 402`: sin saldo de prepago, que recargue la persona y no reintentes. `HTTP 429`: espera y repite una vez. Clave no válida: que revise el `.env`. Sin respuesta en 5 minutos: repite una vez |
| 4 | La respuesta no trae imagen | Repite con un prompt más concreto; no se escribe nada |
| 5 | No se pudo escribir el fichero | Revisa la ruta y los permisos |
