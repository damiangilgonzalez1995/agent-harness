import { useEffect } from 'react';
import { supportsSvgBackdrop } from '../lib/caps';

/**
 * Filtro SVG de lente con aberración cromática (tres desplazamientos distintos por canal).
 * La clase .has-lens se pone por JS DESPUÉS de montar el SVG (evita el parpadeo de §6.3) y solo en Chromium.
 */
export function LensFilter() {
  useEffect(() => {
    if (!supportsSvgBackdrop()) return;
    const id = requestAnimationFrame(() => document.documentElement.classList.add('has-lens'));
    return () => {
      cancelAnimationFrame(id);
      document.documentElement.classList.remove('has-lens');
    };
  }, []);
  const disp = (scale: number, result: string) => (
    <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" result={result} />
  );
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <filter id="lens" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.02 0.03" numOctaves="2" seed="7" result="map" />
        {disp(30, 'dr')}
        {disp(42, 'dg')}
        {disp(54, 'db')}
        <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
        <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
        <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
        <feBlend in="r" in2="g" mode="screen" result="rg" />
        <feBlend in="rg" in2="b" mode="screen" />
      </filter>
    </svg>
  );
}
