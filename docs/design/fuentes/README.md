# Fuentes de los diagramas

Cada `.html` de esta carpeta es la fuente de una imagen de la documentación. Es autocontenido
(estilos, iconos Lucide en línea y fuentes de Google por enlace) y declara su lienzo y su destino en
`<meta name="render" content="ANCHOxALTO ruta.png">`.

## Regenerar

```bash
node docs/design/fuentes/render.mjs                    # todas
node docs/design/fuentes/render.mjs readme-04-metodo   # una (nombre sin .html)
```

Hace falta Chrome. El script lo busca en la ruta habitual de Windows o macOS, o como
`google-chrome` / `chromium` en Linux; si está en otro sitio, `CHROME=/ruta/al/chrome`. Necesita red
para las fuentes de Google. Renderiza a 2× con `?render`, que apaga la animación de entrada.
`readme-04-metodo` se copia también a `docs/img/05-mapa-implementacion.png`.

## Editar

- Abre el HTML en el navegador: se escala a la ventana y los conectores se recalculan solos.
- Los conectores se definen en `window.LINKS` (de qué nodo y lado salen, a cuál llegan); no se
  dibujan a mano.
- Rejilla de 8 px, texto de 24 px o más, iconos solo de Lucide. Paleta y tipografía, en
  [`../brief-imagenes.md`](../brief-imagenes.md).
- Si cambia el método (`WORKFLOW_GATE_TEXT` en `targets/hook-once.mjs`) o una cifra de
  `manifest.json`, se corrige aquí y se vuelve a renderizar.
