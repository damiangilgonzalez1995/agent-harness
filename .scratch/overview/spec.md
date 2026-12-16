# Spec — `overview`: el estado del proyecto de un vistazo

Origen: diseño aprobado en `docs/superpowers/specs/2026-11-07-overview-design.md` (léelo: es la fuente de verdad de las decisiones y del modelo de datos). Estado: ready-for-agent.

## Planteamiento del problema

En un proyecto vivo entra código nuevo (endpoints, tablas, pantallas, integraciones) y las revisiones que tocan (seguridad, RLS, documentación, conexiones, dependencias…) se quedan atrás sin que nadie lo note. Nadie sabe cuándo se pasó por última vez `security-scan`, sobre qué archivos, ni si lo que se ha escrito después está cubierto. Con varias ramas en paralelo es peor: una rama pasa seguridad y otra no, y al mergear no hay forma de saber qué está cubierto de verdad. Además, al arrancar un proyecto hay decisiones "de senior" (multitenant, sesiones que caducan, recargar a mitad de un flujo, validar en el servidor, CORS…) que solo se echan de menos cuando ya es tarde. Hoy la skill `bajar-a-tierra` cubre parte del arranque, pero vive fuera del repo y su nombre no dice lo que hace.

## Solución

Una skill de suelo, `overview`, que se instala siempre con el harness y da una vista del estado del proyecto:

- **Arranque (`start`):** recorre por rondas un banco genérico de preguntas y comprobaciones senior por zona, y deja en `docs/overview/overview.json` qué está decidido, abierto o no aplica, y las zonas del proyecto con sus globs, skills de revisión y cadencia.
- **Registro automático:** cada vez que se lanza una skill de revisión (por la herramienta Skill o escribiendo `/skill`), un hook escribe un archivo de revisión nuevo en `docs/overview/reviews/`, con los archivos cubiertos y el blob sha de su contenido.
- **Análisis (`scan`):** cruza el contenido actual de cada archivo con las revisiones. Un archivo está cubierto solo si se revisó con el mismo contenido que tiene hoy. Calcula la cobertura, la antigüedad, el color y los endpoints nuevos sin cubrir, y escribe el estado en `.rsc/overview/`.
- **Aviso al iniciar sesión:** una línea si alguna zona pide revisión.
- **Dashboard (`show`):** un HTML estático, claro y de cuadrados (maqueta v4), con KPIs, una cuadrícula de zonas, el detalle al pulsar y dos gráficas.

## Historias de usuario

