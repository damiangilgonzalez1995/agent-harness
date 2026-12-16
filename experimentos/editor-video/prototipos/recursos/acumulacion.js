// Recurso «acumulacion» (estilo B, remate por acumulación, como el «Tired» de ref3).
// La misma palabra aparece a golpe cada ~0,1 s en posiciones y giros pseudoaleatorios (semilla fija),
// alternando Source Serif 4 cursiva y Outfit, sueltas o en papelitos de marca, hasta llenar la pantalla
// alrededor de la cara (la cara queda libre). Al final se van todas de golpe.
// opts:
//   texto   (str)  palabra o frase corta que se repite. Por defecto «Cansada».
//   n       (int)  copias, 20-40. Por defecto 32 (se recorta si no caben a 0,1 s en la duración).
//   cadencia(num)  segundos entre copias. Por defecto 0.1.
//   semilla (int)  semilla del azar. Por defecto, derivada del texto.
//   excluir ({x0,x1,y0,y1}, opcional)  caja en px que se deja libre (cara + pelo) si la cara se mueve respecto a CARA.
//   escala  (num)  multiplica el cuerpo de las copias. Por defecto 1.25 (legible en el móvil).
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
      ".rb-acu.serif{font-family:'Source Serif 4';font-style:italic;font-weight:600;letter-spacing:-.01em;text-shadow:0 2px 0 rgba(250,246,240,.7),0 0 8px rgba(250,246,240,.45)}" +
      ".rb-acu.sans{font-family:'Outfit';font-weight:800;letter-spacing:-.02em;color:#8E73A0;text-shadow:0 3px 0 rgba(250,246,240,.85)}" +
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
    return { x0: izq * W - 40, x1: der * W + 40, y0: Math.max(cab, arriba - 0.085) * H, y1: barb * H + 40 };
  }
  window.REC["acumulacion"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var texto = String(opts.texto || "Cansada");
    var R = rng(opts.semilla != null ? opts.semilla : hash(texto));
    var cad = opts.cadencia || 0.1;
    var n = Math.max(1, Math.min(opts.n || 32, Math.floor((dur - 0.5) / cad) + 1));
    var ex = opts.excluir || exclusion(ctx), esc2 = opts.escala || 1.25;
    // candidatos: cuadrícula 6×16 con variación; se descartan los que pisan la cara, se salen o se montan
    var cands = [], cols = 7, filas = 20, puestos = [];
    for (var f = 0; f < filas; f++) for (var k = 0; k < cols; k++) {
      for (var intento = 0; intento < 8; intento++) {
        var serif = R() < 0.62;
        var size = (serif ? 46 + R() * 28 : 40 + R() * 18) * esc2;
        var w = texto.length * size * (serif ? 0.47 : 0.57) + 34, h = size * 1.3;
        var cx = (k + 0.5) * W / cols + (R() - 0.5) * 150;
        var cy = 150 + (f + 0.5) * (H - 300) / filas + (R() - 0.5) * 60;
        var rot = (R() - 0.5) * 24, sn = Math.abs(Math.sin(rot * Math.PI / 180));
        var hw = w / 2 + sn * h / 2, hh = h / 2 + sn * w / 2 * 0.9;
        // fuera de las franjas de Instagram: ~165 px arriba, 8 % derecho, 13 % inferior
        if (cx - hw < 14 || cx + hw > W - 90 || cy - hh < 165 || cy + hh > H - 255) continue;
        if (cx + hw > ex.x0 && cx - hw < ex.x1 && cy + hh > ex.y0 && cy - hh < ex.y1) continue;
        cands.push({ x: cx, y: cy, size: size, rot: rot, serif: serif, hw: hw * 0.72, hh: hh * 0.62 });
        break;
      }
    }
    for (var i = cands.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var tmp = cands[i]; cands[i] = cands[j]; cands[j] = tmp; }
    cands.forEach(function (c) {
      if (puestos.length >= n) return;
      for (var q = 0; q < puestos.length; q++) { var o = puestos[q]; if (Math.abs(o.x - c.x) < o.hw + c.hw && Math.abs(o.y - c.y) < o.hh + c.hh) return; }
      puestos.push(c);
    });
    cands = puestos;
    var htm = "";
    cands.forEach(function (c) {
      var cls = c.serif ? "serif" : "sans", r = R(), pPapel = c.y > ex.y1 - 40 ? 0.62 : 0.2;
      if (r < pPapel) cls = "serif papel" + (r < pPapel * 0.25 ? " lav" : r < pPapel * 0.4 ? " sal" : "");
      htm += '<div class="rb-acu ' + cls + '" style="font-size:' + c.size.toFixed(0) + 'px">' + esc(texto) + "</div>";
    });
    capa.innerHTML = htm;
    var els = capa.querySelectorAll(".rb-acu");
    var fin = t0 + dur - 0.04;
    for (var e = 0; e < els.length; e++) {
      var el = els[e], c = cands[e], t = t0 + e * cad;
      gsap.set(el, { x: c.x, y: c.y, xPercent: -50, yPercent: -50, rotation: c.rot });
      // a golpe: aparece en un fotograma y asienta en dos (sin fundido)
      tl.set(el, { visibility: "visible" }, t);
      tl.fromTo(el, { scale: 1.22 }, { scale: 1, duration: 0.07, ease: "power4.out", immediateRender: false }, t);
      tl.set(el, { visibility: "hidden" }, fin);
    }
    return { zona: "pantalla" };
  };
})();
