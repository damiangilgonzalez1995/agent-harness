# Problemas y soluciones

Primero, siempre: `preparar.ps1 comprobar` (dice qué falta) y, si existe, `editor.py estado`.

## Instalación
- **«La ejecución de scripts está deshabilitada»**: usa exactamente `powershell -NoProfile -ExecutionPolicy Bypass -File "…\preparar.ps1" instalar` (solo afecta a esa orden).
- **Falta Node.js**: el instalador baja Node.js 22 portable de nodejs.org, comprobado con su sha256, a `%USERPROFILE%\.editor-video\node`.
- **Falta FFmpeg**: bájalo de https://www.gyan.dev/ffmpeg/builds/ (essentials), copia la carpeta `bin` a `%USERPROFILE%\.editor-video\ffmpeg` y repite `instalar`.
- **«Python» abre la Microsoft Store**: es un acceso directo falso de Windows; el instalador lo ignora y usa uv con un Python 3.12 propio.
- **Se corta a medias**: vuelve a lanzar la misma orden; salta lo hecho.
- **Sin internet o con un proxy de empresa**: npm, pip y las descargas fallarán. Inténtalo en otra red.
- **Quitarlo todo**: borra `%USERPROFILE%\.editor-video` y la carpeta `.claude\skills` de la carpeta de trabajo.

## Navegador de HyperFrames
- **«Chrome not found» al renderizar**: `node <hyperframes>/node_modules/hyperframes/bin/hyperframes.mjs browser ensure`. Si no se puede descargar, pon en `rutas.json` la clave `"chrome"` con la ruta de Chrome o de Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`).
- **«sub_timeline_script_failure» con gsap**: la composición carga GSAP de internet; copia `gsap.min.js` de `<hyperframes>/node_modules/gsap/dist/` junto al `index.html` y enlázalo en local (los scripts del set ya lo hacen).

## Whisper
- **Mensaje «CUDA no disponible, uso CPU»**: faltan las DLL de cuBLAS/cuDNN o la tarjeta falló al cargar. El editor sigue con el modelo `small` en CPU (más lento). Para arreglarlo: `instalar` otra vez con `nvidia-smi` funcionando.
- **El modelo no se descarga**: solo se usa Hugging Face. Comprueba la conexión y repite.
- **Transcribe mal nombres propios**: corrige el `.srt` a mano (o pide a Claude que lo haga) antes de quemarlo.

## FFmpeg
- **«No such filter: 'subtitles'»**: ese FFmpeg no trae libass. Usa la compilación de gyan.dev.
- **El corte de silencios se come palabras**: sube `--margen` (0,2) o baja `--umbral` (-45). Si deja demasiadas pausas, sube `--umbral` (-30) o baja `--minimo` (0,35).
- **Vídeo del móvil con la imagen girada**: FFmpeg respeta la rotación; si sale mal, expórtalo con `exportar --vertical`.
