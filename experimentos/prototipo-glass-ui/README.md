# Prototipo glass UI (DESECHABLE)

Prototipo de usar y tirar para ver la estética "cristal + gradientes fluidos + píldoras + cifras de puntos"
sobre una app ficticia de bienestar y audio llamada **Halo**. Sin tests ni arquitectura cuidada: no se reutiliza.

```bash
npm install
npm run dev   # http://localhost:5191
```

Variantes: `?variant=A` (Inicio), `B` (Reproductor), `C` (Métricas), `D` (Lienzo editorial).
Se cambian también con la barra negra flotante o con las teclas ← →.

Parámetros extra: `?bar=0` oculta la barra de variantes; `?nogl=1` fuerza el fondo CSS sin WebGL2.

Capturas de verificación en `capturas/` (script: `node shoot.mjs` con el servidor arrancado).
