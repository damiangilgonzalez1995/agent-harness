export const spring = {
  snappy: { type: 'spring', stiffness: 400, damping: 30 }, // botones, chips
  soft: { type: 'spring', stiffness: 200, damping: 18 }, // tarjetas, píldoras
  heavy: { type: 'spring', stiffness: 80, damping: 20 }, // fondos, hojas grandes
} as const;

/** Entrada en cascada (§8.2): opacity, y, scale con muelle soft y 40 ms de retardo. */
export const enter = (i: number) => ({
  initial: { opacity: 0, y: 16, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { ...spring.soft, delay: i * 0.04 },
});
