# Ilustraciones de un deck

Lo que hace falta saber para meter imágenes generadas en el HTML único sin que se rompan ni lo hagan pesar de más. El paso a paso está en el Paso 2b del `SKILL.md`.

## Qué se ilustra y qué no

- **Sí**: la portada, los divisores de sección (`Section`) y una miniatura 3D por producto o concepto cuando el deck los enseña.
- **No**: diagramas (se hacen con SVG y `Build`, son datos y deben ser exactos), capturas de pantalla (se enseña la real), caras de personas reales ni logos.
- Una por idea, no una por diapositiva. Cuatro o cinco bien elegidas valen más que una en cada hoja.

## El prompt

`node <skill>/scripts/ilustraciones.mjs prompt "<sujeto>" --tema <tema>` devuelve el prompt con tres reglas que no se tocan:

1. Los colores salen del tema del deck (el mismo `--tema` o `--design-md` con el que se creó), nunca de memoria.
2. **Sin texto, sin letras, sin logos** (no escribe bien y rompe el deck en cuanto cambia el idioma). El texto va en la diapositiva.
3. Fondo transparente por defecto, para que se vea el fondo animado de detrás. Si la imagen va sobre un panel liso, `--fondo tema` y se quita `--transparent` del comando.

Solo cambia el sujeto entre una ilustración y otra. El mismo estilo en todas es lo que hace que parezcan un juego.

## Por qué en `src/ilustraciones/` y no en `public/`

El entregable es **un solo HTML** (`vite-plugin-singlefile`). Vite incrusta en él (en base64) lo que el código **importa**:

```tsx
import portada from './ilustraciones/portada.png';
// ...
<img src={portada} alt="" />
```

Lo que está en `public/` no se importa, se referencia por ruta absoluta (`/ilustraciones/portada.png`), y esa ruta no existe cuando el HTML se abre con doble clic desde un fichero: la imagen sale rota. Comprobado contra un deck real: el `src` de `public/` acaba en `file:///C:/ilustraciones/...` y no carga.

`crear-deck.mjs` deja `src/vite-env.d.ts` con `/// <reference types="vite/client" />`; sin él, `npx tsc --noEmit` rechaza el `import` de un `.png` (error TS2307).

`capturas.mjs` lo comprueba: cuenta las imágenes del documento que terminaron de cargar con ancho 0 y, si hay alguna, imprime `imágenes rotas:` y sale con código 1.

## Peso

El base64 pesa un tercio más que el fichero. Con 4 o 5 imágenes el HTML sigue siendo cómodo si cada una pesa lo normal:

- Tamaño: `--size 1K` para las miniaturas y los divisores; `2K` solo para la portada. 4K y 8K no aportan nada en una pantalla de proyector.
- Si un PNG pasa de unos 400 KB, conviértelo a WebP (`cwebp -q 82 entrada.png -o salida.webp`, o `sharp`) y cambia la extensión del `import`. Conserva la transparencia.
- Cada imagen se importa una sola vez; si se repite, se reutiliza la variable.

## Coste

Se cobra por imagen devuelta y no hay capa gratuita: 1K unos 0,03 $, 2K unos 0,05 $ (0,05 € es una buena cuenta de cabeza). Cinco ilustraciones, entre 0,15 y 0,25. Se dice antes de generar y se espera el sí. Prueba una en 1K, mira que el estilo encaja con el tema y genera el resto.

## Sin clave

Si `ilustraciones.mjs via` responde `ninguna`, el deck se hace igual: sin ilustraciones generadas, con tipografía, color y diagramas. Se dice en el resumen de entrega y se explica cómo activarlas. **No se pide la clave por el chat**: ni leerla de pantalla, ni pegarla en un fichero del deck, ni incluirla en una orden. La persona la pone en el `.env` del proyecto (que no se sube a git).
