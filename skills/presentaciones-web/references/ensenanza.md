# Guía de enseñanza: decks para clase

Para decks que explican (clase, taller, formación). Cada principio acaba en una instrucción sobre
Bolt Slides; lo que no se pueda aplicar a una diapositiva no está aquí. Qué se enseña y en qué orden
lo decide `course-builder`; que cale lo decide `course-storytelling`. Esta guía decide cómo se ve y
cómo avanza cada diapositiva. El movimiento (fondo y diagramas) está en
[fondos-y-diagramas.md](fondos-y-diagramas.md).

## Los siete principios

1. **Una idea por diapositiva y nada decorativo** (carga cognitiva, Sweller; coherencia, Mayer y
   Moreno). La memoria de trabajo es pequeña y lo decorativo la gasta.
   - Titular corto y un solo visual; cuerpo de 1 a 3 frases. Si hay dos ideas, son dos diapositivas.
   - Fuera `Marquee`, `Globe`, `TiltCard` y `BigNumber` si no explican la idea. El fondo animado es
     la excepción: se mide para que no compita con el texto.

2. **Ejemplo resuelto, luego completar, luego resolver solo** (efecto del ejemplo resuelto,
   Atkinson et al.; desvanecimiento, Renkl). Resolver sin haber visto un ejemplo resuelto sobrecarga
   al que empieza.
   - Tres diapositivas seguidas. 1: ejemplo completo en `CodeWindow` o `Steps`, con un `Build` por
     paso y el porqué de cada uno. 2: el mismo tipo de ejemplo con un hueco (`___`) y la respuesta en
     `<Build at={1}>`. 3: el ejercicio entero, sin solución a la vista.
   - Con alumnos que ya dominan el tema se salta al 2 o al 3 (efecto de inversión de la pericia,
     Kalyuga et al.): pregunta el nivel en el Paso 0.

3. **Texto pegado a su imagen** (codificación dual y contigüidad espacial, Mayer). Una etiqueta
   lejos de lo que nombra obliga a buscar y a retener.
   - Las etiquetas van dentro del diagrama, junto a cada pieza; nada de leyenda aparte.
   - Si el texto no cabe en el dibujo, `Split` con el texto al lado de su visual, no debajo ni en otra
     diapositiva.
   - Lo que el orador va a decir no se escribe en la diapositiva (redundancia, Mayer): va en `notes`.

4. **Segmentar y dar el ritmo al alumno** (segmentación, Mayer). Un proceso entero de golpe supera
   al que aprende; en trozos y a su ritmo, no.
   - Un `Build` por paso: un clic, una idea. Un proceso largo se parte en dos diapositivas de 3 a 5
     pasos.
   - `Section` cada 5 a 7 diapositivas, con un nombre que diga lo que se aprende en ese bloque.

5. **Señalizar lo que se explica ahora** (señalización, Mayer y Moreno). Sin pista, el alumno
   recorre toda la diapositiva buscando por dónde va el orador.
   - En un diagrama por pasos, el paso activo en `--fg` con `--glow` y los demás en `--fg-faint`:
     `FlujoIlumina` de [fondos-y-diagramas.md](fondos-y-diagramas.md) ya lo hace.
   - Un solo resaltado por diapositiva (`accent-text` en una palabra o un paso). Si todo brilla,
     nada brilla.

6. **Preguntar antes de responder** (práctica de recuperación, Roediger y Karpicke). Intentar
   recordar fija más que volver a leer.
   - Diapositiva-pregunta: `Slide center` con la pregunta como `.headline` y la respuesta en
     `<Build at={1}>`. Se da un momento para que contesten en voz alta o por escrito antes del clic.
   - Una pregunta al abrir sobre la clase anterior, 2 o 3 al cerrar cada bloque y una del primer
     bloque repetida al final (espaciada).
   - Las preguntas piden recordar o aplicar, no reconocer: «¿qué pasa si el servidor tarda?» y no
     «¿verdadero o falso?».

7. **Cerrar con un resumen y una tarea.** Sin tarea, lo aprendido no se practica.
   - Penúltima diapositiva: tres puntos, uno por bloque, en `Steps` o `Slide center`.
   - Última: una tarea concreta y pequeña que se hace sola, con su entregable. Contacto solo si lo
     da el usuario.

## Esqueleto de una clase de 30 minutos (16 a 20 diapositivas)

Portada → pregunta de arranque (6) → `Agenda` → bloque 1: concepto con diagrama `Build` (1, 4) →
pregunta (6) → bloque 2: ejemplo resuelto, con hueco y ejercicio (2) → pregunta (6) → resumen y
tarea (7). Con `Chat` o `CodeWindow` se enseña el prompt o la llamada reales y su respuesta, paso a
paso. `Pricing` y `Team` no aparecen en clase.

