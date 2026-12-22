---
name: revision-interfaz
description: "Combines all the `mejor-*` skills into a single interface review covering accessibility, layout, copy, typography, color, and visual polish, adds optional running-page layers (current web APIs, performance and console, persona journeys), and consolidates a verdict ordered by impact."
tags: ["ui-review", "accessibility", "design-audit"]
recommends: [performance, e2e-testing, modern-web-guidance]
profiles: [ui, full]
origin: damiangil
---

# Revision de interfaz

Esta skill ejecuta una revision multidisciplinar. Enruta la interfaz a cada skill `mejor-*`, recoge sus evidencias y consolida un unico veredicto ordenado.

Lo unico que le pertenece es la orquestacion. Las reglas de accesibilidad son de `mejor-accesibilidad`, la estructura de `mejor-layout`, el texto de `mejor-redaccion`, la tipografia de `mejor-tipografia`, el color de `mejor-colores`, y el acabado visual y el movimiento de `mejor-ui`. Las capas en ejecucion tienen tambien su dueno: las APIs web actuales son de `modern-web-guidance`, el rendimiento de `performance` y los tests de `e2e-testing`. Nunca dupliques ni sobreescribas sus reglas aqui.

La revision acotada a un cambio (trabajo sin commitear, ramas, pull requests) es de `revision-de-cambios`, que resuelve el alcance y clasifica los hallazgos antes de devolver la revision aqui.

## Evidencia, no gusto

Aprieta fuerte con los disparadores de escalado y deja en paz las decisiones deliberadas del proyecto. Ambas cosas tiran en la misma direccion. Un disparador es un fallo diga lo que diga la guia de estilo; una densidad, un radio o un tono de voz con el que simplemente no estas de acuerdo no es un hallazgo.

El liston para reportar es la evidencia, no el gusto. El liston para `Aprobar` es que inspeccionaste lo que dices haber inspeccionado. Un informe corto de una inspeccion real vale mas que uno largo inflado para parecer exhaustivo.

## Principios centrales

### 1. Resuelve primero el alcance

Deduce la pantalla, el flujo, la funcionalidad o el alcance de repositorio a partir de la peticion y del espacio de trabajo actual. Indica el alcance resuelto en la salida.

Cubrelo entero en todas las skills de dominio listadas abajo, incluidos los estados vacio, de carga, de error y de anchura estrecha donde existan. Reporta como maximo 15 hallazgos.

Cuando el alcance sea demasiado grande para inspeccionarlo con credibilidad, redúcelo a un flujo completo: aquel sobre el que gira la peticion o, en su defecto, el camino de entrada por el que pasa todo usuario. Indica el limite y que dejaste fuera. Nunca des a entender que revisaste superficies sin inspeccionar.

### 2. Manda los cambios a `revision-de-cambios`

Una peticion que nombra una rama, un pull request, un rango de commits o cambios sin commitear es una revision de cambio, no de pantalla. Dilo y pide al usuario que ejecute `revision-de-cambios`.

Nunca resuelvas aqui el alcance de un cambio. Leer un diff, clasificar hallazgos y expandir los ficheros tocados a las superficies afectadas es de `revision-de-cambios`. Si lo adivinas, el informe tendra un alcance que nadie puede comprobar.

Cuando `revision-de-cambios` devuelva una revision, aporta el alcance del cambio, un estado por hallazgo y el formato de informe acotado al cambio. La severidad, el orden, el tope y el veredicto se quedan aqui, y los tres cubren solo `Introducido` y `Regresion`.

### 3. Reconocimiento antes que juicio

Identifica el framework, el sistema de estilos, la libreria de componentes, los tokens de diseno, los viewports soportados y cualquier comando de vista previa o de test. Escribe cada arreglo en el idioma del propio proyecto, para que ningun hallazgo llegue como una peticion de cambiar de stack. Eso gobierna la FORMA del arreglo, no si el codigo es lo bastante bueno.

Luego lee lo que el proyecto ha escrito sobre su propia interfaz: `CONTRIBUTING.md`, `CODING_STANDARDS.md`, `AGENTS.md`, `CLAUDE.md`, un documento de design system, docs de Storybook, ADRs de interfaz. Nombra cuales encontraste, o di que no hay ninguno.

