# Fondos y diagramas animados

Todo deck lleva un fondo animado y cada proceso se cuenta con un diagrama que avanza por clic con
`Build`. Un deck de cuadrículas quietas se percibe pobre; el movimiento bien medido da profundidad
sin quitar legibilidad. Los fragmentos de abajo están compilados contra el motor fijado en `SKILL.md`.

## Reglas del movimiento (obligatorias)

- **Un fondo por deck**, en `src/components/Fondo.tsx`, montado antes de `<Deck>` (el motor no pinta
  fondo propio en la diapositiva, así que se ve a través): `return (<><Fondo /><Deck>…</Deck></>)`.
- **Marca y alfa declarados**: la raíz lleva `data-fondo="nombre"` y `data-alfa-max="…"`, la suma
  de las opacidades que pueden coincidir en un punto. **Máximo 0.15.** `capturas.mjs` mide el texto
  contra esa mancha (con las del motor encima) y suspende si algún texto baja de 4.5:1.
- **`prefers-reduced-motion: reduce` → fondo quieto**, no más lento. `capturas.mjs` lo comprueba
  con dos capturas separadas en el tiempo.
- **Sin bloquear el hilo principal**: anima solo `transform` y `opacity`; el `blur` va fijo; en
  canvas, `requestAnimationFrame` (nunca `setInterval`), `devicePixelRatio` tope 2 y, si dibuja
  mucho, 20 fps.
- **Colores del tema**: solo `var(--primary)` con `color-mix`, nunca un hex, para que el contraste
  medido sea el del deck.
- Si algo del fondo no cabe en estas reglas, se quita el fondo; no se relajan las reglas.

## Fondos

### Fondo 1: malla de degradado lenta

Tres manchas grandes y desenfocadas que derivan despacio. Sirve para casi todo.

