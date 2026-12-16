// Recurso «vistas» (estilo A, C «más visual»): una miniatura de reel en el lateral libre con dos pastillas
// blanco roto debajo —reproducciones (▶) y me gusta (corazón de línea)— que suben acelerando, y corazones de
// línea que salen flotando de la tarjeta. Para «en redes eso funciona / llega a más gente».
// opts:
//   img      (int|str)  miniatura (número 1-16 → recursos/img/reels/rNN.jpg, o ruta). Por defecto 16.
//   x, y     (num)      esquina superior izquierda de la tarjeta en px. Por defecto 46, 560.
//   ancho    (num)      ancho de la tarjeta. Por defecto 236.
//   de, a    (num)      reproducciones al empezar y al acabar. Por defecto 3400 → 4200000.
//   likes    (num)      proporción me gusta / reproducciones. Por defecto 0.072.
//   en       (num)      segundos desde t0 en que empieza a subir. Por defecto 0.5.
//   sube     (num)      segundos que tarda en subir. Por defecto dur - en - 1.
//   corazones(int)      cuántos corazones flotan. Por defecto 12.
//   semilla  (int)      por defecto 3.
// zona: "lado" (no aparta los subtítulos).
(function () {
  window.REC = window.REC || {};
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var CORA = "M17,29 C8,22 3,17 3,11 C3,6.5 6.5,3.5 10.5,3.5 C13.5,3.5 15.8,5.4 17,8 C18.2,5.4 20.5,3.5 23.5,3.5 C27.5,3.5 31,6.5 31,11 C31,17 26,22 17,29 Z";
  function css() {
    if (document.getElementById("css-vistas")) return;
    var s = document.createElement("style"); s.id = "css-vistas";
    s.textContent =
      ".vi-tj{position:absolute;border-radius:22px;overflow:hidden;visibility:hidden;" +
      "box-shadow:0 18px 40px rgba(58,46,57,.32),0 2px 5px rgba(58,46,57,.18),0 0 0 4px rgba(250,246,240,.95)}" +
      ".vi-tj img{display:block;width:100%;height:100%;object-fit:cover}" +
      ".vi-p{position:absolute;display:flex;align-items:center;gap:14px;height:80px;padding:0 28px 0 22px;border-radius:40px;" +
      "background:rgba(250,246,240,.97);color:#3A2E39;font:700 46px/1 'Outfit';letter-spacing:-.01em;white-space:nowrap;" +
      "box-shadow:0 12px 28px rgba(58,46,57,.24);visibility:hidden;font-variant-numeric:tabular-nums}" +
      ".vi-p svg{width:34px;height:34px;overflow:visible;flex:none}" +
      ".vi-p .pl{fill:#8E73A0;stroke:#8E73A0;stroke-width:4;stroke-linejoin:round}" +
      ".vi-p .co{fill:#B09BBA;stroke:#8E73A0;stroke-width:3.4;stroke-linejoin:round}" +
      ".vi-c{position:absolute;left:0;top:0;width:58px;height:58px;visibility:hidden;overflow:visible}" +
      ".vi-c path{stroke-width:3.2;stroke-linejoin:round}";
    document.head.appendChild(s);
  }
  function fmt(n) {
    n = Math.round(n);
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(".", ",") + " M";
    if (n >= 1e4) return (Math.round(n / 100) / 10).toFixed(1).replace(".", ",") + " mil";
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function src(v) { return typeof v === "number" ? "recursos/img/reels/r" + (v < 10 ? "0" : "") + v + ".jpg" : String(v); }
  window.REC["vistas"] = function (tl, capa, t0, dur, opts) {
    css(); opts = opts || {};
    var x = opts.x != null ? opts.x : 46, y = opts.y != null ? opts.y : 560, aw = opts.ancho || 236, ah = Math.round(aw * 16 / 9);
    var de = opts.de || 3400, a = opts.a || 4200000, lk = opts.likes || 0.072;
    var en = opts.en != null ? opts.en : 0.5, sube = opts.sube || Math.max(1, dur - en - 1);
    var n = opts.corazones != null ? opts.corazones : 12, R = rng(opts.semilla || 3);
    var cols = [["#FAF6F0", "#8E73A0"], ["#B09BBA", "#3A2E39"], ["#E2DACE", "#8E73A0"], ["#A3B19B", "#3A2E39"]];
    var html = '<div class="vi-tj" style="left:' + x + "px;top:" + y + "px;width:" + aw + "px;height:" + ah + 'px"><img src="' + src(opts.img || 16) + '"></div>' +
      '<div class="vi-p v1" style="left:' + x + "px;top:" + (y + ah + 26) + 'px"><svg viewBox="0 0 34 34"><path class="pl" d="M9,5 L29,17 L9,29 Z"/></svg><b>0</b></div>' +
      '<div class="vi-p v2" style="left:' + x + "px;top:" + (y + ah + 120) + 'px"><svg viewBox="0 0 34 34"><path class="co" d="' + CORA + '"/></svg><b>0</b></div>';
    for (var i = 0; i < n; i++) { var c = cols[i % cols.length]; html += '<svg class="vi-c" viewBox="0 0 34 34"><path d="' + CORA + '" fill="' + c[0] + '" stroke="' + c[1] + '"/></svg>'; }
    capa.innerHTML = html;
    var tj = capa.querySelector(".vi-tj"), p1 = capa.querySelector(".v1"), p2 = capa.querySelector(".v2");
    var b1 = p1.querySelector("b"), b2 = p2.querySelector("b"), fin = t0 + dur;
    b1.textContent = fmt(de); b2.textContent = fmt(de * lk);
    tl.fromTo(tj, { autoAlpha: 0, y: 60, rotation: -5, scale: 0.9 }, { autoAlpha: 1, y: 0, rotation: -2, scale: 1, duration: 0.55, ease: "back.out(1.4)", immediateRender: true }, t0);
    tl.fromTo(p1, { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: "power3.out", immediateRender: true }, t0 + 0.2);
    tl.fromTo(p2, { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: "power3.out", immediateRender: true }, t0 + 0.32);
    var o = { v: 0 };
    tl.fromTo(o, { v: 0 }, { v: 1, duration: sube, ease: "power1.in", immediateRender: false, onUpdate: function () {
      var val = de * Math.pow(a / de, o.v); b1.textContent = fmt(val); b2.textContent = fmt(val * lk); } }, t0 + en);
    // latido de la tarjeta cuando se dispara
    tl.to(tj, { scale: 1.04, duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 }, t0 + en + sube * 0.8);
    // corazones: nacen en el borde derecho de la tarjeta y suben haciendo eses, cada vez más seguidos
    capa.querySelectorAll(".vi-c").forEach(function (h, i) {
      var f = i / Math.max(1, n - 1), ts = t0 + en + sube * (1 - Math.pow(1 - f, 1.6)) * 0.95;
      var sx = x + aw - 30 + (R() - 0.5) * 40, sy = y + ah * (0.55 + R() * 0.3), s = 0.75 + R() * 0.6;
      var vida = 1.5 + R() * 0.6, alto = 300 + R() * 220, dx = (R() - 0.75) * 110;
      tl.set(h, { x: sx, y: sy, scale: 0.2, rotation: (R() - 0.5) * 30, autoAlpha: 0 }, t0);
      tl.to(h, { autoAlpha: 1, scale: s, duration: 0.22, ease: "back.out(2)" }, ts);
      tl.to(h, { y: sy - alto, duration: vida, ease: "sine.out" }, ts);
      tl.to(h, { x: sx + dx, duration: vida / 2, ease: "sine.inOut", yoyo: true, repeat: 1 }, ts);
      tl.to(h, { autoAlpha: 0, duration: 0.35 }, Math.min(ts + vida - 0.35, fin - 0.35));
    });
    tl.to([tj, p1, p2], { autoAlpha: 0, y: "+=30", duration: 0.3, ease: "power2.in", stagger: 0.04 }, fin - 0.38);
    return { zona: "lado" };
  };
})();