Una clase corta (12 a 16 diapositivas) va: portada con la misión → el problema, tal como se nota en
algo real → mapa de lo que viene → una diapositiva por herramienta o concepto, con una
diapositiva-pregunta cada 3 o 4 → repaso mezclado → la victoria (qué hacer mañana) → cierre con
recursos y chuleta.

## Clases para gente que no programa

Cuando la audiencia no es técnica, cada diapositiva tiene que entenderse sola, en lenguaje de todos
los días, y recordarse al salir. Esto se suma a los siete principios; no los sustituye.

- **Misión en la portada.** Una frase que dice qué podrá hacer el alumno al terminar («Al acabar
  sabrás pedirle a la IA una web que no parezca de plantilla»). Cada diapositiva sirve a esa frase;
  la que no sirve, sobra.
- **En pantalla, poco.** Como mucho un titular y una frase; el resto va en `notes`.
- **Titular-conclusión en palabras de la calle**: «Chrome mide lo que tarda tu web en un móvil», no
  el nombre de la herramienta. Cada término técnico que tenga que aparecer se traduce la primera vez
  («LCP: lo que tarda en verse lo principal») y entra en el glosario de la chuleta; los demás se
  sustituyen por su traducción.
- **Comparación cotidiana** cuando la idea es abstracta («una skill es una receta que la IA lee
  antes de cocinar»).
- **Datos solo de la fuente o de las pruebas hechas en clase**; si no hay cifra, se enseña el
  mecanismo.
- **Diapositiva-pregunta con opciones.** Si el público no se atreve a contestar en voz alta, la
  pregunta puede llevar tres opciones de la misma longitud (que el formato no delate la buena).
  Primero se pide la respuesta de memoria y después se enseñan las opciones con `Build`, para que
  siga siendo recordar y no reconocer (principio 6).
- **Repaso mezclado** antes del cierre: tres preguntas que mezclan herramientas de bloques
  distintos (espaciado e intercalado).
- **Una victoria tangible**: la última diapositiva de contenido da algo para hacer ya, por ejemplo
  el prompt exacto que copiar. Es la tarea del principio 7.
- **Chuleta.** Junto al deck va una página imprimible (`chuleta.html`): cada herramienta, para qué
  sirve y la frase con la que se pide, más el glosario. Las diapositivas enlazan a ella.
- **Fuente primaria.** Cada herramienta enlaza su repositorio o su documentación oficial con un
  `<a href target="_blank">`. El vídeo, canal o artículo del que salió la clase no se cita salvo que
  el usuario lo pida: el deck se sostiene solo.
- **Preguntar.** El cierre recuerda que cualquier duda se le puede preguntar a la IA, con un ejemplo
  de pregunta.
- **Una animación distinta por idea**, elegida del catálogo de
  [animaciones.md](animaciones.md), con tipo y estilo apuntados en las `notes`.
- **Bonito antes que completo**: mucho aire, una tipografía de titular con carácter, 2 o 3 colores
  y contraste alto.

Terminado cuando, además de la revisión del `SKILL.md`: hay una diapositiva-pregunta cada 3 o 4, un
repaso mezclado antes del cierre, la victoria tangible y la chuleta enlazada; ningún titular lleva
jerga sin traducir; el deck usa 5 tipos de animación o más, anotados en las notas; y no queda ningún
nombre de marca, empresa o persona que el usuario no haya pedido.

## Fuentes

- Sweller, J. (1988). [Cognitive load during problem solving](https://doi.org/10.1207/s15516709cog1202_4). *Cognitive Science*, 12(2).
- Sweller, J., van Merriënboer, J. y Paas, F. (1998). [Cognitive architecture and instructional design](https://doi.org/10.1023/A:1022193728205). *Educational Psychology Review*, 10(3).
- Mayer, R. E. (2020). [*Multimedia Learning*](https://doi.org/10.1017/9781316941355) (3.ª ed.). Cambridge University Press. Coherencia, señalización, redundancia, contigüidad y segmentación.
- Mayer, R. E. y Moreno, R. (2003). [Nine ways to reduce cognitive load in multimedia learning](https://doi.org/10.1207/S15326985EP3801_6). *Educational Psychologist*, 38(1).
- Atkinson, R. K., Derry, S. J., Renkl, A. y Wortham, D. (2000). [Learning from examples](https://doi.org/10.3102/00346543070002181). *Review of Educational Research*, 70(2).
- Renkl, A. (2014). [Toward an instructionally oriented theory of example-based learning](https://doi.org/10.1111/cogs.12086). *Cognitive Science*, 38(1).
- Kalyuga, S., Ayres, P., Chandler, P. y Sweller, J. (2003). [The expertise reversal effect](https://doi.org/10.1207/S15326985EP3801_4). *Educational Psychologist*, 38(1).
- Roediger, H. L. y Karpicke, J. D. (2006). [Test-enhanced learning](https://doi.org/10.1111/j.1467-9280.2006.01693.x). *Psychological Science*, 17(3).
