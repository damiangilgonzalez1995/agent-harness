// parallax.js: respaldo en JS para los navegadores sin `animation-timeline`.
//
// Hace exactamente lo que hace parallax.css: desplaza cada `.capa` en vertical con `transform`, según
// el progreso de la escena `[data-capas]` por la pantalla. Si el navegador ya soporta
// `animation-timeline`, no hace nada. Con `prefers-reduced-motion: reduce` no mueve nada.
//
// Uso: <script type="module" src="parallax.js"></script> (arranca solo al cargarse en un navegador).

export const limita = (v, min, max) => Math.min(max, Math.max(min, v));

/** 0 cuando la escena entra por abajo de la pantalla, 1 cuando sale por arriba. */
export function progreso(rect, altoVentana) {
  const total = altoVentana + rect.height;
  return total <= 0 ? 0.5 : limita((altoVentana - rect.top) / total, 0, 1);
}

/** Píxeles que se desplaza una capa de profundidad `prof` con la escena en el progreso `p`. */
export function desplazamiento(p, prof, rango) {
  return (limita(p, 0, 1) - 0.5) * 2 * rango * (1 - prof);
}

const numero = (texto, defecto) => {
  const n = parseFloat(texto);
  return Number.isFinite(n) ? n : defecto;
};

/** Arranca el respaldo. Devuelve una función que lo para y deja las capas donde estaban. */
export function iniciar(raiz = document, ventana = window) {
  const nada = () => {};
  if (ventana.CSS?.supports?.('animation-timeline: view()')) return nada; // lo hace el CSS
  const reducido = ventana.matchMedia('(prefers-reduced-motion: reduce)');

  const escenas = [...raiz.querySelectorAll('[data-capas]')].map((el) => ({ el, rango: 0, capas: [], visible: false }));
  if (!escenas.length) return nada;

  const medir = () => {
    for (const e of escenas) {
      e.rango = numero(ventana.getComputedStyle(e.el).getPropertyValue('--rango'), 0);
      e.capas = [...e.el.querySelectorAll('.capa')].map((el) => ({
        el,
        prof: numero(ventana.getComputedStyle(el).getPropertyValue('--prof'), 1),
      }));
    }
  };

  let pendiente = 0;
  const pintar = () => {
    pendiente = 0;
    // Primero se lee todo y después se escribe todo: así no se fuerza un layout por capa.
    const lecturas = escenas.filter((e) => e.visible).map((e) => [e, progreso(e.el.getBoundingClientRect(), ventana.innerHeight)]);
    for (const [e, p] of lecturas) {
      for (const c of e.capas) c.el.style.transform = `translate3d(0, ${desplazamiento(p, c.prof, e.rango).toFixed(1)}px, 0)`;
    }
  };
  const pedir = () => { if (!pendiente) pendiente = ventana.requestAnimationFrame(pintar); };
  const alRedimensionar = () => { medir(); pedir(); };

  const vigia = new ventana.IntersectionObserver((entradas) => {
    for (const en of entradas) escenas.find((e) => e.el === en.target).visible = en.isIntersecting;
    pedir();
  });

  let activo = false;
  const arrancar = () => {
    if (activo) return;
    activo = true;
    medir();
    for (const e of escenas) { e.el.dataset.capasJs = ''; vigia.observe(e.el); }
    ventana.addEventListener('scroll', pedir, { passive: true });
    ventana.addEventListener('resize', alRedimensionar, { passive: true });
  };
  const parar = () => {
    if (!activo) return;
    activo = false;
    vigia.disconnect();
    ventana.removeEventListener('scroll', pedir);
    ventana.removeEventListener('resize', alRedimensionar);
    if (pendiente) ventana.cancelAnimationFrame(pendiente);
    pendiente = 0;
    for (const e of escenas) {
      delete e.el.dataset.capasJs;
      for (const c of e.capas) c.el.style.transform = '';
    }
  };
  const segunPreferencia = () => (reducido.matches ? parar() : arrancar());

  reducido.addEventListener('change', segunPreferencia);
  segunPreferencia();
  return () => { reducido.removeEventListener('change', segunPreferencia); parar(); };
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => iniciar());
  else iniciar();
}
