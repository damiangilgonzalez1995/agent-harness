/** Fondo de bruma: niebla fría con una silueta grande muy desenfocada (SVG + CSS), estela y grano. Sin fotos ni WebGL. */
export function FondoBruma() {
  return (
    <div aria-hidden className="fondo-bruma">
      <div className="estela" />
      <div className="silueta">
        <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMax meet">
          {/* halo turquesa por detrás: el borde frío de la referencia */}
          <g className="halo" fill="#5ED6D0">
            <ellipse cx="300" cy="250" rx="150" ry="175" />
            <path d="M40 800 C60 600 170 500 300 500 C430 500 560 600 580 800 Z" />
          </g>
          <g className="cuerpo" fill="#122033">
            <ellipse cx="312" cy="262" rx="128" ry="150" />
            <rect x="262" y="380" width="96" height="120" rx="40" />
            <path d="M80 800 C95 620 190 520 312 520 C434 520 530 620 545 800 Z" />
          </g>
        </svg>
      </div>
      <div className="grain-layer" />
      {/* velo de lectura arriba */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgb(240 243 246 / .55) 0%, rgb(240 243 246 / 0) 38%)' }} />
    </div>
  );
}

/** Fondo nocturno: azul noche casi negro, un único brillo de color difuso que deriva despacio, y grano. */
export function FondoNocturna() {
  return (
    <div aria-hidden className="fondo-nocturna">
      <div className="brillo" />
      <div className="grain-layer" />
    </div>
  );
}
