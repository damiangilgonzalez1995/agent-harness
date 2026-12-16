// Recurso «hueco» (compartido): no dibuja nada; solo reserva una zona para que los subtítulos la eviten.
// Sirve para los tramos con un efecto `fx` (p. ej. `phone-fan` bajo la barbilla), que va pintado en base.mp4
// y los subtítulos no conocen.
// opts:
//   zona (str)  "abajo" | "arriba" | "pantalla" | ... Por defecto "abajo".
// zona: la de opts.
(function () {
  window.REC = window.REC || {};
  window.REC["hueco"] = function (tl, capa, t0, dur, opts) {
    return { zona: (opts && opts.zona) || "abajo" };
  };
})();
