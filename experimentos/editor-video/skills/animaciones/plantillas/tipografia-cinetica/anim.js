// Tipografía cinética: palabras enormes que entran a golpe, se estiran y encajan; una en color de acento.
(function () {
  window.ANIM = window.ANIM || {};
  var CSS = ".tc{position:absolute;left:60px;right:60px;top:300px;display:flex;flex-wrap:wrap;justify-content:center;gap:0 28px;" +
    "font:900 150px/0.95 'Arial Black','Segoe UI Black',Impact,sans-serif;letter-spacing:-4px;text-transform:uppercase;text-align:center}" +
    ".tc span{display:inline-block;color:#fff;-webkit-text-stroke:6px #111;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,.35)}" +
    ".tc span.ac{color:#ffd400}";
  function estilo() {
    if (document.getElementById("css-tc")) return;
    var s = document.createElement("style"); s.id = "css-tc"; s.textContent = CSS; document.head.appendChild(s);
  }
  window.ANIM["tipografia-cinetica"] = function (tl, capa, t0, texto) {
    estilo();
    var palabras = String(texto || "").trim().split(/\s+/);
    var larga = palabras.reduce(function (a, b) { return b.length > a.length ? b : a; }, "");
    capa.innerHTML = '<div class="tc">' + palabras.map(function (p) {
      return '<span class="' + (p === larga ? "ac" : "") + '">' + p.replace(/</g, "&lt;") + "</span>";
    }).join("") + "</div>";
    var w = capa.querySelectorAll(".tc span");
    tl.fromTo(w, { yPercent: 120, scaleY: 1.8, scaleX: 0.6, opacity: 0 },
      { yPercent: 0, scaleY: 1, scaleX: 1, opacity: 1, duration: 0.35, ease: "back.out(2.2)", stagger: 0.12 }, t0);
    tl.to(capa.querySelector(".ac"), { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" }, t0 + 0.35 + 0.12 * w.length);
    tl.to(w, { yPercent: -60, opacity: 0, duration: 0.25, ease: "power2.in", stagger: 0.04 }, t0 + 2.15);
  };
})();
