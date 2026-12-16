import { params } from './caps';

export type Estilo = 'suave' | 'formal' | 'bruma' | 'nocturna';

/** Orden del conmutador: Suave → Formal → Bruma → Nocturna. */
export const ESTILOS: Estilo[] = ['suave', 'formal', 'bruma', 'nocturna'];

/** Variante visual: ?estilo=formal | bruma | nocturna | suave (por defecto). Se fija al cargar; cambiarla recarga la página. */
const pedido = params.get('estilo') as Estilo | null;
export const estilo: Estilo = pedido && ESTILOS.includes(pedido) ? pedido : 'suave';
export const formal = estilo === 'formal';
/** Bruma: clara, niebla fría, cristal esmerilado y píldoras de color (app de hidratación). */
export const bruma = estilo === 'bruma';
/** Nocturna: oscura, un brillo difuso, portadas con desenfoque de movimiento (app de meditación). */
export const nocturna = estilo === 'nocturna';

// el atributo va en <html> antes del primer render: los tokens CSS cuelgan de él
document.documentElement.dataset.estilo = estilo;
if (nocturna) {
  document.documentElement.style.colorScheme = 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#070A12');
} else if (bruma) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#E4E8EC');
}

/** URL de otra variante conservando el resto de parámetros y la ruta (hash). */
export function urlEstilo(e: Estilo) {
  const p = new URLSearchParams(location.search);
  if (e === 'suave') p.delete('estilo');
  else p.set('estilo', e);
  const q = p.toString();
  return `${location.pathname}${q ? '?' + q : ''}${location.hash}`;
}
