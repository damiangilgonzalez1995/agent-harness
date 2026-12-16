import { MeshGradient } from '@paper-design/shaders-react';
import { useReducedMotion } from 'motion/react';
import { useState, type CSSProperties } from 'react';
import { hasWebGL2 } from '../lib/caps';

type Props = {
  colors: string[];
  speed?: number;
  distortion?: number;
  swirl?: number;
  grain?: boolean;
  veil?: string;
  style?: CSSProperties;
  className?: string;
};

/** Fondo fluido: MeshGradient (WebGL2) con fallback de capas CSS (§7.2), grano y velo encima. */
export function GradientBackdrop({ colors, speed = 0.2, distortion = 0.9, swirl = 0.6, grain = true, veil, style, className }: Props) {
  const reduce = useReducedMotion();
  const [gl] = useState(hasWebGL2);
  return (
    <div aria-hidden className={className} style={{ position: 'absolute', inset: 0, overflow: 'hidden', ...style }}>
      {gl ? (
        <MeshGradient
          colors={colors}
          distortion={distortion}
          swirl={swirl}
          grainMixer={0}
          grainOverlay={0}
          speed={reduce ? 0 : speed}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
      ) : (
        <div className="css-backdrop" style={{ background: colors[0] }}>
          {colors.slice(1).map((c, i) => (
            <i key={i} style={{ background: c }} />
          ))}
        </div>
      )}
      {grain && <div className="grain-layer" />}
      {veil && <div style={{ position: 'absolute', inset: 0, background: veil }} />}
    </div>
  );
}
