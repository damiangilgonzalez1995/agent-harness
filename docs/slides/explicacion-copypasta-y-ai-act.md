# Explicación para la presentación: `copypasta` y `ai-act`

Material de base para montar una presentación sobre las dos skills nuevas del harness
(`@damiangilgonzalez/harness`). Todo está sacado del propio repositorio, a fecha 2026-11-24:

| Skill | Entró en | Ficheros principales |
|---|---|---|
| `copypasta` | PR #46 (commit `0e88395`) y PR #47 (aviso de sesión, `cbcff70` y fixes) | `skills/copypasta/SKILL.md`, `scripts/lib/recipes.js`, `targets/session-start.mjs`, `targets/opt-outs.js`, `scripts/lib/default-skill-floor.js`, README capítulo 7 |
| `ai-act` | PR #46 (commit `204ef61`) | `skills/ai-act/SKILL.md` y `references/` (`clasificacion.md`, `calendario.md`, `checklist.md`, `plantillas-documentacion.md`), README capítulo 8 |

> Ojo: las dos están en `main`. La rama `exp/editor-video` es anterior y todavía no las tiene.

---

# Parte 1 — `copypasta`: recetas en lugar de estructuras inventadas

## 1.1 La idea en una frase

Cuando el agente va a montar una pieza nueva (una API, un agente, el login…), **no se inventa la
estructura: la trae de un recetario de plantillas probadas** y te la propone antes de copiarla.

## 1.2 El problema que resuelve

- Cada vez que le pides a un agente «móntame una API con FastAPI», la estructura sale distinta:
  otra carpeta, otro formato de error, otro `Settings`, otra forma de testear.
- Proyecto a proyecto acabas con diez arquitecturas diferentes para lo mismo, y ninguna probada.
- Lo bueno que ya resolviste en un proyecto real (el `request_id` en cada log, los 500 sin
  filtrar internals, los tests sin claves de API) no viaja al siguiente.
- Además, a un agente **no se le ocurre** buscar una plantilla si no la pides: una skill se
  dispara cuando tu petición se parece a su descripción, y «añade rate limit» no suena a «tráeme
  una plantilla».

Imagen del README que lo cuenta: `docs/img/readme/readme-35-copypasta-que-es.png` («Sin recetario,
cada proyecto tiene una estructura nueva; con recetario, la misma estructura probada»).

## 1.3 Las piezas que lo forman

| Pieza | Qué es | Dónde vive |
|---|---|---|
| **CopyPasta-Kitchen** | El repositorio del recetario: 18 plantillas extraídas de proyectos reales | github.com/damiangilgonzalez1995/CopyPasta-Kitchen |
| **`@damiangilgonzalez/copypasta`** | El paquete npm con las recetas y la CLI (`list`, `show`, `get`) | npm |
| **`harness recipes`** | El comando del harness que llama a ese paquete *en proceso*, sin instalar nada más | `scripts/lib/recipes.js` |
| **Skill `copypasta`** | Las instrucciones al agente: cuándo mirar el recetario y cómo usarlo | `skills/copypasta/SKILL.md` |
| **Aviso de arranque de sesión** | Un recordatorio inyectado en cada sesión de Claude Code: «antes de crear una pieza nueva, mira el recetario» | `targets/session-start.mjs` |

Cada receta trae dos cosas:

- **`RECIPE.md`**: cuándo usarla, qué decisiones trae tomadas (y por qué) y cómo adaptarla paso a paso.
- **`files/`**: el código listo para copiar, **con sus tests**.

## 1.4 Las 18 recetas

| Zona | Recetas |
|---|---|
| Backend (10) | `project-settings`, `fastapi-base`, `auth-verifier`, `agent-chat-api`, `rag-retriever`, `observability`, `voice-providers`, `rate-limit-quota`, `conversation-history`, `agent-feedback` |
| Agentes (3) | `langchain-agent`, `langgraph-graph`, `agent-memory` |
| Frontend (5) | `vite-react-base`, `react-agent-chat`, `react-supabase-auth`, `react-app-router`, `playwright-e2e` |

Lo que hace cada una (salida real de `recipes list`):

| Receta | Qué trae | Requiere |
|---|---|---|
| `project-settings` | `Settings` único del backend con pydantic-settings (`.env`), `get_settings()` en caché y composición por bloques | — |
| `fastapi-base` | Base de cualquier API: request id, 500 sin internals, errores con `code`, CORS por settings, `/health`, docs solo en desarrollo | — |
| `langchain-agent` | Agente LLM con `create_agent` (LangChain v1), clase base, factory multiproveedor, tools, prompts YAML, tests sin API keys | — |
| `langgraph-graph` | Grafo de flujo fijo (router → agente o rechazo) con memoria, invoke JSON y streaming SSE | `langchain-agent`, `agent-memory` |
| `agent-memory` | Memoria de conversación (RAM o SQL por settings), ventana por turnos, idempotencia | — |
| `auth-verifier` | Verificación del token Bearer (Supabase por JWKS, JWT propio o doble de test), devuelve usuario y tenant | — |
| `agent-chat-api` | `POST /agent/chat` (JSON) y `/agent/stream` (SSE) con auth, guards y `create_app` | `fastapi-base`, `langgraph-graph` |
| `rag-retriever` | Búsqueda en los documentos del tenant: trocear, embeber, store RAM/Qdrant/pgvector, indexado idempotente | — |
| `observability` | Trazas por turno en Langfuse, Opik o LangSmith, más tokens, coste y duración; apagado por defecto, nunca tumba el turno | — |
| `voice-providers` | `/voice/transcribe` y `/voice/synthesize` con OpenAI o doble local, sin guardar audio | `fastapi-base`, `auth-verifier` |
| `rate-limit-quota` | Rate limit por usuario y cuota diaria/mensual por tenant, 429 con código | — |
| `conversation-history` | Endpoints del historial: listar conversaciones, leer mensajes, borrar | `agent-chat-api` |
| `agent-feedback` | Pulgares arriba/abajo por mensaje, comentario, deshacer | `agent-chat-api` |
| `vite-react-base` | SPA Vite + React + TS con API intercambiable (http o fake) | — |
| `react-agent-chat` | Chat en streaming SSE (tokens, tools, cancelar, errores, Markdown) | `vite-react-base` |
| `react-supabase-auth` | Login con Supabase Auth o fake, sesión persistida, guard, caducidad | `vite-react-base` |
| `react-app-router` | Rutas con react-router, cabecera, pantallas perezosas, 404, guard inyectado | `vite-react-base` |
| `playwright-e2e` | E2E contra la build en modo fake, escritorio y móvil, con workflow de CI | `vite-react-base`, `react-supabase-auth`, `react-app-router` |

