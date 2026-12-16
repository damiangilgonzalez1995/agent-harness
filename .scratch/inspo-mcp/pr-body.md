# ✨ feat(interfaz): Inspo MCP para ideas de diseño y regla de primero estático

## Qué faltaba

Cuando no se te ocurría cómo diseñar una pantalla, el agente tiraba de memoria, que es la media de todas las plantillas. [Inspo](https://inspomcp.dev) es un MCP gratuito (sin cuenta ni clave) con más de 800 webs reales que el agente puede consultar sin salir de la conversación. Faltaba que el harness supiera cuándo usarlo.

## Qué cambia

| Dónde | Antes | Ahora |
|---|---|---|
| Inicio de sesión (proyecto de front) | Solo el aviso de `/impeccable init` | Si Inspo está conectado, cómo usarlo. Si no, se ofrece una vez; un «no» crea `.rsc/.no-inspo` |
| `redesign` (galería) | 3 direcciones de estilo de memoria | Cada dirección anclada a 2 o 3 webs reales de Inspo |
| `design-loop` | Barras propuestas de memoria al decir *skip* | Primero lo que tiene el proyecto, después Inspo |
| `flujo-interfaz` | Sin salida para el bloqueo creativo | «No se me ocurre nada» → Inspo; técnica de autodescripción |
| Movimiento | Se animaba a la vez que se maquetaba | **Primero estático**: no se anima hasta aprobar la versión quieta |

```mermaid
flowchart LR
  A[Sesión en proyecto de front] --> B{¿Inspo conectado?}
  B -- sí --> C[Referencias antes de dibujar]
  B -- no --> D[Se ofrece una vez]
  D -- no --> E[.rsc/.no-inspo]
  C --> F[Versión estática] --> G[Críticos aprueban] --> H[Movimiento]
```

La detección busca Inspo en dos sitios:

- `~/.claude.json`: el ámbito de usuario y la entrada de este proyecto;
- el `.mcp.json` del proyecto.

Si la configuración no se puede leer, cuenta como no conectado y el hook sigue funcionando. `.no-inspo` es un opt-out de máquina, como `.no-context7`: conectar un MCP lo decide cada persona.

## Pruebas

- `tests/stack-hints.test.js` tiene 9 tests nuevos. Cubren:
  - Inspo en el ámbito de usuario, en la entrada del proyecto, en otro proyecto y en `.mcp.json`;
  - la clave del proyecto escrita con `/` o con otras mayúsculas;
  - un JSON roto;
  - los dos opt-outs;
  - un proyecto solo de backend.
- `npm test`: 1189 en verde y 59 fallos. Los 59 ya fallaban en la rama base sin estos cambios (symlinks sin permiso en Windows y módulos que faltan). Ninguno es nuevo.
- Hubo code-review en dos ejes (estándares y spec) y sus hallazgos se aplicaron en el segundo commit.

## Riesgo

Es una puerta de doble sentido: solo añade texto al aviso de inicio y a cuatro skills. No ejecuta `claude mcp add` ni cambia ninguna configuración. Se revierte con un `git revert` de los dos commits.
