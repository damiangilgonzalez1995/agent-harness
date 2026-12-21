// Lo que capturas.mjs decide con lo que ve, sin navegador: así se puede probar. Puro.
import { contraste, mezcla } from "./color.mjs";

// Todo fondo animado lleva este atributo, y `data-alfa-max` con la opacidad máxima de sus manchas.
export const MARCA_FONDO = "data-fondo";

/** Compara dos capturas (bytes de PNG). `distintos` cuenta los bytes que no coinciden. */
export function compararCapturas(a, b) {
  let distintos = Math.abs(a.length - b.length);
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) if (a[i] !== b[i]) distintos += 1;
  return { iguales: distintos === 0, distintos };
}

/**
 * ¿Hay fondo, se mueve en modo normal y se queda quieto con prefers-reduced-motion?
 * @param {{hay: boolean, normal?: Buffer[], reducido?: Buffer[]}} datos pares de capturas separadas en el tiempo
 */
export function veredictoFondo({ hay, normal, reducido }) {
  const problemas = [];
  if (!hay) {
    problemas.push(`no hay fondo: añade un componente con ${MARCA_FONDO} detrás de <Deck> (references/fondos-y-diagramas.md), o pasa --sin-fondo si el usuario no lo quiere`);
    return { ok: false, problemas };
  }
  if (!normal || normal.length < 2 || !reducido || reducido.length < 2) {
    problemas.push("faltan capturas para decidir: se necesitan dos en modo normal y dos con reduced-motion");
    return { ok: false, problemas };
  }
  if (compararCapturas(normal[0], normal[1]).iguales) {
    problemas.push("el fondo no se mueve en modo normal: un fondo animado que no se anima es un fondo plano");
  }
  if (!compararCapturas(reducido[0], reducido[1]).iguales) {
    problemas.push("con prefers-reduced-motion el fondo SIGUE moviéndose: añade el @media (prefers-reduced-motion: reduce) o useReducedMotion");
  }
  return { ok: problemas.length === 0, problemas };
}

// Frases del ejemplo desechable del motor. El título lo trae sin poner en index.html.
const DEMO = ["Northwind", "$4.2M"];

/** Restos del ejemplo del motor en el texto de la página y en su título. */
export function restosDemo(texto, titulo = "") {
  const restos = DEMO.filter((frase) => String(texto).includes(frase));
  if (/^\s*Replace\b/i.test(titulo)) restos.push("titulo sin poner");
  return restos;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const TEXTO = [["fg", 4.5], ["fg-muted", 4.5], ["fg-faint", 4.5]];

// `#rrggbb` o `rgba(r, g, b, a)` como color con su opacidad; null si es otra sintaxis.
function capa(valor) {
  const v = String(valor ?? "").trim();
  if (HEX.test(v)) return { hex: v, alfa: 1 };
  const m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+)(%?))?\s*\)$/.exec(v);
  if (!m) return null;
  const hex = `#${[m[1], m[2], m[3]].map((n) => Math.min(255, Number(n)).toString(16).padStart(2, "0")).join("")}`;
  const a = m[4] === undefined ? 1 : Number(m[4]) / (m[5] ? 100 : 1);
  return { hex, alfa: a };
}

/**
 * El peor instante del fondo: una mancha de --primary a su alfa máximo sobre --bg y, encima, una
 * de las manchas que el motor ya pinta en cada diapositiva (--bg-grad-1 y --bg-grad-2). El texto
 * tiene que seguir legible ahí (4.5 el cuerpo, 3 el acento, que es texto grande). Lo que no se
 * pueda leer como #rrggbb o rgba() no se mide y no aprueba: sin medir no hay aprobado.
 * @param {Record<string, string>} tokens valores de :root
 */
export function contrasteSobreFondo(tokens, alfa) {
  const claves = ["bg", "primary", ...TEXTO.map(([k]) => k)];
  const noMedido = claves.filter((k) => !HEX.test(String(tokens[k] ?? "").trim()));
  const motor = [];
  for (const k of ["bg-grad-1", "bg-grad-2"]) {
    if (tokens[k] === undefined || tokens[k] === "") continue;
    const c = capa(tokens[k]);
    if (c) motor.push(c); else noMedido.push(k);
  }
  if (noMedido.length) return { ok: false, medidas: [], fallos: [], noMedido };

  const base = mezcla(tokens.primary.trim(), tokens.bg.trim(), alfa);
  const fondos = [base, ...motor.map((c) => mezcla(c.hex, base, c.alfa))];
  const peor = (fg) => Math.min(...fondos.map((f) => contraste(fg.trim(), f)));
  const medidas = [
    ...TEXTO.map(([rol, min]) => ({ rol, min, ratio: peor(tokens[rol]) })),
    { rol: "primary", min: 3, ratio: peor(tokens.primary) },
  ];
  const fallos = medidas.filter((m) => m.ratio < m.min);
  return { ok: fallos.length === 0, medidas, fallos, noMedido: [] };
}

/**
 * Las imágenes que el navegador dio por rotas: terminaron de cargar (o fallaron) y no tienen ancho. Una
 * imagen aún pendiente no cuenta. Es lo que delata una ilustración puesta en `public/`: con un solo HTML
 * abierto con doble clic, su ruta absoluta no existe. Un `data:` roto se acorta para no volcar megas.
 * @param {{src: string, completa: boolean, ancho: number}[]} imgs
 */
export function imagenesRotas(imgs) {
  return imgs
    .filter((i) => i.completa && !i.ancho)
    .map((i) => (i.src.startsWith("data:") ? `${i.src.slice(0, 40)}…` : i.src));
}
