// Recurso «frase-remate» (estilo A, editorial cálido).
// Frase en Source Serif 4 cursiva grande, 1-2 líneas, en la pared libre por encima de la cabeza.
// Entra con desenfoque 8px→0 y escala 1.06→1 (0.5 s, power3.out); la palabra resaltada va en remate
// #8E73A0 y se le dibuja debajo un subrayado a mano. Sale con fundido y desenfoque (0.35 s).
// opts:
//   texto   (str)  la frase. Un "\n" fuerza el salto de línea; si no, el navegador equilibra las líneas.
//   resalta (str)  opcional, una palabra (o trozo) de `texto` que va en remate con subrayado.
//   tinta   (str)  opcional, "clara" (blanco roto con sombra, por defecto, como pide la receta A) u "oscura"
//                  (berenjena con halo claro, solo para paredes muy claras).
//   tam     (num)  opcional, cuerpo en px (por defecto 112; baja solo si no cabe).
//   ocultar_subs (bool) opcional: true si la frase repite lo que ella dice; los subtítulos se ocultan mientras dura.
// zona: "arriba" (o "pantalla" con ocultar_subs).
(function () {
  window.REC = window.REC || {};
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function css() {
    if (document.getElementById("css-frase-remate")) return;
    var s = document.createElement("style"); s.id = "css-frase-remate";
    s.textContent =
      ".fr-remate{position:absolute;left:70px;right:70px;display:flex;align-items:flex-end;justify-content:center;text-align:center}" +
      ".fr-remate .fr-in{font-family:'Source Serif 4';font-style:italic;font-weight:400;letter-spacing:-.015em;line-height:1.04;" +
      "text-wrap:balance;transform-origin:50% 60%;will-change:transform,filter,opacity}" +
      ".fr-remate.oscura .fr-in{color:#3A2E39;text-shadow:0 0 28px rgba(250,246,240,.75),0 0 6px rgba(250,246,240,.5)}" +
      ".fr-remate.clara .fr-in{color:#FAF6F0;font-weight:500;text-shadow:0 2px 3px rgba(58,46,57,.35),0 4px 26px rgba(58,46,57,.6)}" +
      ".fr-remate .fr-res{position:relative;display:inline-block;color:#8E73A0;font-weight:600}" +
      ".fr-remate.clara .fr-res{color:#EFE4F4;font-weight:700}" +
      ".fr-remate .fr-sub{position:absolute;left:-4%;width:108%;bottom:-.3em;height:.3em;overflow:visible}" +
      ".fr-remate .fr-sub path{fill:none;stroke:#8E73A0;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}" +
      ".fr-remate.clara .fr-sub path{stroke:#B09BBA}";
    document.head.appendChild(s);
  }
  window.REC["frase-remate"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var cara = (ctx && ctx.cara) || { arriba: 0.14 };
    var tam = opts.tam || 112;
    // Hueco libre: desde 110 px hasta un poco por encima de la frente (el pelo/diadema ocupa ~120 px más).
    // Tope en 390 px: la diadema/pelo asoma hasta ~410 px en muchos fotogramas aunque la mediana diga otra cosa.
    var bajo = Math.round(Math.min(390, Math.max(330, cara.arriba * 1920 - 130)));
    var texto = esc(opts.texto || "No es ser débil.").replace(/\n/g, "<br>");
    var res = opts.resalta ? esc(opts.resalta) : "";
    if (res && texto.indexOf(res) >= 0) {
      texto = texto.replace(res, '<span class="fr-res">' + res +
        '<svg class="fr-sub" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M3 13 C 40 6, 90 4, 130 8 S 185 14, 197 7"/></svg></span>');
    }
    capa.innerHTML = '<div class="fr-remate ' + (opts.tinta === "oscura" ? "oscura" : "clara") + '" style="top:130px;height:' + (bajo - 130) + 'px">' +
      '<div class="fr-in" style="font-size:' + tam + 'px">' + texto + "</div></div>";
    var caja = capa.querySelector(".fr-remate"), inn = capa.querySelector(".fr-in");
    // Si no cabe en el hueco, se reduce el cuerpo. Se estima por número de letras (no se mide el DOM:
    // al cargar la página la fuente aún puede no estar lista y el resultado no sería determinista).
    var crudo = String(opts.texto || ""), alto = bajo - 130;
    function lineas(t) {
      var cpl = 940 / (t * 0.43);
      return crudo.split("\n").reduce(function (n, l) { return n + Math.max(1, Math.ceil(l.length / cpl)); }, 0);
    }
    while (tam > 60 && lineas(tam) * tam * 1.06 > alto) tam -= 6;
    inn.style.fontSize = tam + "px";
    var path = capa.querySelector(".fr-sub path");

    tl.fromTo(inn, { opacity: 0, scale: 1.06, filter: "blur(8px)", y: 10 },
      { opacity: 1, scale: 1, filter: "blur(0px)", y: 0, duration: 0.5, ease: "power3.out", immediateRender: true }, t0);
    // Respira muy poco mientras está en pantalla.
    tl.to(inn, { scale: 1.015, duration: Math.max(0.4, dur - 1.0), ease: "sine.inOut" }, t0 + 0.55);
    if (path) {
      var L = 260;
      path.style.strokeDasharray = L;
      tl.fromTo(path, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: 0.55, ease: "power1.inOut", immediateRender: true }, t0 + 0.45);
    }
    tl.to(inn, { opacity: 0, filter: "blur(6px)", y: -8, duration: 0.35, ease: "power2.in" }, t0 + dur - 0.35);
    return { zona: opts.ocultar_subs ? "pantalla" : "arriba" };
  };
})();