### Mapa de dependencias entre recetas

```mermaid
flowchart LR
  LA[langchain-agent] --> LG[langgraph-graph]
  AM[agent-memory] --> LG
  FB[fastapi-base] --> ACA[agent-chat-api]
  LG --> ACA
  ACA --> CH[conversation-history]
  ACA --> AF[agent-feedback]
  FB --> VP[voice-providers]
  AV[auth-verifier] --> VP
  VRB[vite-react-base] --> RAC[react-agent-chat]
  VRB --> RSA[react-supabase-auth]
  VRB --> RAR[react-app-router]
  RSA --> PE[playwright-e2e]
  RAR --> PE
  VRB --> PE
```

`--with-requires` recorre este grafo: si pides `agent-chat-api`, también te trae `fastapi-base`,
`langgraph-graph`, `langchain-agent` y `agent-memory`.

## 1.5 Cómo llega al proyecto: tres capas, sin activar nada

| Capa | Qué hace | Qué haces tú |
|---|---|---|
| **1. Instalación** | `copypasta` va en la **base**: la recibe todo proyecto con el harness, sea cual sea el perfil (`minimal`, `core`, `ui`, `full`). Está en `DEFAULT_SKILL_FLOOR`, así que un proyecto antiguo la recibe al actualizar | Actualizar si el proyecto es anterior (`npx @damiangilgonzalez/harness@latest`) |
| **2. Aviso al abrir sesión** (solo Claude Code) | Si la skill está instalada, cada sesión arranca con el bloque «rsc recipe book»: antes de crear una pieza NUEVA, ejecuta `recipes list`; si hay receta, ofrécela en una línea; copia solo con un sí | Nada |
| **3. Tu sí** | El agente propone: «Para esto hay `fastapi-base`: API base con errores, CORS y `/health`. ¿La traigo?» | Decir sí o no |

¿Por qué hace falta el aviso? Porque el disparo de una skill es por parecido semántico con su
descripción. Si pides «añade rate limit», no suena a plantilla, y el agente lo construía a mano
aunque la receta `rate-limit-quota` existiera. El aviso cierra ese hueco.

En otros asistentes (Codex, Cursor…) no hay aviso: la skill está igual, pero solo se activa cuando
la pides o cuando la petición habla de plantillas.

```mermaid
flowchart TD
  A[npx harness install / update] --> B[copypasta en la base del proyecto]
  B --> C{¿Claude Code?}
  C -- sí --> D[session-start.mjs inyecta el aviso 'rsc recipe book']
  C -- no --> E[La skill espera a que la pidas o a que hables de plantillas]
  D --> F{¿Existe .rsc/.no-copypasta-hint?}
  F -- sí --> E
  F -- no --> G[El agente mira el recetario antes de cada pieza nueva]
```

**Cómo se apaga el aviso** (la skill sigue disponible): fichero vacío `.rsc/.no-copypasta-hint`.
Es una decisión del proyecto: queda en `.rsc.json` y le llega a todo el equipo
(`targets/opt-outs.js` registra `copypasta-hint` como opt-out).

## 1.6 El flujo principal: mirar, leer, copiar, adaptar

```mermaid
flowchart TD
  P[Usuario pide una pieza nueva: 'móntame una API'] --> L[1. Descubrir: recipes list]
  L --> Q{¿Alguna receta encaja?}
  Q -- no --> H[Lo dice y construye a mano con las mismas reglas]
  Q -- sí --> S[2. Leer: recipes show id]
  S --> O[Propone la receta en una línea]
  O --> Y{¿El usuario dice sí?}
  Y -- no --> H
  Y -- sí --> G[3. Copiar: recipes get id --to carpeta --with-requires]
  G --> X{¿Algún fichero ya existía?}
  X -- sí --> K[No lo pisa: 'ya existía, no se toca'. Decide el usuario]
  X -- no --> AD
  K --> AD[4. Adaptar: marcadores, pasos de 'Cómo adaptarla', tests]
  AD --> R[Informe al usuario]
```

Imagen del README: `docs/img/readme/readme-36-copypasta-flujo.png`.

### Paso 1 — Descubrir

