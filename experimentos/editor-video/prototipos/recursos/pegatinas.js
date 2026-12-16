// Recurso «pegatinas» (estilo B): una pastilla-pegatina por palabra, colores de marca, Outfit 800,
// contorno blanco roto y sombra dura berenjena (6 px, sin desenfoque). Entran de una en una con
// back.out(2.2) y un pequeño giro. Se colocan en la franja libre encima de la cabeza y, si no caben,
// bajan apiladas por el lateral libre (el lado con más pared).
// opts:
//   palabras (lista de str)  por defecto ["no","eres","una","etiqueta"].
//   adornos  (bool)          dos chispitas dibujadas alrededor. Por defecto true.
//   semilla  (int)           giros pseudoaleatorios. Por defecto 7.
//   pos      (lista de {x,y,f?,rot?}, opcional)  centro en px (1080×1920), cuerpo y giro de cada pegatina;
//                            sustituye a la colocación automática (para rodear la cabeza sin tapar cara ni pelo).
//   tiempos  (lista de num, opcional)  segundos desde t0 en que entra cada pegatina (para ir a ritmo de la voz).
//   zona     (str, opcional) zona que se devuelve; "pantalla" oculta los subtítulos (las pegatinas ya son las palabras).
// zona: "arriba" (o la de opts.zona).
(function () {
  window.REC = window.REC || {};
  var W = 1080, H = 1920, TOPE = 165; // bajo la cabecera de Instagram (~150 px)
  var COLORES = ["#B09BBA", "#E2DACE", "#A3B19B", "#FAF6F0"];
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function geo(ctx) {
    var c = (ctx && ctx.cara) || {};
    var g = { cx: (c.cx != null ? c.cx : .5) * W, izq: (c.izq != null ? c.izq : .32) * W, der: (c.der != null ? c.der : .68) * W,
      arriba: (c.arriba != null ? c.arriba : .2) * H, barb: (c.barbilla != null ? c.barbilla : .47) * H };
    g.cab = c.cabeza != null ? c.cabeza * H : g.arriba - 0.12 * H;
    return g;
  }
  function css() {
    if (document.getElementById("css-pegatinas")) return;
    var s = document.createElement("style"); s.id = "css-pegatinas";
    s.textContent =
      ".rb-peg{position:absolute;left:0;top:0;white-space:nowrap;font-family:'Outfit';font-weight:800;color:#3A2E39;" +
      "letter-spacing:-.025em;line-height:1;padding:.2em .5em .26em;border-radius:999px;border:7px solid #FAF6F0;" +
      "box-shadow:6px 6px 0 #3A2E39;visibility:hidden}" +
      ".rb-peg-svg{position:absolute;left:0;top:0;overflow:visible}" +
      ".rb-peg-svg path{fill:none;stroke:#3A2E39;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}";
    document.head.appendChild(s);
  }
  var CHISPA = "M0,-34 C3,-10 10,-4 32,0 C10,4 3,10 0,34 C-3,10 -10,4 -32,0 C-10,-4 -3,-10 0,-34 Z";
  window.REC["pegatinas"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var pal = opts.palabras && opts.palabras.length ? opts.palabras : ["no", "eres", "una", "etiqueta"];
    var R = rng(opts.semilla != null ? opts.semilla : 7), g = geo(ctx);
    var F = 84, GAP = 22, PH = F * 1.46 + 14;
    function ancho(p, f) { return String(p).length * f * 0.6 + f + 14; }
    // franja encima de la cabeza
    var yBanda = Math.max(TOPE + PH / 2 + 8, g.cab - PH / 2 + 10);
    var hayBanda = yBanda + PH / 2 <= g.cab + 70;
    var lateralIzq = g.izq >= W - g.der;
    var tira = lateralIzq ? g.izq - 40 : W - g.der - 40; // ancho del lateral libre
    var pos = [], i = 0;
    if (hayBanda) {
      var fila = [], suma = 0;
      while (i < pal.length && suma + ancho(pal[i], F) + (fila.length ? GAP : 0) <= W - 90) { suma += ancho(pal[i], F) + (fila.length ? GAP : 0); fila.push(i); i++; }
      var x = (W - suma) / 2;
      fila.forEach(function (k) { var w = ancho(pal[k], F); pos.push({ k: k, x: x + w / 2, y: yBanda + (R() - 0.5) * 18, f: F }); x += w + GAP; });
    }
    var y = hayBanda ? yBanda + PH + 26 : Math.max(TOPE + PH, g.arriba - 40);
    for (; i < pal.length; i++) {
      var f = Math.min(F, F * (tira - 10) / ancho(pal[i], F));
      var w2 = ancho(pal[i], f), xc = lateralIzq ? 30 + tira / 2 + ((i % 2) ? 14 : -14) : W - 30 - tira / 2 + ((i % 2) ? -14 : 14);
      xc = Math.max(20 + w2 / 2, Math.min(W - 20 - w2 / 2, xc));
      pos.push({ k: i, x: xc, y: y, f: f }); y += f * 1.46 + 34;
    }
    if (opts.pos && opts.pos.length) {
      pos = [];
      for (var q = 0; q < pal.length && q < opts.pos.length; q++) {
        var o = opts.pos[q];
        pos.push({ k: q, x: o.x, y: Math.max(TOPE + 60, o.y), f: o.f || F, rot: o.rot });
      }
    }
    var htm = "";
    pos.forEach(function (p, n) {
      htm += '<div class="rb-peg" style="font-size:' + p.f.toFixed(0) + "px;background:" + COLORES[n % COLORES.length] + '">' + esc(pal[p.k]) + "</div>";
    });
    var adornos = opts.adornos !== false && pos.length;
    if (adornos) {
      var a = pos[0], b = pos[pos.length - 1];
      htm += '<svg class="rb-peg-svg" width="1" height="1"><g class="ch" transform="translate(' + (a.x - ancho(pal[a.k], a.f) / 2 - 18).toFixed(0) + "," + (a.y - 58).toFixed(0) +
        ') scale(.8)"><path pathLength="1" d="' + CHISPA + '" style="fill:#FAF6F0"/></g>' +
        '<g class="ch" transform="translate(' + (b.x + ancho(pal[b.k], b.f) / 2 + 6).toFixed(0) + "," + (b.y + 44).toFixed(0) +
        ') scale(.55)"><path pathLength="1" d="' + CHISPA + '" style="fill:#B09BBA"/></g></svg>';
    }
    capa.innerHTML = htm;
    var els = capa.querySelectorAll(".rb-peg");
    var paso = Math.min(0.16, (dur * 0.45) / Math.max(1, els.length));
    var fin = t0 + dur;
    for (var e = 0; e < els.length; e++) {
      var p = pos[e], rot = (R() - 0.5) * 9, te = t0 + e * paso;
      if (p.rot != null) rot = p.rot;
      if (opts.tiempos && opts.tiempos[e] != null) te = t0 + Math.max(0, Math.min(dur - 0.6, +opts.tiempos[e]));
      gsap.set(els[e], { x: p.x, y: p.y, xPercent: -50, yPercent: -50, rotation: rot });
      tl.set(els[e], { visibility: "visible" }, te);
      tl.fromTo(els[e], { scale: 0.3, rotation: rot + (e % 2 ? 16 : -16) }, { scale: 1, rotation: rot, duration: 0.34, ease: "back.out(2.2)", immediateRender: false }, te);
      tl.to(els[e], { y: p.y - 7, duration: Math.max(0.4, (fin - te - 0.6) / 2), ease: "sine.inOut", yoyo: true, repeat: 1 }, te + 0.34);
      tl.to(els[e], { scale: 0.5, autoAlpha: 0, duration: 0.18, ease: "power2.in" }, fin - 0.24 + e * 0.012);
    }
    if (adornos) {
      var chs = capa.querySelectorAll(".rb-peg-svg .ch"), trazos = capa.querySelectorAll(".rb-peg-svg path");
      var tc = t0 + els.length * paso + 0.1;
      if (opts.tiempos && opts.tiempos.length) tc = t0 + Math.min(dur - 1.0, +opts.tiempos[opts.tiempos.length - 1] + 0.3);
      tl.fromTo(trazos, { strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 }, { strokeDashoffset: 0, autoRound: false, duration: 0.35, ease: "power2.out", stagger: 0.12, immediateRender: true }, tc);
      tl.to(trazos, { fillOpacity: 1, duration: 0.15, stagger: 0.12 }, tc + 0.3);
      tl.to(chs, { rotation: 18, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 2 * Math.max(0, Math.floor((fin - tc - 1.1) / 1.0)) + 1, stagger: 0.2 }, tc + 0.45);
      tl.to(chs, { autoAlpha: 0, duration: 0.15 }, fin - 0.2);
    }
    return { zona: opts.zona || "arriba" };
  };
})();