1. Como desarrollador que arranca un proyecto, quiero que `overview start` me pregunte poco a poco lo que hay que decidir, para no descubrir tarde que necesitaba multitenant o sesiones que caducan.
2. Como desarrollador, quiero que las preguntas estén agrupadas por zona (backend, frontend, base de datos, seguridad, IA, datos del cliente, móvil, operación), para tratarlas por bloques.
3. Como desarrollador, quiero que cada pregunta tenga uno de los siete estados (comprobado, documentado, contradicción, propuesta, externo, abierto, decidido), para distinguir lo decidido de lo supuesto.
4. Como desarrollador, quiero que el agente compruebe por su cuenta los hechos (accesos, claves, herramientas) antes de preguntarme, para que solo me pregunte decisiones.
5. Como desarrollador, quiero recibir las preguntas en rondas de 7 como mucho, con recomendación, para no saturarme.
6. Como desarrollador, quiero que lo que no aplique a mi proyecto se marque «no aplica» con su motivo, para que la lista refleje mi proyecto.
7. Como desarrollador con un registro antiguo de `bajar-a-tierra`, quiero que `start` lo lea como una fuente más, para no perder lo ya decidido.
8. Como desarrollador, quiero que `start` siembre las zonas por defecto adaptadas a mi stack, para no configurar globs a mano.
9. Como desarrollador, quiero poder editar en `overview.json` qué skills revisan cada zona y con qué cadencia, para adaptar la regla a mi equipo.
10. Como desarrollador, quiero que al lanzar `security-scan` con la herramienta Skill quede registrada la revisión sin hacer nada, para no depender de acordarme.
11. Como desarrollador, quiero que al escribir `/security-scan` en el prompt también quede registrada, para que el canal no importe.
12. Como desarrollador, quiero que una revisión en una rama cubra solo los archivos cambiados frente a la rama principal, para no dar por revisado lo que no se miró.
13. Como desarrollador, quiero que una revisión en la rama principal (o pedida como global) cubra todos los archivos de sus zonas, para registrar las auditorías completas.
14. Como desarrollador, quiero que cada revisión guarde el blob sha de cada archivo cubierto, para que un cambio posterior lo deje sin cubrir.
15. Como desarrollador con ramas en paralelo, quiero que cada revisión sea un archivo propio, para que al mergear no haya conflictos.
16. Como desarrollador que mergea dos ramas, quiero que los archivos revisados en una salgan cubiertos y los nuevos o cambiados de la otra salgan pendientes, para no tener falsa cobertura.
17. Como desarrollador que hace squash merge, quiero que las revisiones sigan valiendo en `main`, para no perder cobertura al limpiar la historia.
18. Como desarrollador, quiero que el hook no haga nada en un proyecto sin `docs/overview/overview.json`, para que esté siempre instalado sin molestar.
19. Como desarrollador, quiero que el hook nunca rompa ni frene la llamada a la skill aunque algo falle, para que el registro no estorbe al trabajo.
20. Como desarrollador, quiero que lanzar una skill que no revisa ninguna zona no escriba nada, para no llenar `reviews/` de ruido.
21. Como desarrollador, quiero que `scan` calcule por zona la cobertura del contenido actual y la antigüedad frente a la cadencia, para saber qué pide revisión.
22. Como desarrollador, quiero que la edad sola, sin cambios en la zona, no pase de ámbar, para que no me pida revisar código intacto.
23. Como desarrollador, quiero que una zona con endpoints, tablas o auth nuevos sin cubrir salga en rojo aunque la revisión sea reciente, para no fiarme de la fecha.
24. Como desarrollador, quiero ver en gris las zonas que nunca se revisaron, para distinguirlas de las caducadas.
25. Como desarrollador, quiero que `scan` detecte endpoints nuevos de FastAPI, Express y Next sin cubrir, para que me diga cuáles.
26. Como desarrollador, quiero saber la última PR cubierta por revisiones, para saber hasta dónde se ha mirado.
27. Como desarrollador, quiero una foto semanal de la salud y del volumen de commits, para ver la tendencia en una gráfica.
28. Como desarrollador, quiero que el estado calculado vaya a `.rsc/overview/`, fuera de git, para no ensuciar el árbol en cada cálculo.
29. Como desarrollador, quiero que al abrir sesión me salga una sola línea si alguna zona pide revisión, con las zonas y el comando, para enterarme sin buscar.
30. Como desarrollador, quiero que ese aviso se calle si tarda más de su tope o si no hay `overview.json`, para que no frene el arranque.
31. Como desarrollador, quiero que el aviso salga una vez por sesión, para que no dé la lata.
32. Como desarrollador, quiero abrir un dashboard HTML que funcione con doble clic, sin servidor ni instalación, para mirarlo en cualquier momento.
33. Como desarrollador, quiero ver arriba los KPIs (salud global, zonas que piden revisión, archivos sin cubrir, preguntas abiertas, última PR cubierta), para saber el estado en un segundo.
34. Como desarrollador, quiero ver cada zona como un cuadrado de color suave sobre fondo claro, para leer el estado sin estética de bolsa.
35. Como desarrollador, quiero que las zonas más urgentes y pesadas (como mucho unas 3) ocupen 2×2, para que salten a la vista.
36. Como desarrollador, quiero pulsar un cuadrado y ver su detalle (comprobaciones, archivos y endpoints sin cubrir, historial de revisiones y skill recomendada), para saber qué hacer.
37. Como desarrollador, quiero ver una gráfica de salud frente a código nuevo y otra de revisiones lanzadas este mes, para ver tendencias.
38. Como desarrollador, quiero que el cuadrado de documentación diga si los docs cuadran con el código y cuándo pasó el agente de docs, para saber si la documentación está viva.
39. Como desarrollador, quiero que `scan` lance un subagente de solo lectura para lo que no sale por patrones (docs desfasados, estado de las comprobaciones senior), para tener esas casillas rellenas.
40. Como desarrollador, quiero que las comprobaciones de seguridad sean los 10 puntos de `secure-coding`, cada una con su skill, para revisarlas siempre igual.
41. Como desarrollador, quiero que las comprobaciones de frontend incluyan estado, rutas protegidas, refresh a mitad de flujo, vacío/error/carga, hidratación y secretos en el bundle, para cubrir lo que se suele olvidar.
42. Como mantenedor del harness, quiero que `overview` esté en el suelo de skills, para que llegue también con el update a proyectos existentes.
43. Como mantenedor, quiero que los hooks se cableen con el mismo patrón y dedup que los guards actuales, sin tocar hooks ajenos, para no romper instalaciones.
44. Como mantenedor, quiero que `doctor` y los tests de cableado conozcan los hooks nuevos, para detectar instalaciones rotas.
45. Como mantenedor, quiero el contenido de `bajar-a-tierra` dentro de `overview` y la carpeta antigua borrada, para tener una sola fuente.
46. Como usuario en Windows, quiero que todo funcione con PowerShell y rutas con barras invertidas, para no depender de bash.