```bash
npx @damiangilgonzalez/harness recipes list                      # una línea por receta
npx @damiangilgonzalez/harness recipes list --category frontend  # filtrar por zona
npx @damiangilgonzalez/harness recipes list --tag api            # filtrar por etiqueta
npx @damiangilgonzalez/harness recipes list --json               # para máquinas
```

- Una línea por receta, con `[requiere ...]` si depende de otras.
- Se elige **por la descripción, no por el nombre**.
- Si el usuario solo preguntó «¿qué plantillas hay?», se le enseña la lista y **se para ahí**.
- Diseñado para gastar el mínimo contexto: primero solo ids, luego una receta, luego los archivos.
  Nunca se clona ni se lee el repositorio entero.

### Paso 2 — Leer

```bash
npx @damiangilgonzalez/harness recipes show fastapi-base          # el RECIPE.md completo
npx @damiangilgonzalez/harness recipes show fastapi-base --files  # solo la lista de ficheros
```

El agente lee tres secciones con un propósito cada una:

- **«Cuándo usarla»** → confirmar que encaja.
- **«Decisiones»** → no deshacerlas sin motivo.
- **«Cómo adaptarla»** → los pasos tras copiar.

Ejemplo real de decisiones de `fastapi-base` (buen material para una slide de «las recetas
traen el criterio, no solo el código»):

- `build_app` (fontanería, igual en todos los proyectos) separado de `create_app` (del proyecto).
- Los errores siguen siendo `{"detail": ...}` porque es lo que ya leen los frontends; si hay que
  distinguir casos, `detail` lleva un `code` (`ApiError`).
- 500 inesperado → el cliente nunca ve el traceback, solo `code` e id; soporte cruza el id con el log.
- CORS con lista explícita, nunca `*`.
- `/health` sin dependencias (liveness); `/docs` apagado por defecto porque publica el mapa de la API.
- 11 tests propios; 158 con las diez recetas de backend juntas.

### Paso 3 — Copiar

```bash
npx @damiangilgonzalez/harness recipes get fastapi-base --to backend --with-requires
```

- `--to`: la carpeta destino, la raíz del backend o del frontend (no una subcarpeta nueva).
- `--with-requires`: trae también las recetas de las que depende.
- **Nunca pisa un fichero que ya exista.** Avisa con «ya existía, no se toca». `--force` solo
  si el usuario lo confirma.
- Caso típico: varias recetas traen `pytest.ini` y `tests/__init__.py`; hay que quedarse con el
  `pytest.ini` más completo (el de `fastapi-base` lleva `asyncio_mode = auto`).
- Al terminar imprime qué requiere, con qué se integra y qué marcadores `{{...}}` quedan.

Imagen del README: `docs/img/readme/readme-37-copypasta-nunca-pisa.png`.

### Paso 4 — Adaptar

1. Sustituir marcadores (`{{app_name}}` y los que diga la receta).
2. Seguir los pasos numerados de «Cómo adaptarla» (mezclar settings en el `Settings` del
   proyecto, `include_router`, arranque en `main.tsx`…).
3. **Ejecutar los tests que trae la receta antes de tocar nada más.**
4. Si el proyecto ya tiene una pieza equivalente (otro `Settings`, otro `create_app`), integrar
   la receta en ella en vez de duplicarla.

### El cierre: qué le cuenta el agente al usuario

- Qué receta usó y por qué.
- Qué ficheros se copiaron y cuáles no (por existir ya).
- Qué marcadores sustituyó.
- Qué pasos de adaptación hizo y cuáles quedan pendientes (por ejemplo, una clave en `.env` que
  solo puede poner el usuario).
- Si cambió alguna decisión de la receta, la nombra.

## 1.7 Flujos alternativos (para slides de «casos»)

**Flujo A — «¿Qué plantillas hay?»** → `recipes list` → se enseña la lista → fin. No se copia nada.

**Flujo B — Pides la pieza sin hablar de plantillas** (llega por el aviso de sesión):

```mermaid
flowchart LR
  A[Añade rate limit por usuario] --> B[Aviso de sesión: mira el recetario]
  B --> C[recipes list → rate-limit-quota]
  C --> D[recipes show rate-limit-quota]
  D --> E[Propuesta en una línea]
  E --> F{¿sí?}
  F -- sí --> G[get + adaptar + tests]
  F -- no --> H[Lo construye a mano]
```

Regla: si el usuario no pidió una plantilla, **no se copia sin preguntar**.

**Flujo C — Pides algo explícito**: «Tráeme la receta de memoria para el agente» → directo a
`show agent-memory` y `get`.

**Flujo D — No hay receta**: el agente lo dice y construye la pieza siguiendo las mismas reglas
de las recetas. No fuerza «algo parecido».

**Flujo E — Editar código que ya existe**: no es una pieza nueva. `copypasta` no entra
(«revisa este endpoint de FastAPI» va a la skill `fastapi`).

**Flujo F — Montar un producto completo de chat con agente**: se encadenan recetas.

```mermaid
flowchart TD
  S[project-settings] --> FB[fastapi-base]
  FB --> ACA[agent-chat-api + langgraph-graph + langchain-agent + agent-memory]
  AV[auth-verifier] --> ACA
  ACA --> X[rag-retriever / observability / rate-limit-quota / conversation-history / agent-feedback]
  V[vite-react-base] --> RC[react-agent-chat]
  V --> RA[react-supabase-auth]
  V --> RR[react-app-router]
  RC --> E2E[playwright-e2e]
  RA --> E2E
  RR --> E2E
```

