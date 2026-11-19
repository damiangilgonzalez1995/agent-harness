// Pixel art: cartel de 16 bits con paleta Sweetie-16, sin suavizado y movimientos a saltos de píxel (globo 5).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["pixel-art"] = function (tl, capa, t0, texto) {
    css("css-pix", ".pix{position:absolute;left:84px;right:84px;top:300px;background:#1a1c2c;padding:36px;border:12px solid #f4f4f4;box-shadow:12px 12px 0 #5d275d,0 0 0 12px #1a1c2c;" +
      "image-rendering:pixelated;text-align:center;font:400 84px/1.15 'Press Start 2P',Consolas,'Courier New',monospace;font-weight:900;color:#ffcd75;text-shadow:6px 6px 0 #b13e53;letter-spacing:4px;text-transform:uppercase}" +
      ".pix .estrellas{position:absolute;inset:0;pointer-events:none}.pix .estrellas i{position:absolute;width:12px;height:12px;background:#f4f4f4}");
    var s = ""; [[8, 12], [86, 20], [20, 80], [92, 76], [50, 6]].forEach(function (p) { s += '<i style="left:' + p[0] + '%;top:' + p[1] + '%"></i>'; });
    capa.innerHTML = '<div class="pix"><div class="estrellas">' + s + "</div>" + esc(texto) + "</div>";
    var w = capa.querySelector(".pix");
    tl.fromTo(w, { y: -360, opacity: 1 }, { y: 0, duration: 0.45, ease: "steps(6)" }, t0);
    tl.from(w, { opacity: 0, duration: 0.01 }, t0);
    tl.to(capa.querySelectorAll(".estrellas i"), { opacity: 0, duration: 0.01, yoyo: true, repeat: 9, repeatDelay: 0.15, stagger: 0.05 }, t0 + 0.5);
    tl.to(w, { x: 12, duration: 0.05, yoyo: true, repeat: 3, ease: "steps(1)" }, t0 + 0.5);
    tl.to(w, { y: 400, duration: 0.3, ease: "steps(5)" }, t0 + 2.2);
  };
})();