## Decisiones de implementación

- **Una skill de suelo** `overview` con frontmatter estándar (`description` en inglés, "Use when…", con `NOT` frente a `hardening`, `security-scan` y `dashboard`), todos los perfiles, cuerpo en español y referencias `questions.md` y `checks.md` (banco genérico construido a partir de `bajar-a-tierra/PREGUNTAS.md` y `COMPROBACIONES.md`, del documento de Vera sin lo propio de Vera, de los 10 puntos de seguridad y del vocabulario de frontend). Tres modos: `start`, `scan` y `show`.
- **Un motor Node sin dependencias**, empaquetado con la skill, con tres operaciones expuestas por CLI y como módulo: `record` (escribe una revisión), `scan` (calcula el estado, con modo rápido) y `render` (genera el HTML). Las tres reciben la raíz del proyecto y solo leen git con comandos de solo lectura.
- **Contrato de datos** tal como lo fija el diseño:
  - `docs/overview/overview.json`, con `version`, `project`, `zones[]` (id, label, paths, reviewSkills, cadenceDays, checks[]) y `questions[]`;
  - `docs/overview/reviews/<timestamp>-<skill>-<shortsha>.json`, con skill, at, branch, commit, scope (`pr` | `global`), pr opcional, zones y files `{path: blobSha}`;
  - el estado calculado, en `.rsc/overview/state.json`, más `history` y `overview.html`.
- **Cobertura:** un archivo está cubierto por la skill S si alguna revisión de S tiene su path con el blob sha actual de `HEAD`, o con el del árbol de trabajo si tiene cambios sin commitear. Cobertura de la zona = cubiertos ÷ total. Color: `green` / `amber` / `red` / `never`, según la regla del diseño.
- **Scope del registro:** es `pr` si la rama actual no es la principal o el prompt menciona una PR; es `global` en la rama principal o si se pide explícitamente. La rama principal se detecta con `origin/HEAD` y, si no, `main` o `master`. Para los archivos de una revisión `pr`: diff contra el merge-base más los cambios sin commitear, filtrado a las zonas de esa skill.
- **Hooks nuevos:**
  - `PostToolUse` con matcher `Skill`: lee `tool_input.skill`.
  - `UserPromptSubmit`: detecta `^/<id>` al inicio del prompt.

  Los dos invocan `record` y salen siempre con código 0, en silencio, y sin hacer nada si no hay `overview.json`. Se cablean en `targets/claude.js` con el mismo patrón que los guards (scripts en `.rsc/`, filtro de dedup y sin tocar hooks ajenos). El matcher de skills de revisión se lee del `overview.json` del proyecto, no de una lista fija.
