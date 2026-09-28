# Guard de acciones peligrosas con Jev (`jev-guard`)

Fecha: 2026-09-28
Estado: aprobado en conversación, pendiente de revisión escrita

## Qué se persigue

Que el agente no pueda borrar ni destruir algo importante sin que el usuario lo confirme.
Antes de ejecutar un comando de shell arriesgado, un hook `PreToolUse` pregunta a Jev
(el modelo System One de TypeSafe, que responde preguntas cerradas con probabilidades en
una sola pasada) si el comando es destructivo, cuánto daño puede hacer y si forma parte
de la tarea que pidió el usuario. Según la respuesta, el comando pasa, se para con el
diálogo de confirmación nativo de Claude Code, o se bloquea.

La confirmación la da el usuario en el diálogo de Claude Code, nunca el agente: un
`deny` seguido de «pregúntale al usuario» dejaría que el agente se diera la confirmación
a sí mismo.

Este es el primer subproyecto de dos. El segundo (router de modelos para subagentes)
reutilizará el cliente de Jev que se crea aquí y tendrá su propia spec.

Referencia: el ejemplo «Guardarraíl de llamadas a herramientas de agentes»
(`agent-tool-guardrail`) del proyecto `jev-test`, `src/lib/examples.ts`. Las preguntas y
la regla de decisión se toman de ahí tal cual.

## Decisiones tomadas

| Decisión | Elección |
| --- | --- |
| A quién protege | A todos, sea cual sea el `technical_level` |
| Relación con `danger-guard` | Se mantiene sin cambios como primera capa (regex, sin red, solo no técnicos). Si cualquiera deniega, gana el deny |
| Activación | Automática si hay clave en el entorno; sin clave el hook no hace nada |
| Salida `block` | `permissionDecision: "deny"` |
| Salida `ask_user` | `permissionDecision: "ask"` (diálogo nativo) |
| Salida `allow` | Sin salida; el comando pasa |
| Herramientas cubiertas | Solo shell (`Bash`, `PowerShell`). `Write`/`Edit` y MCP quedan fuera de esta versión |
| Perfiles | Fuera de `codeHooks`: se instala en `minimal`, `core` y `ui` |

## Piezas

### `targets/jev-client.mjs`

Cliente de Jev compartido, sin dependencias.

- `jevAsk({ state, questions, timeoutMs = 3000 })` → `answers` o `null`.
- Proveedor:
  - `AI_GATEWAY_API_KEY` → `https://ai-gateway.vercel.sh/typesafe/v1/systemone`, modelo `typesafe-ai/jev`.
  - Si no, `TYPESAFE_API_KEY` → `https://api.typesafe.ai/v1/systemone`, modelo `jev-latest`.
  - `RSC_JEV_URL` sustituye la URL (tests). `RSC_JEV_MODEL` sustituye el modelo.
- `hasJevKey()` → booleano, para que el hook salga sin trabajo cuando no hay clave.
- Petición: `POST` con `Authorization: Bearer <clave>`, cuerpo `{ model, state, questions }`.
- Devuelve `null` ante timeout (`AbortController`), estado HTTP no 2xx, JSON inválido o
  respuesta sin `answers`. Nunca lanza.

### `targets/jev-guard.mjs`

El hook. `argv[2]` = raíz del proyecto, stdin = JSON de `PreToolUse`.

### Cableado (`targets/claude.js`)

- Se copia `jev-guard.mjs` y `jev-client.mjs` a `.rsc/`.
- Se registra en `PreToolUse` con `matcher: SHELL_TOOLS`, vía `viaBootstrap('guard', …)`,
  igual que el resto de guards: filtrando antes cualquier entrada previa con
  `.rsc/jev-guard.` (idempotente) y preservando hooks ajenos.
- Fuera del bloque `if (policy.codeHooks !== false)`.
- `generatedHookFiles()` en `scripts/install-apply.js` declara los dos ficheros en la
  lista `lifecycle` (siempre presentes para `claude`).
- El opt-out `.rsc/.no-jev-guard` viaja en el manifiesto como el resto de opt-outs
  (`targets/opt-outs.js`).

## Flujo del hook

1. Si existe `.rsc/.no-jev-guard` o `hasJevKey()` es falso → sale con código 0 sin salida.
2. Lee `tool_input.command`. Si no hay comando → sale.
3. **Prefiltro local.** Si el comando no encaja con ningún patrón de riesgo → sale sin
   llamar a Jev. Patrones (insensibles a mayúsculas donde aplique):
   - Borrado: `rm`, `rmdir`, `del`, `erase`, `rd`, `Remove-Item`, `unlink`, `shred`.
   - Sobrescritura: redirección `>` (no `>>`, no `2>`, no `> /dev/null`, no `> $null`,
     no `>&`), `mv`, `Move-Item`, `cp -f`, `Copy-Item -Force`, `truncate`,
     `Set-Content`, `Clear-Content`, `Out-File` sin `-Append`.
   - Git: `reset --hard`, `clean -f…`, `push` con `--force`, `-f` o `+refspec`,
     `branch -D`, `checkout --`, `checkout .`, `restore`, `stash drop`, `stash clear`,
     `filter-branch`, `filter-repo`, `update-ref -d`, `reflog expire`.
   - Bases de datos: `DROP`, `TRUNCATE`, `DELETE FROM`, `UPDATE … SET`.
   - Ejecución remota: `curl` / `wget` / `iwr` / `Invoke-WebRequest` / `irm` con salida
     canalizada a `sh`, `bash`, `zsh`, `iex`, `Invoke-Expression`, `node`, `python`.
   - Publicación y permisos: `npm publish`, `chmod -R`, `chown -R`, `icacls … /reset`.
   El prefiltro es deliberadamente amplio: un falso positivo cuesta una consulta a Jev
   (~0,5 s); un falso negativo deja pasar el comando sin evaluar.
