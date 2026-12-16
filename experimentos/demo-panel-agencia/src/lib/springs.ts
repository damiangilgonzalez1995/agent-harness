import { formal } from './estilo';

/** Suave: muelles con algo de rebote. Formal: amortiguamiento crítico (sin rebote), más sobrio. */
export const spring = formal
  ? ({
      snappy: { type: 'spring', stiffness: 400, damping: 40 },
      soft: { type: 'spring', stiffness: 400, damping: 40 },
      heavy: { type: 'spring', stiffness: 300, damping: 36 },
    } as const)
  : ({
      snappy: { type: 'spring', stiffness: 400, damping: 30 }, // botones, chips, indicadores
      soft: { type: 'spring', stiffness: 200, damping: 18 }, // tarjetas, píldoras
      heavy: { type: 'spring', stiffness: 80, damping: 20 }, // fondos, hojas grandes
    } as const);

/** Entrada en cascada (§8.2): opacity y y 12→0 con muelle soft y 40 ms de retardo. Cada pieza anima SU opacidad
 *  (no el contenedor), para no convertir al padre en raíz de backdrop y dejar el cristal plano. */
export const enter = (i: number) => ({
  initial: { opacity: 0, y: formal ? 6 : 12 },
  animate: { opacity: 1, y: 0 },
  transition: { ...spring.soft, delay: i * (formal ? 0.025 : 0.04) },
});

export const tap = { whileTap: { scale: formal ? 0.98 : 0.96 }, transition: spring.snappy } as const;

/** Elevación al pasar por encima (px hacia arriba). */
export const lift = formal ? -1 : -3;
