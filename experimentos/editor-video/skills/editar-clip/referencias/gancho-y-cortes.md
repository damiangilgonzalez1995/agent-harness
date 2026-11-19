# El gancho y la hoja de cortes (para un clip ya grabado)

Reescrito de la skill `video-shorts` del catálogo (secciones del gancho, la hoja de decisiones de edición y
subtítulos). Las cifras son de proveedores del sector (OpusClip y similares, 2026): tómalas como orden de
magnitud, no como dato exacto. La dirección es clara: **el gancho lo es todo**.

## El gancho (primeros 3 segundos)
Cerca de la mitad de quien abandona lo hace en los 3 primeros segundos. En un clip ya grabado el gancho se
**elige y se recorta**, no se reescribe:

- **Reflejo: corta el arranque.** Los primeros segundos casi siempre son saludo o carraspeo («hola, hoy os
  quiero contar…»). Empieza en la frase más fuerte, aunque esté a mitad del clip (puedes moverla con cortes).
- **Texto del gancho en pantalla: 4-7 palabras**, alto contraste, legible en menos de un segundo sin sonido.
  Va en el campo `gancho` del plan y, si encaja, como `animacion` del primer tramo.
- Seis patrones para elegir el texto según lo que diga el clip:

| Patrón | Cuándo |
|---|---|
| Promesa o resultado | Hay un resultado concreto («cómo edito en la mitad de tiempo») |
| Pregunta | Quien mira ha sentido el problema («¿por qué tus reels mueren en el segundo 3?») |
| Ruptura | Hay que frenar el scroll («deja de publicar a las 9») |
| Contra la corriente | Hay una opinión defendible («los subtítulos no son opcionales») |
| En plena acción | Se puede empezar por el final o el resultado |
| Lo que está en juego | No saberlo cuesta algo («este error te hunde el alcance») |

Malo → bueno: «Hola, hoy quiero hablar de edición» → «Tu edición pierde gente en el segundo 3».
Si pide variantes, da 5 ganchos de patrones **distintos**.

## La hoja de cortes (lo que va en el plan)
- **Ritmo: un cambio visual cada 2-4 s.** Ningún tramo estático más de 5 s: córtalo, ponle zoom (`lean-in`,
  `slow-push`), un rótulo o un efecto.
- **Microcortes (0,4-1,2 s)** en los 2-3 primeros planos para despertar a quien hace scroll.
- **Pausas muertas por debajo de ~250 ms.** El quitado de silencios deja 0,12 s de aire a cada lado; si
  quedan pausas largas entre frases, añádelas como `cortes_extra`.
- **Primer fotograma**: el más llamativo (cara a cámara a mitad de frase). Es la miniatura en movimiento.
- **Final en bucle**: que el último plano enlace con el primero (mismo encuadre o la frase que cierra el
  círculo). El bucle es la llamada a la acción; nada de «gracias por ver».
- Cortes extra típicos: muletillas («eh», «o sea», «bueno»), frases repetidas (quédate con la última toma),
  frases a medias.

## Subtítulos y zonas seguras
- Grandes, de alto contraste, con borde o caja; legibles al sol en un móvil.
- **4-7 palabras por línea y al menos ~2 s en pantalla.** Puestos durante todo el vídeo, no solo en el gancho.
- **Dentro de las zonas seguras**: la interfaz de Instagram/TikTok tapa arriba, abajo y la columna derecha.
  Deja libre ~15 % arriba, ~20 % abajo y ~12 % a la derecha. Nada encima de la cara.
- Los rótulos de `animaciones` van en el tercio superior; los subtítulos, abajo (por encima del 20 %).
