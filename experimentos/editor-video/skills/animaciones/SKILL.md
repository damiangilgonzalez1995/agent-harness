---
name: animaciones
description: Rótulos y entradas animadas para poner encima de un reel (tipografía cinética, terminal, interfaz, rejilla de puntos, mapa con ruta, papel recortado, plano técnico, isométrico, neón y pixel art), hechos con HyperFrames. Úsala cuando la persona pida un rótulo, un titular animado, una entrada, "pon el gancho en grande" o un estilo concreto, o al elegir el campo animacion del plan de editar-clip.
---

# Animaciones: 10 estilos de rótulo

Cada estilo es una capa de 1080×1920 con fondo transparente, de 2,5 s, que ocupa el **tercio superior** y deja
libre la cara y la zona de subtítulos. Salen de los estilos del globo de its-applied-ai y de la guía de
toolandtea (en `fuentes/`), reducidos a un rótulo sobre una persona hablando.

## Cómo se usan
En el plan de `editar-clip`, en el tramo donde debe salir:
`"animacion": {"estilo": "<carpeta>", "texto": "1-4 palabras"}` (opcional `"duracion": 2.5`).
`montar.py` mueve el tramo si hubo cortes, monta todas las capas en una composición HyperFrames sobre el clip
y devuelve el audio. No hay que tocar HTML.

Para ver un estilo suelto: copia `gsap.min.js` (de `<hyperframes de rutas.json>/node_modules/gsap/dist/`) a la
carpeta de la plantilla y renderiza desde allí con
`<node> <hyperframes>/node_modules/hyperframes/bin/hyperframes.mjs render -o prueba.mp4` (con `HYPERFRAMES_NO_TELEMETRY=1`).

## Los estilos
| `estilo` | Cómo se ve | Cuándo | Ejemplo para el plan |
|---|---|---|---|
| `tipografia-cinetica` | Palabras enormes que entran a golpe y se estiran; la más larga en amarillo | Gancho, frase clave | `{"estilo": "tipografia-cinetica", "texto": "3 TRUCOS"}` |
| `terminal` | Ventana de terminal que se escribe sola y acaba en «✓ hecho» | Herramientas, IA, órdenes | `{"estilo": "terminal", "texto": "edita mi reel"}` |
| `interfaz` | Tarjeta de app; un cursor pulsa el botón y pasa a «✓ Listo» | Un paso, una función | `{"estilo": "interfaz", "texto": "Quitar silencios"}` |
| `rejilla-puntos` | 50 puntos; se rellenan tantos como el % del principio del texto | Un dato o porcentaje | `{"estilo": "rejilla-puntos", "texto": "37% aún edita a mano"}` |
| `mapa-ruta` | Mapa crema con ruta que se dibuja y marcador que llega | Viajes, «de A a B» (estilizado, no geográfico) | `{"estilo": "mapa-ruta", "texto": "Madrid → Lisboa"}` |
| `papel-recortado` | Tres cartulinas con bordes cortados a mano que entran a saltos | Pasos, tono cercano | `{"estilo": "papel-recortado", "texto": "Paso 1"}` |
| `plano-tecnico` | Lámina azul con rejilla, trazos que se dibujan y cajetín | Método, cómo funciona algo | `{"estilo": "plano-tecnico", "texto": "EL MÉTODO"}` |
| `isometrico` | Bloque 3D que cae y rebota con el texto encima | Niveles, fases, bloques | `{"estilo": "isometrico", "texto": "NIVEL 2"}` |
| `neon` | Letrero de neón rosa y cian que parpadea al encenderse | Noche, ambiente, avisos | `{"estilo": "neon", "texto": "ABIERTO"}` |
| `pixel-art` | Cartel de 16 bits, sin suavizado, que cae a saltos | Juegos, humor, retro | `{"estilo": "pixel-art", "texto": "GAME OVER"}` |

## Reglas
- Una animación cada 5-10 s como mucho; el gancho es el mejor sitio para la primera.
- Texto corto (1-4 palabras; `rejilla-puntos` admite una frase corta). Mayúsculas si su estilo las usa.
- Elige estilos que encajen con `referencias/mi-estilo.md`; mejor 1-2 estilos por reel que mezclar muchos.
- Si un efecto de `efectos` ya pone algo en la parte de arriba en ese tramo, no pongas también una animación.

## Añadir un estilo
Carpeta nueva en `plantillas/<nombre>/` con `anim.js` (define `window.ANIM["<nombre>"] = function (tl, capa, t0, texto)`,
construye su HTML dentro de `capa` y añade sus tweens a `tl` a partir de `t0`, sin cargar nada de internet) e
`index.html` (copia de otra plantilla con el nombre cambiado).
