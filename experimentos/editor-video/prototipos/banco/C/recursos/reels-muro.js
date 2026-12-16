// Recurso «reels-muro» (estilo A, C «más visual»): un muro de miniaturas de reels que cae en cascada en el
// lateral libre (columnas de tarjetas 9:16 con radio y sombra suave, giros pequeños con semilla fija) y una
// pastilla blanco roto encima con un contador de reproducciones (▶ dibujado) que sube acelerando.
// Las miniaturas son imágenes de recursos/img/reels/rNN.jpg (portadas inventadas, sin caras ni cuentas reales).
// opts:
//   imgs     (lista de int|str)  miniaturas, por número (1-16 → rNN.jpg) o ruta relativa. Por defecto [1,9,2,13,3,5].
//   lado     (str)   "izq" | "der". Por defecto "izq" (la pared libre de este clip).
//   columnas (int)   1-3. Por defecto 2.
//   ancho    (num)   ancho de cada tarjeta en px. Por defecto 140 (2 columnas caben en 320 px).
//   x, y     (num)   esquina superior del bloque en px. Por defecto x = 36 (o pegado a la derecha), y = 330.
//   cadencia (num)   segundos entre tarjetas. Por defecto 0.16.
//   contador (obj|false)  {de, a, en, dur}: cifra inicial y final, segundo (desde t0) en que empieza a subir y
//                         cuánto tarda. Por defecto {de: 1200, a: 2300000, en: 0.6, dur: dur-1.4}. false = sin contador.
//   semilla  (int)   giros. Por defecto 5.
// zona: "lado" (no aparta los subtítulos: el muro queda por encima de la barbilla).
(function () {
  window.REC = window.REC || {};
  var W = 1080, H = 1920;
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function css() {
    if (document.getElementById("css-reels-muro")) return;
    var s = document.createElement("style"); s.id = "css-reels-muro";
    s.textContent =
      ".rm-tj{position:absolute;border-radius:16px;overflow:hidden;background:#E2DACE;visibility:hidden;" +
      "box-shadow:0 14px 30px rgba(58,46,57,.30),0 2px 4px rgba(58,46,57,.18),0 0 0 3px rgba(250,246,240,.95)}" +
      ".rm-tj img{display:block;width:100%;height:100%;object-fit:cover}" +
      ".rm-cont{position:absolute;display:flex;align-items:center;gap:14px;height:84px;padding:0 30px 0 24px;border-radius:42px;" +
      "background:rgba(250,246,240,.97);color:#3A2E39;font:700 46px/1 'Outfit';letter-spacing:-.01em;white-space:nowrap;" +
      "box-shadow:0 12px 30px rgba(58,46,57,.25);visibility:hidden;font-variant-numeric:tabular-nums}" +
      ".rm-cont svg{width:34px;height:34px;overflow:visible}" +
      ".rm-cont path{fill:#8E73A0;stroke:#8E73A0;stroke-width:4;stroke-linejoin:round}";
    document.head.appendChild(s);
  }
  function fmt(n) {
    n = Math.round(n);
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(".", ",") + " M";
    if (n >= 1e4) return (Math.round(n / 100) / 10).toFixed(1).replace(".", ",") + " mil";
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function src(v) { return typeof v === "number" ? "recursos/img/reels/r" + (v < 10 ? "0" : "") + v + ".jpg" : String(v); }
  window.REC["reels-muro"] = function (tl, capa, t0, dur, opts, ctx) {
    css(); opts = opts || {};
    var imgs = opts.imgs || [1, 9, 2, 13, 3, 5];
    var cols = Math.max(1, Math.min(3, opts.columnas || 2)), aw = opts.ancho || 140, ah = Math.round(aw * 16 / 9), gap = 22;
    var bw = cols * aw + (cols - 1) * gap;
    var der = opts.lado === "der";
    var x0 = opts.x != null ? opts.x : (der ? W - 90 - bw : 36), y0 = opts.y != null ? opts.y : 330;
    var cad = opts.cadencia || 0.16, R = rng(opts.semilla || 5);
    var html = "";
    imgs.forEach(function (v, i) {
      var c = i % cols, f = Math.floor(i / cols);
      var x = x0 + c * (aw + gap), y = y0 + f * (ah + gap) + (c % 2 ? 40 : 0);
      html += '<div class="rm-tj" style="left:' + x + "px;top:" + y + "px;width:" + aw + "px;height:" + ah + 'px"><img src="' + src(v) + '"></div>';
    });
    var cont = opts.contador === false ? null : (opts.contador || {});
    if (cont) html += '<div class="rm-cont" style="left:' + x0 + "px;top:" + (y0 - 112) + 'px"><svg viewBox="0 0 34 34"><path d="M9,5 L29,17 L9,29 Z"/></svg><b>0</b></div>';
    capa.innerHTML = html;
    var tjs = capa.querySelectorAll(".rm-tj");
    var fin = t0 + dur;
    tjs.forEach(function (el, i) {
      var r0 = (R() - 0.5) * 16, r1 = (R() - 0.5) * 5, t = t0 + 0.05 + i * cad;
      tl.fromTo(el, { autoAlpha: 0, y: -140, rotation: r0, scale: 0.86 },
        { autoAlpha: 1, y: 0, rotation: r1, scale: 1, duration: 0.55, ease: "back.out(1.5)", immediateRender: true }, t);
      tl.to(el, { y: -14 - (i % 3) * 5, duration: Math.max(0.5, fin - t - 0.9), ease: "sine.inOut" }, t + 0.55);
      tl.to(el, { autoAlpha: 0, y: "-=40", duration: 0.28, ease: "power2.in" }, fin - 0.34 + (i % 3) * 0.02);
    });
    if (cont) {
      var pill = capa.querySelector(".rm-cont"), num = pill.querySelector("b");
      var de = cont.de != null ? cont.de : 1200, a = cont.a != null ? cont.a : 2300000;
      var en = cont.en != null ? cont.en : 0.6, cd = cont.dur || Math.max(1, dur - en - 0.8);
      num.textContent = fmt(de);
      var o = { v: 0 };
      tl.fromTo(pill, { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: "power3.out", immediateRender: true }, t0 + 0.1);
      // curva exponencial: arranca despacio y se dispara
      tl.fromTo(o, { v: 0 }, { v: 1, duration: cd, ease: "power1.in", immediateRender: false,
        onUpdate: function () { num.textContent = fmt(de * Math.pow(a / de, o.v)); } }, t0 + en);
      tl.to(pill, { autoAlpha: 0, duration: 0.25 }, fin - 0.3);
    }
    return { zona: "lado" };
  };
})();
