import type { CSSProperties } from 'react';
import type { Proyecto } from '../data/mock';
import { seeded } from '../lib/caps';

/** Número estable a partir del id del proyecto. */
function semilla(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * Portada "con desenfoque de movimiento" hecha solo con CSS: fondo en degradado, una forma grande desenfocada y
 * dos estelas que se desenfocan poco y luego se estiran en horizontal (el blur estirado parece direccional).
 * Colores: tokens --cov-N-* de styles.css. Nada se anima: el blur es estático.
 */
export function Portada({ p, className = '', style }: { p: Proyecto; className?: string; style?: CSSProperties }) {
  const s = semilla(p.id);
  const r = seeded(s);
  const num = parseInt(p.id.replace(/\D/g, ''), 10);
  const n = ((Number.isNaN(num) ? s : num - 1) % 4) + 1; // p1, p2, p3, p4… recorren las cuatro combinaciones
  const v = (k: string) => `var(--cov-${n}-${k})`;
  const fx = 18 + r() * 50; // posición de la forma
  const fy = 20 + r() * 40;
  const e1 = 25 + r() * 40;
  const e2 = 50 + r() * 30;
  return (
    <div aria-hidden className={`portada ${className}`} style={{ background: `linear-gradient(${120 + r() * 60}deg, ${v('a')} 10%, ${v('b')} 100%)`, ...style }}>
      <i className="forma" style={{ left: `${fx}%`, top: `${fy}%`, width: '58%', height: '95%', background: v('c'), opacity: 0.78, transform: 'translate(-50%, -30%)' }} />
      <i className="forma" style={{ left: `${100 - fx}%`, top: '85%', width: '46%', height: '70%', background: v('b'), opacity: 0.9, transform: 'translate(-50%, -50%)' }} />
      <i className="estela" style={{ left: '-10%', top: `${e1}%`, width: '34%', height: '16%', background: v('d'), opacity: 0.6, transform: 'scaleX(3.4)' }} />
      <i className="estela" style={{ left: '20%', top: `${e2}%`, width: '22%', height: '9%', background: v('c'), opacity: 0.5, transform: 'scaleX(4)' }} />
      <span className="grain-layer" />
    </div>
  );
}