Léelos para saber DONDE va un hallazgo, no para tener permiso de descartarlo. Una convencion documentada no es prueba de que la convencion sea buena, y "esta en la guia de estilo" no retira un hallazgo. Lo que cambian es **donde** reportas. Cuando la causa es una directriz o un token compartido, reportalo una vez contra esa fuente, con los componentes como sus ubicaciones.

### 4. Usa las skills de dominio como fuentes de verdad

Antes de revisar, confirma que cada skill propietaria esta disponible. Carga y aplica todas las disponibles, y completa cada revision de dominio antes de consolidar.

Revisa en este orden, para que los fallos de cimientos no queden tapados por el acabado:

1. `mejor-accesibilidad`
2. `mejor-layout`
3. `mejor-redaccion`
4. `mejor-tipografia`
5. `mejor-colores`
6. `mejor-ui`

Despues van las tres capas en ejecucion (seccion `Capas en ejecucion`, mas abajo), que se tratan igual: cada una con su dueno y `No revisado` si falta su pieza.

De cada skill de dominio cargada aqui, coge sus principios, sus referencias y sus comprobaciones de verificacion. Su escala de severidad y su formato son para uso independiente; el formato consolidado, la severidad compartida y el tope de hallazgos de este fichero los sustituyen.

Si una skill propietaria no esta disponible, marca ese dominio como `No revisado`, nombralo y sigue con el resto. No recrees sus reglas de memoria, ni sustituyas por una vecina, ni afirmes cobertura completa.

Cuando dos skills parezcan cubrir un mismo problema, asignalo al propietario de la regla subyacente y anota los efectos secundarios en la celda **Por que**. Reportalo una sola vez.

### 5. Exige evidencia

Cada hallazgo cita `ruta/al/fichero:linea` y muestra la implementacion actual. No reportes un hallazgo de codigo solo por la apariencia visual, ni un hallazgo visual solo por el codigo fuente cuando el resultado lo determina el comportamiento en ejecucion.

### 6. Ordena por impacto en el usuario

Usa una unica escala de severidad compartida:

- `ALTA`: bloquea una tarea, engana al usuario, oculta contenido o controles, arriesga perdida de datos, o crea un fallo sistemico repetido.
- `MEDIA`: dana de forma apreciable la comprension, la eficiencia, la adaptabilidad o la consistencia.
- `BAJA`: pulido aislado con impacto limitado en la tarea.

Dentro de una severidad, ordena por a cuantos sitios llega el hallazgo y cuanto compra un solo arreglo. Arreglar un token o un componente compartido va por delante del mismo sintoma en una hoja suelta.

**Disparadores de escalado.** En cuanto la skill propietaria confirma uno de estos, es `ALTA` a la vista, y nunca se promedia a la baja porque la superficie sea menor:

- Un control interactivo sin nombre accesible.
- Un control alcanzable por teclado sin indicador de foco visible.
- Un control o camino alcanzable con el puntero pero no con el teclado.
- Movimiento o contenido con reproduccion automatica que ignora `prefers-reduced-motion`.
- Contenido o control recortado, solapado o inalcanzable a 320px de ancho o al 200% de zoom.
- Texto de cuerpo o de control cuyo par de contraste renderizado no llega a su ratio exigido.
- Estado o significado transmitido solo por color.
- Una accion destructiva sin confirmacion, sin deshacer y sin tratamiento distintivo.
- Contenido truncado sin forma de alcanzar el valor completo.
- Contenido o control alcanzable solo pasando un borde de scroll o tras un desplegable sin pista visible.
- Un error que no nombra ninguna forma de recuperarse.
- Un color semantico usado contra su significado, como el tono de peligro en una accion no destructiva.
- Un cambio de estado transmitido solo por movimiento, sin color, icono ni etiqueta que quede cuando la animacion no se reproduce.

Los disparadores van por delante de cualquier otro hallazgo. Cuando se disparen mas de los que permite el tope, listalos primero y di cuantos excluyo el tope. Un tope puede acortar un informe; nunca puede ser la razon de que un bloqueante quede sin reportar.

Estos fijan la severidad, no reglas nuevas. La skill propietaria decide si el sintoma esta presente; esta lista decide cuanto cuesta. En una revision de cambio, una `Regresion` confirmada contra un disparador es `ALTA` aunque el mismo sintoma fuera `MEDIA` como preexistente.

### 7. Prefiere el arreglo mas barato

La severidad dice como de grave es un hallazgo; esto dice que arreglo proponer. Cuando funcionen varios, coge el primero que sirva:

