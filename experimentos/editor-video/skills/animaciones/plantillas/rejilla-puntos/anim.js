// Rejilla de puntos: 50 círculos que se rellenan de uno en uno mientras sale el dato (toolandtea 03).
// Si el texto empieza por un número (p. ej. "37% lo hace a mano"), se rellenan esos puntos de 100 (a escala 50).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["rejilla-puntos"] = function (tl, capa, t0, texto) {
    css("css-dots", ".dots{position:absolute;left:90px;right:90px;top:280px;background:rgba(10,10,12,.82);border-radius:30px;padding:40px}" +
      ".dots .g{display:grid;grid-template-columns:repeat(10,1fr);gap:18px;margin-bottom:30px}.dots .g i{aspect-ratio:1;border:4px solid #fff;border-radius:50%;display:block}" +
      ".dots .tx{color:#fff;font:800 58px/1.15 'Segoe UI',system-ui,sans-serif;text-align:center}");
    var m = String(texto || "").match(/^\s*(\d+)/), n = m ? Math.max(1, Math.min(50, Math.round(parseInt(m[1], 10) / 2))) : 25;
    var html = ""; for (var i = 0; i < 50; i++) html += "<i></i>";
    capa.innerHTML = '<div class="dots"><div class="g">' + html + '</div><div class="tx">' + esc(texto) + "</div></div>";
    var w = capa.querySelector(".dots"), d = capa.querySelectorAll(".g i");
    tl.fromTo(w, { opacity: 0 }, { opacity: 1, duration: 0.2 }, t0);
    tl.fromTo(d, { scale: 0 }, { scale: 1, duration: 0.25, ease: "back.out(3)", stagger: { each: 0.008, from: "center" } }, t0 + 0.05);
    tl.to(Array.prototype.slice.call(d, 0, n), { backgroundColor: "#ff6b3d", borderColor: "#ff6b3d", duration: 0.05, stagger: 0.9 / n }, t0 + 0.5);
    tl.fromTo(capa.querySelector(".tx"), { opacity: 0, filter: "blur(12px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.4 }, t0 + 0.4);
    tl.to(w, { opacity: 0, duration: 0.25 }, t0 + 2.2);
  };
})();
