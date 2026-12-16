// Recurso «pastilla-capitulo» (estilo A, editorial cálido).
// Pastilla pequeña lavanda arriba a la izquierda con el nombre del capítulo en Outfit 600 blanco roto
// (p. ej. «psicología», «la trampa»), con un número opcional en una bolita remate. Entra deslizando
// desde la izquierda con la pastilla que se ensancha (0.45 s, power3.out) y el texto detrás.
// No aparta los subtítulos: devuelve zona "esquina".
// opts:
//   texto  (str)  el capítulo, corto (1-3 palabras; se pone en minúsculas tal cual venga).
//   num    (str)  opcional, insignia a la izquierda, p. ej. "2/5" o "01".
// zona: "esquina".
(function () {
  window.REC = window.REC || {};
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function css() {
    if (document.getElementById("css-pastilla-capitulo")) return;
    var s = document.createElement("style"); s.id = "css-pastilla-capitulo";
    s.textContent =
      ".pc-pas{position:absolute;left:52px;top:150px;height:88px;display:flex;align-items:center;gap:16px;" +
      "padding:0 38px 0 16px;border-radius:44px;background:#A58DB1;color:#FAF6F0;" +
      "box-shadow:0 10px 28px rgba(58,46,57,.22);transform-origin:0 50%;overflow:hidden;white-space:nowrap}" +
      ".pc-pas.sin-num{padding-left:34px}" +
      ".pc-pas .pc-num{height:58px;min-width:58px;padding:0 16px;border-radius:29px;background:#FAF6F0;color:#8E73A0;" +
      "font:700 28px/58px 'Outfit';letter-spacing:.04em;text-align:center}" +
      ".pc-pas .pc-txt{font:600 40px/1 'Outfit';letter-spacing:.01em;text-shadow:0 1px 2px rgba(58,46,57,.18)}" +
      ".pc-pas .pc-pt{width:14px;height:14px;border-radius:50%;background:#FAF6F0;opacity:.85}";
    document.head.appendChild(s);
  }
  window.REC["pastilla-capitulo"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var num = opts.num ? '<span class="pc-num">' + esc(opts.num) + "</span>" : '<span class="pc-pt"></span>';
    capa.innerHTML = '<div class="pc-pas' + (opts.num ? "" : " sin-num") + '">' + num +
      '<span class="pc-txt">' + esc(opts.texto || "capítulo") + "</span></div>";
    var p = capa.querySelector(".pc-pas"), txt = capa.querySelector(".pc-txt"), n = p.firstChild;

    tl.fromTo(p, { opacity: 0, x: -140, clipPath: "inset(0 100% 0 0 round 44px)" },
      { opacity: 1, x: 0, clipPath: "inset(0 0% 0 0 round 44px)", duration: 0.5, ease: "power3.out", immediateRender: true }, t0);
    tl.fromTo(n, { scale: 0 }, { scale: 1, duration: 0.4, ease: "back.out(2)", immediateRender: true }, t0 + 0.18);
    tl.fromTo(txt, { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 0.35, ease: "power2.out", immediateRender: true }, t0 + 0.22);
    tl.to(p, { x: -100, opacity: 0, clipPath: "inset(0 100% 0 0 round 44px)", duration: 0.35, ease: "power2.in" }, t0 + dur - 0.35);
    return { zona: "esquina" };
  };
})();