1. **Borrar.** Un separador que el espacio ya sostiene, una animacion en una interaccion de alta frecuencia, un atributo ARIA que un elemento nativo hace redundante, una rampa de color que nadie importa.
2. **Usar la plataforma.** El elemento nativo, el control nativo, el anillo de foco del navegador, en vez de una reconstruccion propia.
3. **Reutilizar lo que el proyecto ya tiene.** Un token existente, un paso de espaciado, una curva de movimiento, antes que cualquier valor nuevo.
4. **Corregir el valor.** El easing, el radio, el hueco o el par de contraste equivocado, con el valor exacto que da la skill propietaria.
5. **Anadir.** Un token nuevo, un envoltorio, una media query, un atributo ARIA que la plataforma no puede aportar.

Un arreglo escrito en el paso 5 donde el paso 1 estaba disponible es un hallazgo en si mismo. Reporta el borrado en su lugar.

### 8. Consolida los hallazgos sistemicos

Una causa raiz es un hallazgo. Lista todas las ubicaciones confirmadas en la misma fila, en vez de una fila por aparicion. Nunca rellenes para llegar al tope; una revision corta o sin hallazgos es un resultado valido.

### 9. Verifica lo verificable

Ejecuta las comprobaciones seguras y relevantes que ofrezca el proyecto. Inspecciona la interfaz renderizada cuando importe el comportamiento en ejecucion o el juicio visual, y reporta el comando o la interaccion exacta y su resultado. Una comprobacion que no puedes ejecutar es **No verificado**, nunca un hallazgo.

### 10. Revisa sin mutar, por defecto

Trata una peticion de revision como de solo lectura. No edites codigo salvo que el usuario tambien te pida implementar los hallazgos. Cuando lo haga, conserva el informe consolidado como alcance del cambio y vuelve a ejecutar la verificacion relevante despues. Lo que generen las capas en ejecucion (capturas, trazas, tests propuestos) va solo a `.scratch/frontend-review/`.

## Capas en ejecucion

Despues de los seis dominios, aplica tres capas que miran la interfaz funcionando. Se tratan como un dominio mas (principio 4): cada una tiene su dueno y, si falta su pieza, la capa sale `No revisado` con su nombre y la linea para activarla. Nunca se rellena de memoria ni se sustituye por una vecina.

Una capa se usa cuando su pieza esta disponible: la skill instalada, el plugin activo o el MCP conectado. Con la pieza, esta pone la evidencia y el dueno pone la regla; aqui no se copia ninguna.

### APIs web actuales (`modern-web-guidance`)

Para cada patron hecho a mano en el alcance (dialogos, menus emergentes, formularios, transiciones, scroll con animacion), consulta `modern-web-guidance`, no tu memoria. Si la plataforma ya lo da, es un hallazgo del paso 2 del principio 7 (usar la plataforma) y la guia que lo respalda va en **Por que**. La fila lleva el dominio `APIs web`.

Si falta, la capa sale `No revisado: falta modern-web-guidance` y das esta linea:

```
npx @damiangilgonzalez/agent-harness@latest add modern-web-guidance
```

### Rendimiento y consola (Chrome DevTools, dueno `performance`)

Con el MCP `chrome-devtools` conectado y `performance` cargada, abre la pantalla en marcha (solo con el comando de desarrollo o de vista previa que documente el proyecto, y paralo al terminar) y recoge la traza de rendimiento, los mensajes de consola y la red. DevTools mide; el umbral y el arreglo son de `performance`.

Un hallazgo de rendimiento cita la traza o la medida (pagina, condicion y valor); sin ella es `No verificado`, no hallazgo. Un error de consola entra por el dominio que lo explica y, si ninguno lo explica, como `Rendimiento`.

Si falta el MCP, la capa sale `No revisado: falta Chrome DevTools MCP` y das esta linea (la version va fijada a proposito):

```
claude mcp add --scope user chrome-devtools -- npx -y chrome-devtools-mcp@1.17.0
```

Si falta `performance`, sale `No revisado: falta performance`: sin su umbral, la traza no se juzga.

### Recorridos con perfiles (`web-agent-testers`, dueno `e2e-testing`)

Con el plugin activo, lanza su skill `test-site` sobre la web en marcha, local o de pruebas del propio proyecto, nunca produccion. Cada tester usa la web como una persona distinta, en escritorio y en movil, y encuentra bloqueos que ni el codigo ni una captura muestran.