```tsx
// src/components/Fondo.tsx
const css = `
.fondo{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.fondo i{position:absolute;width:60vmax;height:60vmax;border-radius:50%;filter:blur(90px);
  will-change:transform;animation:fondo-deriva 30s ease-in-out infinite alternate}
.fondo i:nth-child(1){left:-20vmax;top:-25vmax;background:color-mix(in srgb,var(--primary) 6%,transparent)}
.fondo i:nth-child(2){right:-25vmax;top:10vmax;background:color-mix(in srgb,var(--primary) 5%,transparent);animation-duration:38s;animation-delay:-9s}
.fondo i:nth-child(3){left:15vmax;bottom:-35vmax;background:color-mix(in srgb,var(--primary) 4%,transparent);animation-duration:46s;animation-delay:-20s}
@keyframes fondo-deriva{to{transform:translate3d(8vmax,5vmax,0) scale(1.15)}}
@media (prefers-reduced-motion:reduce){.fondo i{animation:none}}
`;

export default function Fondo() {
  return (
    <div className="fondo" data-fondo="malla" data-alfa-max="0.15" aria-hidden="true">
      <style>{css}</style>
      <i /><i /><i />
    </div>
  );
}
```

**Coste**: bajo. Cada mancha es una capa de GPU rasterizada una vez; solo se mueve `transform`.
**Cuándo no**: si el deck ya lleva una ilustración a pantalla completa o una foto de fondo.

### Fondo 2: partículas

Puntos pequeños que flotan y se unen con una línea tenue cuando se acercan. Encaja con temas de
red, datos y tecnología.

```tsx
// src/components/Fondo.tsx
import { useEffect, useRef } from 'react';

const N = 60;

export default function Fondo() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
    const color = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    const ps = Array.from({ length: N }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.00004, vy: (Math.random() - 0.5) * 0.00004,
    }));
    let w = 0, h = 0, raf = 0, t0 = 0;

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const pintar = (dt: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color; ctx.strokeStyle = color;
      for (const p of ps) {
        if (!quieto.matches) { p.x = (p.x + p.vx * dt + 1) % 1; p.y = (p.y + p.vy * dt + 1) % 1; }
        ctx.globalAlpha = 0.09;
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.06; ctx.lineWidth = 1;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const dx = (ps[i].x - ps[j].x) * w, dy = (ps[i].y - ps[j].y) * h;
        if (dx * dx + dy * dy < 160 * 160) {
          ctx.beginPath(); ctx.moveTo(ps[i].x * w, ps[i].y * h); ctx.lineTo(ps[j].x * w, ps[j].y * h); ctx.stroke();
        }
      }
    };
    const bucle = (t: number) => { pintar(t - t0); t0 = t; raf = requestAnimationFrame(bucle); };
    const arrancar = () => {
      cancelAnimationFrame(raf); medir();
      if (quieto.matches) pintar(0); else { t0 = performance.now(); raf = requestAnimationFrame(bucle); }
    };
    arrancar();
    window.addEventListener('resize', arrancar);
    quieto.addEventListener('change', arrancar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', arrancar);
      quieto.removeEventListener('change', arrancar);
    };
  }, []);
  return (
    <canvas ref={ref} data-fondo="particulas" data-alfa-max="0.15" aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />
  );
}
```

**Coste**: medio. Unas 1 800 comparaciones por fotograma con 60 puntos; con `N` mayor de 100 baja a
20 fps o quita las líneas. El navegador pausa `requestAnimationFrame` en pestañas ocultas.
**Cuándo no**: en móviles modestos o si el deck se proyecta con un equipo lento; usa el 1 o el 5.

### Fondo 3: rejilla con barrido de luz

Una rejilla fina que se desvanece hacia los bordes y una luz que la recorre muy despacio. El grano
(el «ruido») ya lo pone el motor con `--grain`; no se duplica. Encaja con producto, código y datos.

```tsx
// src/components/Fondo.tsx
const css = `
.fondo{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.fondo::before{content:'';position:absolute;inset:0;background-size:64px 64px;
  background-image:linear-gradient(color-mix(in srgb,var(--primary) 7%,transparent) 1px,transparent 1px),
    linear-gradient(90deg,color-mix(in srgb,var(--primary) 7%,transparent) 1px,transparent 1px);
  -webkit-mask-image:radial-gradient(70% 70% at 50% 40%,#000 30%,transparent 100%);
  mask-image:radial-gradient(70% 70% at 50% 40%,#000 30%,transparent 100%)}
.fondo::after{content:'';position:absolute;left:-30%;top:-30%;width:60%;height:60%;will-change:transform;
  background:radial-gradient(closest-side,color-mix(in srgb,var(--primary) 8%,transparent),transparent);
  animation:fondo-barrido 24s ease-in-out infinite alternate}
@keyframes fondo-barrido{to{transform:translate3d(150%,120%,0)}}
@media (prefers-reduced-motion:reduce){.fondo::after{animation:none}}
`;

export default function Fondo() {
  return (
    <div className="fondo" data-fondo="rejilla" data-alfa-max="0.15" aria-hidden="true">
      <style>{css}</style>
    </div>
  );
}
```

**Coste**: bajo. Solo se mueve una capa; la rejilla es estática.
**Cuándo no**: con diagramas de líneas finas o tablas densas, porque la rejilla compite con ellos.

### Fondo 4: glifos ASCII

Una malla de caracteres cuya intensidad sigue una onda lenta. Recuerda a la landing del repo y
encaja con terminal, código y agentes. Dibujo propio, sin copiar ninguna librería.

```tsx
// src/components/Fondo.tsx
import { useEffect, useRef } from 'react';

const RAMPA = ' .:-=+*#';
const CELDA = 18;

export default function Fondo() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
    const color = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    let w = 0, h = 0, raf = 0, ultimo = 0;

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${CELDA - 4}px ui-monospace, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    };
    const pintar = (t: number) => {
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = color;
      for (let y = CELDA; y < h; y += CELDA) for (let x = CELDA; x < w; x += CELDA) {
        const v = (Math.sin(x * 0.011 + t * 0.0004) + Math.sin(y * 0.014 - t * 0.0003) + Math.sin((x + y) * 0.007 + t * 0.0002) + 3) / 6;
        const c = RAMPA[Math.floor(v * v * (RAMPA.length - 1))];
        if (c === ' ') continue;
        ctx.globalAlpha = 0.05 + 0.1 * v;
        ctx.fillText(c, x, y);
      }
    };
    const bucle = (t: number) => {
      if (t - ultimo > 50) { pintar(t); ultimo = t; }
      raf = requestAnimationFrame(bucle);
    };
    const arrancar = () => {
      cancelAnimationFrame(raf); medir();
      if (quieto.matches) pintar(0); else raf = requestAnimationFrame(bucle);
    };
    arrancar();
    window.addEventListener('resize', arrancar);
    quieto.addEventListener('change', arrancar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', arrancar);
      quieto.removeEventListener('change', arrancar);
    };
  }, []);
  return (
    <canvas ref={ref} data-fondo="ascii" data-alfa-max="0.15" aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />
  );
}
```

**Coste**: medio. Unas 3 600 llamadas de texto por fotograma a 1440×810, limitadas a 20 fps.
**Cuándo no**: si la audiencia no es técnica o el deck lleva mucho texto: el patrón de letras compite
con la lectura.

### Fondo 5: aurora de bandas

Dos bandas de luz muy suaves que giran una vuelta cada 90 segundos. Es el más discreto.

```tsx
// src/components/Fondo.tsx
const css = `
.fondo{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.fondo b{position:absolute;left:50%;top:50%;width:140vmax;height:140vmax;margin:-70vmax 0 0 -70vmax;
  filter:blur(60px);will-change:transform;animation:fondo-gira 90s linear infinite;
  background:conic-gradient(from 0deg,transparent 0 10%,color-mix(in srgb,var(--primary) 12%,transparent) 18%,
    transparent 30% 55%,color-mix(in srgb,var(--primary) 9%,transparent) 66%,transparent 80%)}
@keyframes fondo-gira{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.fondo b{animation:none}}
`;

export default function Fondo() {
  return (
    <div className="fondo" data-fondo="aurora" data-alfa-max="0.12" aria-hidden="true">
      <style>{css}</style>
      <b />
    </div>
  );
}
```

**Coste**: bajo a medio. Una capa enorme que el compositor gira; ocupa memoria de GPU (unos 16 MB).
**Cuándo no**: en equipos con poca memoria de vídeo o si el tema es muy claro y pide un fondo plano.

## Diagramas con `Build`

El motor reparte los clics con `registerMax(n)`: un componente que lee `clicks` de `useDeck()` debe
registrar cuántos pasos tiene, o las flechas del teclado saltan a la siguiente diapositiva sin
mostrarlos. `Build at={n}` ya lo hace solo. En miniaturas `clicks` vale 9999 y todo aparece.

### Diagrama: flujo que se ilumina

Cada clic enciende el siguiente paso; los apagados siguen legibles (`--fg-faint`).

```tsx
// src/components/FlujoIlumina.tsx
import { Fragment, useEffect } from 'react';
import { useDeck } from '../deck/DeckContext';

const css = `.diag *{transition:background-color var(--dur) var(--ease),color var(--dur) var(--ease),
  border-color var(--dur) var(--ease),box-shadow var(--dur) var(--ease)}
@media (prefers-reduced-motion:reduce){.diag *{transition:none}}`;

export default function FlujoIlumina({ pasos }: { pasos: string[] }) {
  const { clicks, registerMax } = useDeck();
  useEffect(() => { registerMax?.(pasos.length - 1); }, [pasos.length, registerMax]);
  return (
    <div className="diag" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 'var(--gutter-y)' }}>
      <style>{css}</style>
      {pasos.map((p, i) => {
        const on = clicks >= i;
        return (
          <Fragment key={p}>
            <div style={{
              padding: '14px 20px', borderRadius: 'var(--radius)',
              border: `1px solid ${on ? 'var(--primary)' : 'var(--hair)'}`,
              background: on ? 'color-mix(in srgb, var(--primary) 16%, var(--surface))' : 'var(--surface)',
              color: on ? 'var(--fg)' : 'var(--fg-faint)',
              boxShadow: clicks === i ? 'var(--glow)' : 'none',
            }}>{p}</div>
            {i < pasos.length - 1 && (
              <span aria-hidden="true" style={{ fontSize: 22, color: clicks > i ? 'var(--primary)' : 'var(--hair)' }}>→</span>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
```

Uso: `<FlujoIlumina pasos={['Cliente', 'Tu servidor', 'El proveedor', 'Webhook']} />`. Hecho cuando
cada clic enciende un paso y retroceder lo apaga.

### Diagrama: punto que viaja por la flecha

Un punto recorre la flecha en el clic 1 (la petición) y vuelve en el 2 (la respuesta). Con
`prefers-reduced-motion` el punto salta sin recorrido.

```tsx
// src/components/PuntoViaja.tsx
import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useDeck } from '../deck/DeckContext';

export default function PuntoViaja({ de, a }: { de: string; a: string }) {
  const { clicks, registerMax } = useDeck();
  const quieto = useReducedMotion();
  useEffect(() => { registerMax?.(2); }, [registerMax]);
  const caja = { fill: 'var(--surface-2)', stroke: 'var(--hair)', rx: 14 };
  const texto = { fill: 'var(--fg)', fontSize: 20, textAnchor: 'middle' as const, dominantBaseline: 'middle' as const };
  return (
    <svg viewBox="0 0 640 140" role="img" aria-label={`${de} envía una petición a ${a} y recibe la respuesta`}
      style={{ width: 'min(760px, 100%)', marginTop: 'var(--gutter-y)' }}>
      <rect x="10" y="30" width="170" height="80" {...caja} />
      <text x="95" y="70" {...texto}>{de}</text>
      <rect x="460" y="30" width="170" height="80" {...caja} />
      <text x="545" y="70" {...texto}>{a}</text>
      <line x1="190" y1="70" x2="450" y2="70" stroke="var(--hair)" strokeWidth="2" strokeDasharray="6 8" />
      <motion.circle cy={70} r={9} initial={false}
        animate={{ cx: clicks === 1 ? 450 : 190, opacity: clicks >= 1 ? 1 : 0, fill: clicks >= 2 ? 'var(--fg)' : 'var(--primary)' }}
        transition={{ duration: quieto ? 0 : 1.1, ease: [0.16, 1, 0.3, 1] }} />
    </svg>
  );
}
```

Uso: `<PuntoViaja de="Tu app" a="La API" />` y, debajo, `<Build at={1}>` con la petición real y
`<Build at={2}>` con la respuesta real.

### Diagrama: capas que entran

Cada clic apila una capa, de abajo arriba (arquitectura, pila de producto, niveles).

```tsx
// src/components/Capas.tsx
import Build from '../deck/Build';

export default function Capas({ capas }: { capas: string[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 10, width: 'min(520px, 100%)', margin: 'var(--gutter-y) auto 0' }}>
      {capas.map((nombre, i) => (
        <Build key={nombre} at={i + 1}>
          <div style={{
            padding: '16px 20px', borderRadius: 'var(--radius)', color: 'var(--fg)',
            border: '1px solid var(--hair)',
            background: `color-mix(in srgb, var(--primary) ${10 + i * 6}%, var(--surface))`,
          }}>{nombre}</div>
        </Build>
      ))}
    </div>
  );
}
```

Uso: `<Capas capas={['Datos', 'Lógica', 'Interfaz']} />` (la primera es la de abajo y entra primero).

### Diagrama: antes y después

Un clic cambia el «antes» por el «después» en el mismo hueco, sin saltos de diseño.

```tsx
// src/components/AntesDespues.tsx
import { useEffect, type ReactNode } from 'react';
import { useDeck } from '../deck/DeckContext';

const css = `@media (prefers-reduced-motion:reduce){.antes-despues>*{transition:none !important}}`;

export default function AntesDespues({ antes, despues }: { antes: ReactNode; despues: ReactNode }) {
  const { clicks, registerMax } = useDeck();
  useEffect(() => { registerMax?.(1); }, [registerMax]);
  const capa = (visible: boolean) => ({
    gridArea: '1 / 1', opacity: visible ? 1 : 0, transform: visible ? 'none' : 'translateY(8px)',
    pointerEvents: visible ? 'auto' : 'none',
    transition: 'opacity var(--dur) var(--ease), transform var(--dur) var(--ease)',
  }) as const;
  return (
    <div className="antes-despues" style={{ display: 'grid' }}>
      <style>{css}</style>
      <div style={capa(clicks < 1)}>{antes}</div>
      <div style={capa(clicks >= 1)}>{despues}</div>
    </div>
  );
}
```

Uso: `<AntesDespues antes={<p>…</p>} despues={<p>…</p>} />`. Para un antes y después que no necesita
clic, `Contrast` del motor ya lo resuelve.

## Comprobar

`node <skill>/scripts/capturas.mjs` termina con `fondo:` (nombre y alfa), `fondo con reduced-motion:
quieto`, `contraste sobre el fondo: ok` y `restos de la demo: ninguno`; sale con código 1 si algo
falla. Mira también las capturas: un fondo correcto en los números puede distraer de un titular.