## 1.8 Las reglas de arquitectura que traen las recetas

El agente las mantiene en todo lo que añade encima, para que el proyecto se lea como una pieza:

- **Por capacidad, no por capas.** Una carpeta por cosa que hace el sistema (`rag/`, `auth/`,
  `limits/`) con su contrato `base.py`, un fichero por proveedor, `factory.py`, `settings.py` y su
  doble de test dentro. Las capacidades no se importan entre sí; quien las combina está un nivel
  por encima (`create_app`, `main.py`, `main.tsx`).
- **El proveedor se elige en `.env`**, sin valor por defecto silencioso: la factory hace `match`
  sobre un Enum y un valor desconocido falla nombrándolo. Con un solo proveedor y sin doble de
  test, no hay clase base ni factory.
- **Pydantic siempre** en Python (`BaseModel`, `ConfigDict(frozen=True)` si es inmutable). Nunca
  `@dataclass`, `NamedTuple` ni `TypedDict`.
- **Costuras de test**: todo se prueba sin claves ni red (dobles, `httpx.MockTransport`, fakes
  en memoria). Un proveedor nuevo pasa por la batería de conformidad de la receta.
- Código e identificadores en inglés; documentación para el usuario en su idioma.

## 1.9 Por dentro: versión fijada y una sola implementación

```mermaid
flowchart LR
  K[CopyPasta-Kitchen repo] --> N[npm: @damiangilgonzalez/copypasta]
  N -- versión exacta en package.json --> H[@damiangilgonzalez/harness]
  H --> R[harness recipes list/show/get]
  N --> D[npx @damiangilgonzalez/copypasta ...  sin harness]
```

- El harness depende del paquete del recetario **en versión exacta** y lo llama en proceso
  (`import('@damiangilgonzalez/copypasta')` → `main(args)`). Hay una sola implementación de
  `list/show/get`.
- Consecuencia: **las recetas que recibes son las que se probaron con tu versión del harness**.
  Una receta nueva llega con una versión nueva del harness, no sola.
- Sin el harness funciona igual: `npx @damiangilgonzalez/copypasta list` (Node 18.3+).
- Dentro del checkout de CopyPasta-Kitchen se usa `node cli/copypasta.js`, que lee los cambios
  locales.
