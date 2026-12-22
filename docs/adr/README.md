# Índice de ADR

Un ADR es una decisión de arquitectura ya tomada, con su razón y las alternativas que se descartaron. **Se leen antes de
tocar el área que cubren**, no después.

Reglas de esta carpeta:

- Formato MADR, un fichero por decisión: `ADR-NNN-titulo-en-kebab-case.md`.
- Un ADR **no se edita para cambiar de opinión**: se escribe uno nuevo que lo sustituye y el viejo se marca
  *Sustituido por ADR-NNN* con el enlace.
- Un ADR **no es un plan ni un diseño**. Los diseños y los planes viven en otro sitio y no sustituyen a un ADR.

## Por dónde empezar según lo que vayas a tocar

### Nombre y publicación

| ADR | De qué trata | Estado |
|---|---|---|
| [003](./ADR-003-renombre-agent-harness.md) | El proyecto pasa a llamarse agent-harness (paquete, comandos, repo y web). Fase 1 (lo visible) y fase 2 (`.rsc/` → `.agent-harness/`, `RSC_*`, marcas), las dos en la 1.4.0, con la migración automática de los proyectos ya instalados y los pasos manuales del renombre. Léelo antes de tocar nombres, rutas de estado o la publicación. | Aceptada |

### Catálogo e instalación

| ADR | De qué trata | Estado |
|---|---|---|
| [001](./ADR-001-entradas-externas-en-el-catalogo.md) | Las skills de terceros no se copian: se descargan al instalar, fijadas a un commit y verificadas por hash. Léelo antes de tocar `external/skills.json`, `scripts/lib/external*.js` o la parte de `ensureBase()` que instala skills externas. | Aceptada |

### Flujo de construir y gate

| ADR | De qué trata | Estado |
|---|---|---|
| [002](./ADR-002-superpowers-fuera-del-harness.md) | Superpowers sale del harness y lo sustituyen `tdd`, `diagnosing-bugs` y `codebase-design` de mattpocock/skills. Léelo antes de tocar el gate (`targets/hook-once.mjs`), `CODE_FLOW_FLOOR`, el onboarding o `RETIRED_PLUGINS`. | Aceptada |

### Retiradas o sustituidas

| ADR | Qué pasó |
|---|---|

## Cuándo hace falta un ADR nuevo

Un refactor estructural, un cambio de dependencia importante, una decisión de arquitectura o un cambio de contrato. La
prueba práctica: si dentro de seis meses alguien va a preguntar «¿por qué se hace así?» y la respuesta no está en el
código, hace falta un ADR.