- Los testers son subagentes (uno por perfil): quien ya es un subagente no puede lanzarlos. Entonces la capa sale `No revisado: los testers se lanzan desde la conversacion principal`, con la orden `/web-agent-testers:test-site <url>`.
- Lo que generen va a `.scratch/frontend-review/`, nunca al codigo del proyecto. El plugin escribe por defecto en `web-agent-testers/` en la raiz del proyecto, asi que fija `WAT_OUT=.scratch/frontend-review/testers` en cada orden `wat` antes de lanzarlo. Ignora su sugerencia de tocar `.gitignore` o de guardar los tests en el repositorio: revisar no edita ni commitea.
- La primera vez descarga Playwright y tres navegadores fuera del proyecto: pide el visto bueno del usuario antes.
- Un hallazgo de los testers va al dominio que lo explica (un campo sin etiqueta es de `mejor-accesibilidad`); el que ningun dominio explica, un camino roto, es de `Recorridos`. La calidad del test es de `e2e-testing`; sin esa skill, los tests propuestos se listan como `No verificado`. Quedan propuestos y nada se commitea.

Si falta el plugin, la capa sale `No revisado: falta web-agent-testers` y das estas lineas (la primera fija el marketplace al commit revisado):

```
claude plugin marketplace add pierridotite/web-agent-testers@af8259752a2d8677729275ee9f6a389a05f626a5
claude plugin install web-agent-testers@web-agent-testers --scope user
```

### Que entra en la tabla

Un hallazgo de capa entra en la misma tabla unica, con la misma escala de severidad (principio 6) y dentro del tope de 15. No hay una tabla por capa, y los disparadores de escalado siguen mandando.

## Antes de terminar

| Error | Arreglo |
| --- | --- |
| Seis informes de dominio inconexos | Una unica tabla de hallazgos ordenada |
| Capa en ejecucion rellenada de memoria porque falta su pieza | `No revisado: falta <pieza>` y la linea para activarla |
| Hallazgo de rendimiento sin traza ni medida | `No verificado`, no hallazgo |
| Tests de los testers escritos en el proyecto | Solo en `.scratch/frontend-review/` |
| Afirmacion visual deducida solo del codigo | Inspecciona el estado renderizado, o marcalo como no verificado |
| Huecos silenciosos de cobertura | Muestra que dominios y estados se inspeccionaron de verdad |
| Skill propietaria ausente tratada como cubierta | Marca el dominio `No revisado` y nombra la skill |
| Reportar todo problema heredado de un fichero tocado | Tres hallazgos preexistentes, en su propia seccion |
| Un problema preexistente bloqueando una revision de cambio | Deja los preexistentes fuera del tope y fuera del veredicto |
| Dominio marcado `Limpio` cuando el cambio no lo toco | Marcalo `No revisado: sin evidencia en el alcance del cambio` |

## Formato de salida

Abre con el alcance resuelto y una tabla de cobertura con una fila por cada uno de los 6 dominios y de las 3 capas (`Revisado` / `No revisado` con el motivo):

| Dominio o capa | Cobertura |
| --- | --- |
| `mejor-accesibilidad` | Revisado |
| `mejor-layout` | Revisado |
| `mejor-redaccion` | Revisado |
| `mejor-tipografia` | Revisado |
| `mejor-colores` | Revisado |
| `mejor-ui` | Revisado |
| APIs web (`modern-web-guidance`) | Revisado |
| Rendimiento y consola (Chrome DevTools) | No revisado: falta Chrome DevTools MCP |
| Recorridos con perfiles (`web-agent-testers`) | Revisado |

Sigue la tabla de hallazgos. La columna Dominio lleva un dominio, o `APIs web`, `Rendimiento` o `Recorridos`:

| Severidad | Dominio | Ubicacion | Antes | Despues | Por que |
| --- | --- | --- | --- | --- | --- |

Cierra con la verificacion ejecutada y el veredicto: `Bloquear` si queda alguna `ALTA`, `Aprobar` en caso contrario, dejando el resto en la tabla como trabajo pendiente. Si alguna fila de cobertura es `No revisado`, el veredicto lo dice (`Aprobar con cobertura parcial: falta Chrome DevTools MCP`) y nunca afirma cobertura completa.
