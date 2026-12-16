// Subtítulos de marca para la composición del motor prototipo.
// window.SUBS(tl, capa, palabras, opts)
//   palabras: [{p, ini, fin}] en segundos del vídeo final
//   opts: {estilo: "A"|"B", apartar: [{ini, fin, zona}], cara: window.CARA, enfasis: ["palabra", ...]}
// A «editorial cálido»: pastilla blanco roto, Outfit 650, palabra activa en remate.
// B «cercano con humor»: Outfit 800 con trazo berenjena, palabra activa lavanda con pop.
(function () {
  var W = 1080, H = 1920;
  var CFG = {
    A: { min: 2, max: 4, letras: 24, pausa: 0.32 },
    B: { min: 2, max: 3, letras: 16, pausa: 0.28 }
  };
  var CSS =
    ".sub{position:absolute;left:0;right:0;display:flex;justify-content:center;opacity:0;will-change:transform,opacity}" +
    ".sub .t{display:inline-block;max-width:" + Math.round(W * 0.84) + "px;text-align:center;text-wrap:balance}" +
    ".sub .w{display:inline-block;transform-origin:50% 60%}.subB .w{margin:0 .1em}" +
    ".subA .t{font:650 68px/1.14 'Outfit',sans-serif;letter-spacing:-.012em;color:#3A2E39;background:#FAF6F0;" +
    "border-radius:40px;padding:16px 38px 20px;box-shadow:0 10px 30px rgba(58,46,57,.16),0 2px 6px rgba(58,46,57,.08)}" +
    ".subB .t{font:800 86px/1.06 'Outfit',sans-serif;letter-spacing:-.015em;color:#FAF6F0;" +
    "-webkit-text-stroke:16px #3A2E39;paint-order:stroke fill;text-shadow:0 7px 0 #3A2E39,0 12px 22px rgba(58,46,57,.35)}";

  function css() {
    if (document.getElementById("css-subs")) return;
    var s = document.createElement("style"); s.id = "css-subs"; s.textContent = CSS; document.head.appendChild(s);
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function limpia(p) { return p.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); }
  function cierra(p) { return /[.,;:!?…]$/.test(p); }
  function letras(g) { return g.reduce(function (n, w) { return n + w.p.length + 1; }, 0); }

  function agrupar(pal, cfg, enfasis) {
    var gs = [], g = [];
    pal.forEach(function (w, i) {
      var prev = pal[i - 1];
      var corta = g.length && (g.length >= cfg.max || letras(g) + w.p.length > cfg.letras ||
        cierra(prev.p) || w.ini - prev.fin > cfg.pausa || enfasis[limpia(w.p)] || enfasis[limpia(prev.p)]);
      if (corta) { gs.push(g); g = []; }
      g.push(w);
    });
    if (g.length) gs.push(g);
    // palabra suelta: se une al golpe vecino (salvo énfasis)
    for (var i = 0; i < gs.length; i++) {
      var s = gs[i];
      if (s.length !== 1 || enfasis[limpia(s[0].p)]) continue;
      var ant = gs[i - 1], sig = gs[i + 1];
      var cabeAnt = ant && !enfasis[limpia(ant[0].p)] && s[0].ini - ant[ant.length - 1].fin < 0.6 && ant.length < cfg.max + 1 && letras(ant) + s[0].p.length <= cfg.letras + 8;
      var cabeSig = sig && !enfasis[limpia(sig[0].p)] && sig[0].ini - s[0].fin < 0.6 && sig.length < cfg.max + 1 && letras(sig) + s[0].p.length <= cfg.letras + 8;
      var preferAnt = cierra(s[0].p) || (ant && !cierra(ant[ant.length - 1].p) && !cabeSig);
      if (cabeAnt && (preferAnt || !cabeSig)) { ant.push(s[0]); gs.splice(i, 1); i--; }
      else if (cabeSig) { sig.unshift(s[0]); gs.splice(i, 1); i--; }
    }
    return gs;
  }

  function zonaLibre(ini, fin, apartar, hayArriba) {
    var ocup = {};
    apartar.forEach(function (a) { if (a.ini < fin && a.fin > ini) ocup[a.zona] = true; });
    if (ocup.pantalla) return null;
    if (!ocup.abajo) return "abajo";
    // «esquina» (pastilla-capitulo) no aparta los subtítulos de abajo, pero sí impide subirlos arriba (se pisarían).
    if (!ocup.arriba && !ocup.esquina && hayArriba) return "arriba";
    return null;
  }

  window.SUBS = function (tl, capa, palabras, opts) {
    opts = opts || {};
    css();
    var est = opts.estilo === "B" ? "B" : "A", cfg = CFG[est];
    var C = opts.cara || window.CARA || { barbilla: 0.6, cabeza: 0.12 };
    var apartar = opts.apartar || [];
    var enfasis = {}; (opts.enfasis || []).forEach(function (e) { enfasis[limpia(e)] = true; });
    var alto = est === "A" ? 100 : 100;                       // alto aprox. de una línea con pastilla/trazo
    var topAbajo = Math.round(C.barbilla * H + (est === "A" ? 36 : 28));
    var limiteInf = Math.round(H * 0.87);                      // zona de botones de Instagram
    topAbajo = Math.min(topAbajo, limiteInf - 2 * alto);
    var baseArriba = Math.round(C.cabeza * H - 12);           // borde inferior del subtítulo en «arriba»
    var hayArriba = baseArriba - Math.round(H * 0.06) >= alto;
    var gs = agrupar(palabras, cfg, enfasis);
    var activo = est === "A" ? "#8E73A0" : "#B09BBA", normal = est === "A" ? "#3A2E39" : "#FAF6F0";

    gs.forEach(function (g, i) {
      var ini = g[0].ini, sig = gs[i + 1];
      var fin = Math.max(ini + 0.35, sig ? Math.min(sig[0].ini, g[g.length - 1].fin + 0.5) : g[g.length - 1].fin + 0.5);
      var zona = zonaLibre(ini, fin, apartar, hayArriba);
      if (!zona) return;
      var el = document.createElement("div");
      el.className = "sub sub" + est;
      // «arriba» se ancla por arriba (130 px, fuera de la franja superior de Instagram): un golpe de dos líneas
      // anclado por abajo se salía del cuadro.
      if (zona === "abajo") el.style.top = topAbajo + "px"; else el.style.top = (est === "B" ? 160 : Math.min(130, baseArriba - alto)) + "px";   // B: 160, fuera de la cabecera de IG
      el.innerHTML = '<span class="t">' + g.map(function (w, k) {
        var p = k === g.length - 1 ? w.p.replace(/(\.\.\.|[.,;:…])+$/, "") : w.p;
        return '<span class="w">' + esc(p) + "</span>";
      }).join(" ") + "</span>";
      capa.appendChild(el);
      if (est === "A") tl.fromTo(el, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.18, ease: "power3.out", immediateRender: false }, ini);
      else tl.fromTo(el, { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.2, ease: "back.out(2.2)", immediateRender: false }, ini);
      tl.to(el, { opacity: 0, duration: 0.06, ease: "none" }, fin - 0.06);
      var spans = el.querySelectorAll(".w");
      g.forEach(function (w, k) {
        var hasta = k + 1 < g.length ? g[k + 1].ini : fin;
        tl.set(spans[k], { color: activo }, w.ini);
        if (k + 1 < g.length) tl.set(spans[k], { color: normal }, hasta);
        if (est === "B") {
          tl.fromTo(spans[k], { scale: 1 }, { scale: 1.08, duration: 0.14, ease: "back.out(3)", immediateRender: false }, w.ini);
          tl.to(spans[k], { scale: 1, duration: 0.12, ease: "power2.out" }, Math.max(w.ini + 0.14, hasta - 0.12));
        }
      });
    });
    return gs;
  };
})();
