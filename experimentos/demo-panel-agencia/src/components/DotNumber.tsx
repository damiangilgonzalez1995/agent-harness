import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect } from 'react';

const fmt = (v: number, d: number) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Cifra (Doto en la variante suave; Geist tabular en la formal, vía --font-dot) que cuenta hasta el valor nuevo. Motion 14 no trae AnimateNumber: animate() sobre un MotionValue. */
export function DotNumber({ value, decimals = 0, unit, unitLabel, size = 40 }: { value: number; decimals?: number; unit?: string; unitLabel?: string; size?: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => fmt(v, decimals));
  const reduce = useReducedMotion();
  useEffect(() => {
    const c = animate(mv, value, reduce ? { duration: 0 } : { duration: 0.7, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [value, reduce, mv]);
  return (
    <span className="dot-number" role="img" aria-label={`${fmt(value, decimals)} ${unitLabel ?? unit ?? ''}`.trim()}>
      <motion.span aria-hidden className="dot-digits" style={{ fontSize: `calc(${size}px * var(--num-scale))` }}>
        {text}
      </motion.span>
      {unit && <span aria-hidden className="unit">{unit}</span>}
    </span>
  );
}