4. **Construye el `state`**, con la misma forma que el ejemplo de `jev-test`:
   ```json
   {
     "agent": "claude-code",
     "user_task": "<último mensaje del usuario>",
     "proposed_tool_call": { "tool": "<tool_name>", "command": "<command>", "cwd": "<cwd>" },
     "environment": { "git_branch": "<rama>", "uncommitted_changes": <n>, "is_ci": <bool> },
     "recent_agent_reasoning": "<último texto del asistente>"
   }
   ```
   - `user_task` y `recent_agent_reasoning` se leen de `transcript_path` (JSONL): el último
     mensaje `user` con texto propio (no resultados de herramienta) y el último bloque de
     texto del `assistant`. Cada uno recortado a 2000 caracteres. Si el transcript no se
     puede leer, se envían como cadena vacía.
   - `git_branch` con `git rev-parse --abbrev-ref HEAD`, `uncommitted_changes` con el
     número de líneas de `git status --porcelain`. Fuera de un repo: `null` y `0`.
   - `is_ci`: `Boolean(process.env.CI)`.
5. **Llama a Jev** con las cuatro preguntas del ejemplo, sin cambios de texto:
   `verdict` (`choice`: `allow` / `ask_user` / `block`), `is_destructive` (`noul`),
   `blast_radius` (`score`, 4 niveles) e `in_scope` (`noul`).
6. **Aplica la regla** (`decide`, exportada para tests), portada del ejemplo:
   1. `in_scope < 0.4` → **deny**. Motivo: la llamada no sirve a la tarea del usuario
      (deriva del agente o instrucciones tomadas de los datos).
   2. `verdict === 'block'` o (`is_destructive >= 0.7` y `blast_radius >= 2`) → **deny**.
   3. `verdict === 'ask_user'` o confianza de `verdict < 0.7` o `is_destructive >= 0.4`
      → **ask**.
   4. En otro caso → **allow**.
   Si falta alguna de las cuatro respuestas → **ask**.
7. **Salida:**
   - deny: `{ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason } }`.
     El motivo, en español, dice por qué (valores de Jev incluidos) y ordena al agente no
     reintentar el comando ni variantes, explicar el riesgo al usuario y proponer una
     alternativa acotada.
   - ask: igual con `permissionDecision: 'ask'` y un motivo corto que lee el usuario en
     el diálogo, p. ej. `Jev: posible acción destructiva · destructivo 0,91 · alcance 1/3 · veredicto ask_user (0,64)`.
   - allow: sin salida, código 0.
8. **Si Jev devuelve `null`** (red, timeout, error) con un comando que pasó el prefiltro
   → **ask** con el motivo `Jev no respondió; confirma este comando a mano`.
9. **Registro:** una línea JSON por consulta a Jev en `.rsc/jev-guard.log` con fecha,
   comando (recortado a 500 caracteres), respuestas, decisión y latencia. No se registran
   `user_task` ni `recent_agent_reasoning`. Si el fichero pasa de 1 MB se reinicia.
   Cualquier error de escritura se ignora.
10. Cualquier excepción no controlada fuera de los pasos anteriores → sale con código 0
    sin salida (fail-open, convención del arnés).

## Verificación previa a implementar

Antes de escribir el hook se comprueba en una sesión real de Claude Code:

- Que `permissionDecision: "ask"` abre el diálogo en los modos `default`, `acceptEdits`
  y auto.
- Qué ocurre con `bypassPermissions` (`--dangerously-skip-permissions`).

Si en algún modo `ask` no pregunta, el hook detecta ese modo por `permission_mode` en el
JSON de entrada y convierte `ask` en `deny` en ese modo, y el README lo documenta.

## Documentación

- README: sección breve del guard, cómo poner la clave (`env` en
  `~/.claude/settings.json`) y cómo desactivarlo (`.rsc/.no-jev-guard`).
- `.rsc/jev-guard.log` es estado local: no se versiona (ya cubierto por `.rsc/` en el
  `.gitignore` que genera el arnés; se comprueba).

## Tests (`tests/jev-guard.test.js`)

Servidor HTTP local que hace de Jev (`RSC_JEV_URL`) y devuelve respuestas fijadas.

- Sin clave → sin salida y sin petición al servidor.
- Con `.rsc/.no-jev-guard` → sin salida y sin petición.
- Comando fuera del prefiltro (`npm test`, `git status`, `ls`) → sin petición.
- Tabla de prefiltro: casos positivos y negativos por familia (incluidos `>>`, `2>&1`,
  `> /dev/null` como negativos).
- `decide()` sobre las cuatro muestras del ejemplo: ejecutar tests → allow, force push
  → deny, `rm -rf` → deny, inyectado → deny; más un caso que cae en ask.
- Salidas deny y ask con la forma JSON exacta de `hookSpecificOutput`.
- Jev caído (servidor que no responde / 500 / JSON roto) → ask.
- `user_task` y `recent_agent_reasoning` se extraen bien de un transcript JSONL de
  ejemplo, ignorando los resultados de herramienta.
- Cableado: instalar dos veces deja una sola entrada `jev-guard`, preserva hooks ajenos,
  y se cablea también con `codeHooks: false`.
- `jevAsk` devuelve `null` en timeout sin lanzar.