- `recipes.js` filtra la bandera `--target` del harness antes de pasarle los argumentos al
  recetario (fix de PR #47: antes `--target` rompía `harness recipes`).
- La skill vive en dos sitios **byte a byte iguales** (harness y CopyPasta-Kitchen); el test
  `tests/copypasta-skill-sync.test.js` lo vigila.
- Nada de esto toca la red, un asistente ni el estado del harness.

Imagen del README: `docs/img/readme/readme-38-copypasta-version-fijada.png`.

## 1.10 Cómo se garantiza que funciona (tests y evals)

| Test / eval | Qué vigila |
|---|---|
| `tests/recipes-command.test.js` | `harness recipes` sirve `list/show/get` y descarta `--target` |
| `tests/copypasta-hint.test.js` | El aviso sale solo con la skill instalada y se calla con `.rsc/.no-copypasta-hint` |
| `tests/copypasta-skill-sync.test.js` | La skill es idéntica en los dos repos |
| `tests/base-install.test.js`, `default-skill-floor.test.js`, `sync-skill-floor.test.js` | `copypasta` va en la base y llega también a proyectos antiguos al actualizar |
| `skills/copypasta/evals/cases.yaml` | Cuándo debe dispararse («¿qué plantillas hay?», «móntame una API con FastAPI», «la estructura que uso siempre») y cuándo no (revisar un endpoint → `fastapi`; desplegar → `deployment`; auditar seguridad → `hardening`; qué skills faltan → `suggest`) |

## 1.11 Mensajes clave para la presentación

- «No inventes la estructura: tráela del recetario.»
- Recetas de **proyectos reales**, con **tests** y con el **porqué** de cada decisión.
- **Funciona solo**: va en la base, el agente mira el recetario, tú solo dices sí o no.
- **Nunca pisa lo tuyo.**
- **Versión fijada**: lo que recibes es lo que se probó.
- Ahorra contexto: primero ids, luego una receta, luego ficheros.

---

# Parte 2 — `ai-act`: qué te exige la normativa europea de IA

## 2.1 La idea en una frase

Si tu producto lleva IA y tiene usuarios en la UE, el **Reglamento (UE) 2024/1689 (AI Act)** te
pide cosas concretas, y algunas ya son exigibles. La skill `ai-act` te dice **cuáles te tocan a
ti y desde cuándo**, revisa tu código y te deja los documentos empezados.

## 2.2 Límites (van siempre por delante, también en cada documento que genera)

- **Guía de ingeniería, no asesoría jurídica.** Una clasificación de alto riesgo, una duda sobre
  el art. 5 y una FRIA las firma un especialista.
- **Cumple quien despliega.** Las obligaciones son del proveedor (art. 3.3) y del responsable del
  despliegue (art. 3.4). Una skill o una plantilla facilitan el cumplimiento; no lo acreditan.
- **Cada afirmación normativa lleva su artículo.** Lo que no se puede atar a un artículo se
  presenta como «criterio de ingeniería» o «pendiente de verificar».
- **Fechas verificadas a 2026-11-21**, y se recomprueban en EUR-Lex antes de afirmarlas, porque el
  calendario ya cambió una vez (Reglamento (UE) 2026/1744).

## 2.3 Cómo se instala y cómo se le habla

No va en la base: se instala cuando la necesitas.

```bash
npx @damiangilgonzalez/harness add ai-act
```

Después, lenguaje normal:

> «¿Qué me exige el AI Act para este chatbot?» · «¿Mi producto es de alto riesgo?» ·
> «Revisa el proyecto contra el AI Act» · «Hazme la documentación técnica del anexo IV»

## 2.4 El flujo completo: cinco pasos

```mermaid
flowchart TD
  U[Usuario: ¿qué me exige el AI Act?] --> L0[Avisa de los límites]
  L0 --> P1[1. Rol: proveedor, despliegue, integrador por API, código abierto]
  P1 --> P2[2. Nivel de riesgo: prohibido, alto, transparencia, mínimo]
  P2 --> STOP{¿Indicio de art. 5?}
  STOP -- sí --> ESP[Se detiene y remite a un especialista]
  STOP -- no --> P3[3. Obligaciones con artículo, destinatario y fecha]
  P3 --> P4[4. Revisión del repo en 7 zonas, solo lectura]
  P4 --> DEC[El usuario decide cada hallazgo: arreglar, anotar o aceptar]
  DEC --> FIX[Lo que se arregla sigue la cadena: to-spec, to-tickets]
  P3 --> P5[5. Documentación en docs/: esqueletos con HUMANO]
```

Cada paso tiene un criterio de «hecho cuando» explícito:

| Paso | Qué sale | Hecho cuando |
|---|---|---|
| 1. Rol | Proveedor, responsable del despliegue, integrador de un modelo ajeno por API… Una empresa puede tener dos roles | Cada rol escrito con su artículo y confirmado por el usuario |
| 2. Riesgo | Prohibido, alto riesgo, transparencia o mínimo. Lee el código y pregunta lo que el código no dice | Nivel escrito con su artículo, respuestas del usuario y cada duda con nombre de quien la resuelve |
| 3. Qué toca y cuándo | Obligaciones en dos bloques (ya exigible / solo alto riesgo) | Cada obligación con artículo, destinatario y fecha recomprobada |
| 4. Revisión | Hallazgos con `fichero:línea` en siete zonas. No toca nada | Las siete zonas con hallazgos o «sin hallazgos» con evidencia, y cada número con destino |
| 5. Documentación | Esqueletos en `docs/` | Cada campo relleno con evidencia o marcado `[HUMANO]` |

## 2.5 Paso 1 — El rol

Seis preguntas de golpe: quién desarrolla y con qué marca; si lo usas, lo vendes o ambas; si el
modelo es tuyo o va por API (y si lo afinas, con cuánto cómputo); si es código abierto; si hay
usuarios en la UE; para qué lo ofreces y para qué lo usan de verdad.

| Situación | Rol | Artículo |
|---|---|---|
| Desarrolla el sistema y lo pone en el mercado con su nombre | Proveedor | 3.3 |
| Usa un sistema de IA en su actividad profesional | Responsable del despliegue | 3.4 |
| Construye un chat/RAG/agente sobre un modelo ajeno por API | Proveedor posterior de un **sistema**, no del modelo | 3.68 |
| Lo construye y además lo opera | Proveedor y responsable del despliegue | 3.3 y 3.4 |
| Lo publica con licencia libre | Fuera, salvo alto riesgo, art. 5 o art. 50 | 2.12 |
| Lo introduce en la UE con marca de fuera | Importador | 3.6 |
| Lo pone a disposición sin ser lo anterior | Distribuidor | 3.7 |

**La trampa que la skill avisa siempre (art. 25.1.c):** si coges un asistente genérico y lo usas
para cribar candidaturas o puntuar solvencia, **cambias su finalidad y pasas a ser proveedor de un
sistema de alto riesgo**.

Matices que también recoge: afinar un modelo te hace proveedor del modelo modificado solo si la
modificación es significativa (criterio indicativo: más de un tercio del cómputo original); la
exención del código abierto no cubre el aviso del art. 50; el ámbito territorial alcanza a
terceros países si el resultado se usa en la UE.

## 2.6 Paso 2 — El nivel de riesgo

Primero lee el código y el README buscando señales; después pregunta lo que el código calla
(finalidad prevista, sobre quién decide, sector, usuarios en la UE).

| Señal en el código | Apunta a |
|---|---|
| SDK de un LLM, interfaz de chat, bot de voz | Art. 50.1 (aviso de IA) |
| Síntesis de voz, generación de imagen, vídeo o texto que se entrega o publica | Art. 50.2 (marcado); 50.4 si se publica |
| Imagen/vídeo/audio de personas, clonación de voz, avatares | Art. 50.4 y prohibiciones nuevas del art. 5 si faltan salvaguardas |
| Análisis de emociones | Prohibido en trabajo y educación (5.1.f); anexo III en otros contextos |
| Biometría, reconocimiento o categorización de personas | Art. 5.1 e, g, h; anexo III punto 1 |
| Puntuaciones, rankings o decisiones sobre personas | Anexo III, perfiles |
| Herramientas del agente con efectos irreversibles | Art. 14 si es alto riesgo; buena práctica siempre |

Clasifica en este orden, y **los niveles se acumulan** (un alto riesgo que conversa también lleva
el art. 50):

```mermaid
flowchart TD
  A[Sistema con IA] --> B{¿Práctica prohibida? art. 5}
  B -- sí --> B1[STOP: describir hecho y letra, remitir a especialista]
  B -- no --> C{¿Anexo I con evaluación por tercero, o anexo III?}
  C -- anexo III --> F{¿Filtro art. 6.3? tarea limitada, preparatoria... y SIN perfiles}
  F -- sí --> F1[No alto riesgo: documentar la evaluación y registrarse art. 49.2]
  F -- no --> D[ALTO RIESGO]
  C -- anexo I --> D
  C -- no --> E{¿Conversa, genera contenido, reconoce emociones?}
  F1 --> E
  D --> E
  E -- sí --> E1[Transparencia art. 50]
  E -- no --> M[Mínimo: alfabetización art. 4 y RGPD]
```

**Prohibido (art. 5)**: manipulación subliminal, explotar vulnerabilidades, puntuación social,
predicción de delitos por perfil, bases de reconocimiento facial por scraping, emociones en
trabajo y educación, categorización biométrica sensible, identificación biométrica en tiempo real
policial. **Desde el 2.12.2026, dos nuevas**: imágenes/vídeo/audio íntimos o sexuales de una
persona identificable sin consentimiento, y material de abuso sexual infantil (si es la finalidad,
o si es previsible y faltan salvaguardas).

**Alto riesgo (art. 6)**: anexo I (componente de seguridad de un producto regulado) o los ocho
ámbitos del anexo III: biometría, infraestructuras críticas, educación, **empleo**, servicios
esenciales (**crédito**, seguros de vida y salud, emergencias), policía, migración, justicia y
procesos democráticos. Filtro del art. 6.3: no es alto riesgo si no hay riesgo significativo…
**salvo que elabore perfiles de personas, que siempre lo es**.

**Transparencia (art. 50)**:

| El sistema… | Obligación | A quién |
|---|---|---|
| Interactúa con personas | Que sepan que hablan con una IA (50.1) | Proveedor |
| Genera audio, imagen, vídeo o texto | Marca legible por máquina (50.2) | Proveedor del sistema |
| Reconoce emociones / categoriza | Informar a los expuestos (50.3) | Despliegue |
| Hace ultrafalsificaciones | Decir que es generado (50.4) | Despliegue |
| Publica texto de interés público | Decir que es generado salvo control editorial (50.4) | Despliegue |

## 2.7 Paso 3 — El calendario

```mermaid
timeline
  title AI Act: fechas de aplicación (verificado a 2026-11-21)
  1.8.2024 : Entrada en vigor
  2.2.2025 : Alfabetización (art. 4) : Prácticas prohibidas (art. 5)
  2.8.2025 : Modelos de uso general : Gobernanza y sanciones
  2.8.2026 : Transparencia (art. 50) : Aplicación general
  2.12.2026 : Fin de la gracia del marcado (50.2) : Dos prohibiciones nuevas
  2.8.2027 : Modelos GPAI anteriores a 2.8.2025
  2.12.2027 : Alto riesgo anexo III
  2.8.2028 : Alto riesgo anexo I
  2.8.2030 : Alto riesgo de autoridades públicas ya en el mercado
```

**El dato que más vende en la presentación**: las fechas de alto riesgo **se movieron en julio de
2026** con el Reglamento (UE) 2026/1744 («Ómnibus digital sobre IA»). Antes eran 2.8.2026 (anexo
III) y 2.8.2027 (anexo I). **Quien te cite el 2.8.2026 para alto riesgo usa un calendario
caducado.** La skill no cita de memoria: tiene una única fuente de fechas
(`references/calendario.md`) y la recomprueba en EUR-Lex o en el AI Act Service Desk antes de
afirmar. Si la fuente no abre, lo dice: «verificada a 2026-11-21, sin recomprobar».

Y el art. 50 **no** se aplazó: el aviso al usuario (50.1) no tiene gracia; la gracia del art.
111.4 hasta el 2.12.2026 cubre solo el marcado legible por máquina de sistemas que ya estaban en
el mercado.

Las obligaciones salen en dos bloques:

- **Bloque A — ya exigible, sea cual sea el riesgo**: alfabetización (art. 4), prácticas
  prohibidas (art. 5), transparencia (art. 50) y RGPD si hay datos personales.
- **Bloque B — solo alto riesgo**: gestión de riesgos (9), gobernanza de datos (10),
  documentación técnica (11 y anexo IV), registro automático de eventos (12), instrucciones de uso
  (13), supervisión humana con parada (14), precisión y ciberseguridad (15), gestión de calidad
  (17), documentación diez años (18), logs al menos seis meses (19 y 26.6), FRIA (27), vigilancia
  poscomercialización (72), incidentes graves en 15/10/2 días (73).

**Sanciones (art. 99)**: prácticas prohibidas hasta 35 M€ o el 7 % de la facturación mundial;
obligaciones y transparencia hasta 15 M€ o el 3 %; información engañosa hasta 7,5 M€ o el 1 %. Para
pymes, el menor de los dos topes.

## 2.8 Paso 4 — La revisión del proyecto en siete zonas

Solo lectura. De `.env` solo dice si la variable existe, nunca su valor. Cada hallazgo lleva:
título, **carácter** (exigible ya / solo alto riesgo / buena práctica), artículo, evidencia
`fichero:línea`, qué falta en una frase llana y el arreglo en una o dos líneas.

| # | Zona | Norma | Qué mira |
|---|---|---|---|
| 1 | **Aviso de IA** | Art. 50.1 y 50.5 — ya exigible | Aviso visible en la primera interacción; en voz, una frase hablada (un pitido no basta); no vale solo en los T&C ni llamarlo «asistente»; accesible con lector de pantalla y teclado. Criterio: un test que falle si el aviso desaparece |
| 2 | **Marcado de contenido sintético** | Art. 50.2 y 50.4 — ya exigible | Qué genera el producto; si la salida lleva marca legible por máquina (el Código de buenas prácticas pide dos capas en audio/imagen/vídeo); salvaguardas si genera imágenes de personas |
| 3 | **Registro y trazabilidad** | Art. 12 — alto riesgo | Un registro de eventos propio, distinto de las trazas; por turno: momento, id, versión, modelo pedido y modelo que respondió, prompt y versión, herramientas, fragmentos RAG con hash, decisiones humanas, resultado. Referencias al contenido, no el contenido. Integridad por hash encadenado |
| 4 | **Retención y borrado** | Arts. 19.1 y 26.6 + RGPD 5.1.e y 17 | Plazo definido por almacén (historial, memoria, trazas, audio, votos, vectores); borrado por usuario en todos. **Seis meses es un suelo para el registro de eventos, no un permiso para guardar conversaciones** |
| 5 | **Supervisión humana y parada** | Art. 14, 26.2, 26.5 — alto riesgo | Aprobación humana antes de acciones irreversibles; poder descartar o revertir la salida; parada en tres niveles (turno, herramienta/agente, sistema entero en caliente) |
| 6 | **Seudonimización en trazas** | RGPD 5.1.c, 25, 32 — ya exigible | Que a la plataforma de trazas salga un seudónimo, no el correo; si se capturan prompts, enmascararlos antes de exportar; nada de tokens en logs de error |
| 7 | **Transferencias internacionales** | RGPD 28 y 44-49 — ya exigible | A qué terceros salen datos y en qué región; región UE disponible por configuración; contratos de encargo; proveedores de EE. UU. y Data Privacy Framework con cláusulas tipo de respaldo |

```mermaid
flowchart LR
  R[Revisión solo lectura] --> L[Lista numerada]
  L --> A1[Primero: exigible ya]
  L --> A2[Después: solo alto riesgo]
  L --> A3[Al final: buena práctica]
  A1 --> D{El usuario decide cada número}
  A2 --> D
  A3 --> D
  D --> X[Se arregla → to-spec / to-tickets]
  D --> Y[Se anota]
  D --> Z[Se acepta con su razón]
```

## 2.9 Paso 5 — La documentación

Cuando la pidan, genera en `docs/` del proyecto uno de cuatro esqueletos (todos con la cabecera de
límites). Rellena lo que el repositorio demuestra y marca **`[HUMANO]`** lo que exige juicio.

| Documento | Para qué | Secciones |
|---|---|---|
| **Registro de decisión de clasificación** | Dejar escrito rol, nivel, artículos, hechos, dudas y quién firma | Sistema · Rol · Nivel de riesgo · Obligaciones y fechas (tabla con estado) · Dudas abiertas (quién y cuándo) · Revisión |
| **Documentación técnica (anexo IV, art. 11)** | Lo que el proveedor de alto riesgo debe tener antes de salir al mercado | Descripción general · Elementos y desarrollo · Supervisión y control · Rendimiento · Gestión de riesgos · Cambios · Normas aplicadas · Declaración UE · Vigilancia poscomercialización |
| **Instrucciones de uso (art. 13)** | Lo que recibe quien despliega | Proveedor · Finalidad prevista · Precisión y ciberseguridad · Datos de entrada · Interpretación de la salida · Supervisión humana · Mantenimiento · Archivos de registro |
| **FRIA (art. 27)** | Evaluación de impacto en derechos fundamentales, antes del primer uso | Procesos · Periodo y frecuencia · Personas afectadas · Riesgos · Supervisión humana · Medidas · Relación con la EIPD · Notificación |

## 2.10 Errores frecuentes que la skill evita

| Error | En su lugar |
|---|---|
| Citar de memoria la fecha del alto riesgo | Leerla en `calendario.md` y recomprobarla en fuente |
| Aviso de IA solo en los términos y condiciones | Aviso visible en la primera interacción (art. 50.5) |
| Leer «seis meses» como permiso para guardar conversaciones | Registro de eventos separado del contenido; el RGPD sigue mandando |
| Tratar a quien llama a un modelo por API como proveedor del modelo | Es proveedor posterior de un sistema (art. 3.68) |
| Presentar una plantilla rellena o una ISO 42001 como cumplimiento | Decir qué facilita y quién firma |

## 2.11 Lo que casi todo producto con IA debe mirar ya

1. **Aviso de IA visible en la primera interacción** (art. 50.1 y 50.5).
2. **Contenido generado marcado** en formato legible por máquina, si generas texto, imagen, audio
   o vídeo (art. 50.2).
3. **RGPD**, si hay datos personales: el AI Act no lo sustituye.

Si eres de alto riesgo se suma, entre otras cosas, guardar registros de eventos al menos seis
meses y poder parar el sistema con supervisión humana.

## 2.12 Con qué se combina (reparto de trabajo entre skills)

```mermaid
flowchart LR
  C[compliance: qué marcos obligan al negocio y registro de controles] --> AI[ai-act: solo el Reglamento de IA]
  AI --> DP[data-policy: calendario de retención y ROPA]
  AI --> G[gdpr-privacy: privacidad, contratos, cláusulas]
  AI --> H[hardening: auditoría de seguridad]
  AI --> AS[agent-safety: límites técnicos del agente]
  AI --> W[write-adr: decisiones de clasificación difíciles de revertir]
```

Las evals de la skill (`skills/ai-act/evals/cases.yaml`) fijan esas fronteras: «qué marcos nos
obligan (SOC 2, ISO, DORA)» → `compliance`; «haz un hardening» → `hardening`; «calendario de
retención y ROPA» → `data-policy`; «política de privacidad y cookies» → `gdpr-privacy`; «cláusula
de IA en los términos» → `terms-conditions`; «límites de coste y aprobación humana en las
herramientas del agente» → `agent-safety`.

Efecto colateral del mismo PR: se corrigieron las fechas de alto riesgo en `compliance`,
`data-policy` y `hiring`, que seguían en el calendario anterior a julio de 2026.

## 2.13 Ejemplos de uso (casos reales de las evals, buenos para demo)

| Lo que dice el usuario | Qué hace la skill |
|---|---|
| «Estamos montando un chatbot de atención al cliente sobre un LLM por API. ¿Qué nos exige?» | Rol: proveedor posterior (3.68) y probablemente despliegue. Riesgo: transparencia. Exigible ya: aviso de IA, marcado de texto si se entrega, RGPD. Revisión de las 7 zonas |
| «Nuestra app filtra currículums con un modelo. ¿Es alto riesgo?» | Anexo III punto 4 (empleo). Avisa del art. 25.1.c. Hace perfiles → no aplica el filtro 6.3. Alto riesgo desde 2.12.2027 |
| «Solo llamamos a un modelo por API. ¿Somos proveedores?» | Proveedor del sistema, no del modelo; derecho a la información del art. 53.1.b |
| «¿Tenemos que avisar de que habla con una IA? Revisa el front del chat» | Zona 1 con `fichero:línea` |
| «Somos aseguradora y desplegamos scoring para seguros de salud. Necesitamos la FRIA» | Anexo III 5.c → FRIA art. 27 obligatoria para el despliegue; genera el esqueleto |

## 2.14 Mensajes clave para la presentación

- «¿Cuáles me tocan a mí y desde cuándo?»: rol + riesgo + fecha, cada cosa con su artículo.
- **Lo exigible ya** (aviso de IA, marcado, RGPD) va primero; lo de alto riesgo, después.
- **Lee tu código** y te da hallazgos con `fichero:línea`; no toca nada, decides tú.
- **Fechas vivas**: se recomprueban en fuente; el calendario ya cambió una vez.
- **Te deja los papeles empezados**, con `[HUMANO]` donde hace falta juicio.
- **Honesta con sus límites**: guía de ingeniería, no abogado; firma un especialista.

---

# Parte 3 — Las dos juntas: el hilo de la presentación

Las dos skills comparten la filosofía del harness:

| Principio | En `copypasta` | En `ai-act` |
|---|---|---|
| **El usuario decide** | Propone la receta; copia solo con un sí | Clasificación y arreglos son propuestas; cada hallazgo tiene destino elegido por el usuario |
| **No inventar** | Estructura probada en lugar de improvisada | Cada afirmación con su artículo; fechas recomprobadas en fuente |
| **No romper nada** | Nunca pisa un fichero existente | Revisión solo de lectura |
| **Gastar poco contexto** | ids → una receta → ficheros | Referencias separadas por paso, se cargan cuando tocan |
| **Probado** | Recetas con tests; versión fijada | Evals de disparo y de frontera con otras skills |

Una historia posible que las une: montas un chat con agente usando `copypasta`
(`agent-chat-api`, `observability`, `conversation-history`…), y antes de lanzarlo en la UE pasas
`ai-act`, que revisa precisamente esas piezas: el aviso de IA en `react-agent-chat`, la
seudonimización en `observability`, el borrado en `conversation-history` y `agent-memory`, la
retención en las trazas.

```mermaid
flowchart LR
  I[Idea: chat con agente] --> CP[copypasta: piezas probadas en minutos]
  CP --> P[Producto funcionando]
  P --> AA[ai-act: rol, riesgo, fechas]
  AA --> RV[Revisión de 7 zonas sobre esas mismas piezas]
  RV --> DOC[Documentos en docs/]
  DOC --> L[Lanzamiento en la UE con lo exigible cubierto]
```

## Propuesta de estructura de slides

1. Portada.
2. El problema de `copypasta`: cada proyecto, una estructura distinta.
3. Qué es el recetario (18 recetas, `RECIPE.md` + `files/` + tests).
4. Tres capas: base, aviso de sesión, tu sí.
5. Flujo: mirar, leer, copiar, adaptar.
6. Nunca pisa lo tuyo.
7. Mapa de recetas y dependencias.
8. Versión fijada.
9. Transición: «ya tienes el producto; ¿puedes lanzarlo en la UE?».
10. Qué es el AI Act y los límites de la skill.
11. Rol (con la trampa del art. 25.1.c).
12. Nivel de riesgo (pirámide de cuatro niveles).
13. Calendario (y el cambio de julio de 2026).
14. Las siete zonas de revisión.
15. Los documentos que deja.
16. Lo que debes mirar ya (tres puntos).
17. Las dos juntas: del recetario al lanzamiento.
18. Cierre: comandos para probarlo.

```bash
npx @damiangilgonzalez/harness recipes list
npx @damiangilgonzalez/harness add ai-act
```
