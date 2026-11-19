# Cómo funciona el editor (en llano)

Grabas un vídeo, lo dejas en una carpeta y le dices a Claude «edítalo». Claude no mira el vídeo entero:
lo convierte en texto, decide sobre el texto qué cortar y qué poner, te enseña una propuesta y, cuando
dices «sí», lo monta. Todo pasa en tu ordenador; no se sube nada a internet.

## Las herramientas (una línea cada una)
- **Whisper**: escucha el vídeo y escribe lo que dices, palabra a palabra y con su segundo exacto. Usa tu tarjeta gráfica.
- **FFmpeg**: la navaja suiza del vídeo. Corta, une, cambia el tamaño, quema los subtítulos y ajusta el volumen.
- **HyperFrames**: dibuja las animaciones (rótulos, titulares) como si fueran una página web y las graba en vídeo.
- **Efectos**: 51 efectos que siguen tu cara (zoom en una palabra, palabra gigante detrás de ti, color…).

Todo esto vive en `C:\Users\Usuario\.editor-video` (se instaló una vez con «prepara el editor»).

## El proceso
```mermaid
flowchart TD
  A[Grabas y dejas el clip en brutos] --> B[Se quitan los silencios]
  B --> C[Whisper escribe lo que dices]
  C --> D[Claude escribe el plan: gancho, cortes, subtítulos, efectos, animaciones]
  D --> E[Storyboard: una página con miniaturas para revisar]
  E --> F{¿Lo apruebas?}
  F -- Corrige algo --> D
  F -- Sí --> G[Montaje: cortes, efectos, animaciones y subtítulos]
  G --> H[exportados: clip_v1.mp4 en 1080x1920]
  H -- corrige: ... --> D
```

## Qué va en cada carpeta (`D:\Usuario\Documents\Editor IA`)
| Carpeta | Qué hay | ¿Quién la toca? |
|---|---|---|
| `brutos/` | Tus vídeos tal cual los grabas | Tú. Claude nunca borra ni cambia nada aquí |
| `referencias/` | 3-5 reels que te gustan y tu estilo apuntado (`mi-estilo.md`) | Tú pones los vídeos; Claude escribe el estilo |
| `trabajo/` | Lo intermedio de cada vídeo: el cortado, el texto, el plan, el storyboard | Claude. Se puede borrar cuando el vídeo esté bien |
| `exportados/` | Los vídeos terminados: `_v1`, `_v2`… nunca se pisan | Claude los crea, tú los publicas |
| `.claude/skills/` | Las instrucciones del editor para Claude | Nadie; se recopia al reinstalar |

## Las 4 frases para hablar con Claude
Abre una terminal, entra en la carpeta y arranca Claude: `cd "D:\Usuario\Documents\Editor IA"; claude`

1. **«prepara el editor»**: comprueba (o instala) las herramientas. Solo la primera vez o si algo falla.
2. **«aprende mi estilo»**: mira los reels de `referencias/` y apunta cómo te gusta editar. Una vez.
3. **«edita el último vídeo de brutos»**: hace todo el proceso y se para en el storyboard para que lo apruebes.
4. **«corrige: …»**: todas tus notas en un mensaje («quita la frase del principio, el gancho en amarillo…»). Sale otra versión.

## Cómo se borra todo
- Las herramientas y el modelo de voz (unos 3 GB): borra la carpeta `C:\Users\Usuario\.editor-video`.
- Tu editor: borra `D:\Usuario\Documents\Editor IA` (antes guarda lo que quieras de `exportados/`).
- No se instaló nada más en Windows ni en tus skills globales de Claude.
