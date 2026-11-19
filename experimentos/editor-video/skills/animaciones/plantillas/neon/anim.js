// Neón: letrero de tubos con núcleo casi blanco y dos halos, que parpadea al encenderse (globo 7).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["neon"] = function (tl, capa, t0, texto) {
    css("css-neon", ".neon{position:absolute;left:60px;right:60px;top:300px;padding:40px 30px;border:6px solid #2de2e6;border-radius:40px;background:rgba(7,5,26,.72);" +
      "box-shadow:0 0 18px #2de2e6,0 0 50px #2de2e6,inset 0 0 18px #2de2e6;text-align:center;font:800 110px/1.05 'Segoe UI',system-ui,sans-serif;color:#fff5fb;" +
      "text-shadow:0 0 6px #fff,0 0 18px #ff3cac,0 0 42px #ff3cac,0 0 80px #ff3cac}");
    capa.innerHTML = '<div class="neon">' + esc(texto) + "</div>";
    var w = capa.querySelector(".neon");
    tl.set(w, { opacity: 0 }, t0);
    [0.0, 0.06, 0.1, 0.17, 0.2, 0.26].forEach(function (d, i) { tl.set(w, { opacity: i % 2 ? 0.15 : 1 }, t0 + d); });
    tl.set(w, { opacity: 1 }, t0 + 0.3);
    tl.to(w, { scale: 1.03, duration: 0.5, yoyo: true, repeat: 2, ease: "sine.inOut" }, t0 + 0.4);
    tl.set(w, { opacity: 0.2 }, t0 + 2.2); tl.set(w, { opacity: 1 }, t0 + 2.26); tl.to(w, { opacity: 0, duration: 0.15 }, t0 + 2.3);
  };
})();