- **Aviso de sesión:** un bloque nuevo en `session-start.mjs`, siguiendo el patrón de `auditDue()`, que ejecuta `scan` en modo rápido con un tope de tiempo (unos 800 ms) y emite como mucho una línea.
- **Dashboard:** un HTML único con el estado incrustado en un `<script type="application/json">`, CSS y SVG en línea, tema claro y cuadrados con `aspect-ratio: 1`. Los 2×2 se calculan por peso (urgencia × número de archivos), como mucho 3. Sin librerías.
- **Limpieza:**
  - copiar el contenido útil de `~/.claude/skills/bajar-a-tierra/` a la skill y borrar esa carpeta (es local de la máquina, no está en el repo);
  - añadir `.superpowers/` y `.scratch/` al `.gitignore` del repo.

## Decisiones de seguridad y de front

- **Seguridad:** no aplica la mayoría de los 10 puntos, porque no hay endpoints, auth, tablas ni secretos. Lo que sí aplica:
  - **Entradas validadas:** el nombre de skill y el prompt que llegan por stdin al hook se tratan como datos. Nunca se interpolan en un comando de shell: git se ejecuta con `execFile` o `spawnSync` y argumentos en array, y el nombre de skill se valida contra `^[a-z0-9:_-]+$` antes de usarlo en un nombre de fichero.
  - **Claves fuera del código:** las revisiones no deben copiar contenido de archivos, solo paths y blob shas. Además, `.env*` y los ficheros ignorados por git se excluyen siempre de `files`.
  - **El HTML** escapa todo texto que salga del JSON (paths, notas, preguntas) para evitar inyección al abrirlo.
- **Front:** es un HTML estático sin framework. El estado vive en el propio documento (el JSON incrustado), y el detalle de cada zona es estado local de la página. No hay render de servidor ni hidratación.

## Decisiones de testing

- Un buen test prueba el comportamiento externo: dado un repo git de fixture y unas revisiones, qué archivo de revisión se escribe y qué estado y colores calcula `scan`. No se prueban funciones internas.
- **Costura principal:** el motor por CLI contra un repo git temporal. Casos:
  - registro `pr` frente a `global`;
  - archivo cambiado después de revisar → sin cubrir;
  - dos ramas con revisiones distintas mergeadas, con merge normal y con squash, con el resultado esperado;
  - zona nunca revisada → `never`;
  - endpoints nuevos detectados;
  - sin `overview.json` → no-op.
- **Costura de hooks:** ejecutar el script de hook con un JSON de stdin, como en los tests existentes de guards: registra cuando es una skill de revisión, calla cuando no lo es y sale con 0 si hay errores.
- **Costura de cableado:** los tests de `targets/claude.js` y `doctor` comprueban que los hooks nuevos se añaden una sola vez y conviven con hooks ajenos.
- **Suelo:** `default-skill-floor` y los recuentos del catálogo se actualizan.
- **Precedentes:** `tests/danger-guard.test.js`, `tests/hook-once.test.js`, `tests/default-skill-floor.test.js` y `tests/hook-idempotency.test.js`.
- Al final, `npm run manifest`, `npm run validate`, `npm test` y `bash scripts/eval-lint.sh` en verde.

## Fuera de alcance

- Lanzar revisiones automáticamente o bloquear merges o CI.
- Migrar registros antiguos de `bajar-a-tierra` (solo se leen como fuente).
- Cablear los hooks en targets que no sean Claude Code. Los demás reciben la skill, pero sin registro automático.
- El pulido visual final con las skills de diseño, más allá de respetar la maqueta v4.

## Notas adicionales

- La maqueta validada está en `.superpowers/brainstorm/18038-1794078143/content/dashboard-squares-v4.html` del checkout principal.
- Las notas de cableado del harness para implementadores están en `C:\Users\Usuario\AppData\Local\Temp\claude\127669ac3ef6ec85\7c777c00-458c-4935-8e4d-25dd540e0ac3\scratchpad\overview-notes\wiring.md`.
- El usuario pidió hacerlo sin consultarle: las confirmaciones de costuras y de descomposición de `to-spec` y `to-tickets` se dan por delegadas.
