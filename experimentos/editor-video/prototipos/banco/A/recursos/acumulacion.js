// Recurso «acumulacion» (estilo B, remate por acumulación, como el «Tired» de ref3).
// La misma palabra aparece a golpe cada ~0,1 s en posiciones y giros pseudoaleatorios (semilla fija),
// alternando Source Serif 4 cursiva y Outfit, sueltas o en papelitos de marca, hasta llenar la pantalla
// alrededor de la cara (la cara queda libre). Al final se van todas de golpe.
// opts:
//   texto   (str)  palabra o frase corta que se repite. Por defecto «Cansada».
//   n       (int)  copias, 20-40. Por defecto 32 (se recorta si no caben a 0,1 s en la duración).
//   cadencia(num)  segundos entre copias. Por defecto 0.1.
//   semilla (int)  semilla del azar. Por defecto, derivada del texto.
// zona: "pantalla".
(function () {
  window.REC = window.REC || {};
  var W = 1080, H = 1920;
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }
  function css() {
    if (document.getElementById("css-rb-acu")) return;
    var s = document.createElement("style"); s.id = "css-rb-acu";
    s.textContent =
      ".rb-acu{position:absolute;left:0;top:0;white-space:nowrap;color:#3A2E39;transform-origin:50% 50%;visibility:hidden}" +
      ".rb-acu.serif{font-family:'Source Serif 4';font-style:italic;font-weight:600;letter-spacing:-.01em;text-shadow:0 2px 0 rgba(250,246,240,.65),0 0 14px rgba(250,246,240,.55)}" +
      ".rb-acu.sans{font-family:'Outfit';font-weight:800;letter-spacing:-.02em;color:#8E73A0;text-shadow:0 2px 0 rgba(250,246,240,.7),0 0 14px rgba(250,246,240,.55)}" +
      ".rb-acu.papel{padding:.06em .32em .12em;background:#FAF6F0;box-shadow:4px 5px 0 #3A2E39}" +
      ".rb-acu.papel.lav{background:#B09BBA}" +
      ".rb-acu.papel.sal{background:#A3B19B}";
    document.head.appendChild(s);
  }
  function exclusion(ctx) {
    var c = (ctx && ctx.cara) || {};
    var izq = c.izq != null ? c.izq : 0.32, der = c.der != null ? c.der : 0.68;
    var arriba = c.arriba != null ? c.arriba : 0.2, barb = c.barbilla != null ? c.barbilla : 0.47;
    var cab = c.cabeza != null ? c.cabeza : arriba - 0.12;
    return { x0: izq * W - 50, x1: der * W + 50, y0: cab * H - 20, y1: barb * H + 50 };
  }
  window.REC["acumulacion"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var texto = String(opts.texto || "Cansada");
    var R = rng(opts.semilla != null ? opts.semilla : hash(texto));
    var cad = opts.cadencia || 0.1;
    var n = Math.max(1, Math.min(opts.n || 32, Math.floor((dur - 0.5) / cad) + 1));
    var ex = exclusion(ctx);
    // candidatos: cuadrícula 5×13 con variación; se descartan los que pisan la cara o se salen
    var cands = [], cols = 5, filas = 13;
    for (var f = 0; f < filas; f++) for (var k = 0; k < cols; k++) {
      for (var intento = 0; intento < 6; intento++) {
        var serif = R() < 0.62;
        var size = serif ? 52 + R() * 22 : 44 + R() * 16;
        var w = texto.length * size * (serif ? 0.48 : 0.58) + 30, h = size * 1.35;
        var cx = (k + 0.5) * W / cols + (R() - 0.5) * 120;
        var cy = 140 + (f + 0.5) * (H - 300) / filas + (R() - 0.5) * 70;
        var rot = (R() - 0.5) * 22;
        var hw = w / 2 + Math.abs(Math.sin(rot * Math.PI / 180)) * h / 2, hh = h / 2 + Math.abs(Math.sin(rot * Math.PI / 180)) * w / 2;
        if (cx - hw < 18 || cx + hw > W - 18 || cy - hh < 135 || cy + hh > H - 150) continue;
        if (cx + hw > ex.x0 && cx - hw < ex.x1 && cy + hh > ex.y0 && cy - hh < ex.y1) continue;
        cands.push({ x: cx, y: cy, size: size, rot: rot, serif: serif });
        break;
      }
    }
    for (var i = cands.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var tmp = cands[i]; cands[i] = cands[j]; cands[j] = tmp; }
    cands = cands.slice(0, n);
    var htm = "";
    cands.forEach(function (c, i) {
      var cls = c.serif ? "serif" : "sans", r = R();
      if (r < 0.32) cls = "serif papel" + (r < 0.1 ? " lav" : r < 0.17 ? " sal" : "");
      htm += '<div class="rb-acu ' + cls + '" style="font-size:' + c.size.toFixed(0) + 'px;transform:translate(-50%,-50%) translate(' +
        c.x.toFixed(0) + "px," + c.y.toFixed(0) + "px) rotate(" + c.rot.toFixed(1) + 'deg)">' + esc(texto) + "</div>";
    });
    capa.innerHTML = htm;
    var els = capa.querySelectorAll(".rb-acu");
    var fin = t0 + dur - 0.04;
    for (var e = 0; e < els.length; e++) {
      var el = els[e], c = cands[e], t = t0 + e * cad;
      // a golpe: aparece en un fotograma y asienta en dos (sin fundido)
      tl.set(el, { visibility: "visible" }, t);
      tl.fromTo(el, { scale: 1.22 }, { scale: 1, duration: 0.07, ease: "power4.out", immediateRender: false }, t);
      tl.set(el, { visibility: "hidden" }, fin);
    }
    return { zona: "pantalla" };
  };
})();
