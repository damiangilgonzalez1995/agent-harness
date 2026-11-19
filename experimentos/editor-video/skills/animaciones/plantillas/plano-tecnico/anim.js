// Plano técnico: lámina azul con rejilla, trazos blancos que se dibujan, cotas y cajetín (globo 9, toolandtea 07).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["plano-tecnico"] = function (tl, capa, t0, texto) {
    css("css-plano", ".plano{position:absolute;left:80px;right:80px;top:280px;height:520px;border-radius:12px;overflow:hidden;" +
      "background-color:#1f5ea3;background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.13) 0 2px,transparent 2px 40px),repeating-linear-gradient(90deg,rgba(255,255,255,.13) 0 2px,transparent 2px 40px)}" +
      ".plano svg{position:absolute;inset:0}.plano .tx{position:absolute;left:0;right:0;top:170px;text-align:center;font:700 76px/1.1 Consolas,'Courier New',monospace;color:#e8f2ff;letter-spacing:2px}" +
      ".plano .caj{position:absolute;right:20px;bottom:20px;border:3px solid #e8f2ff;color:#e8f2ff;font:600 24px Consolas,monospace;padding:8px 14px}");
    capa.innerHTML = '<div class="plano"><svg viewBox="0 0 920 520" fill="none" stroke="#e8f2ff" stroke-width="3">' +
      '<rect class="tr" x="90" y="120" width="740" height="230"/><path class="tr" d="M90 400 H830 M90 385 V415 M830 385 V415"/><path class="tr" d="M60 120 V350 M45 120 H75 M45 350 H75"/>' +
      '<circle class="tr" cx="830" cy="120" r="34"/><path class="tr" d="M790 120 H870 M830 80 V160"/></svg>' +
      '<div class="tx">' + esc(texto) + '</div><div class="caj">LÁMINA 01 · ESC 1:1</div></div>';
    var w = capa.querySelector(".plano"), trs = capa.querySelectorAll(".tr");
    tl.fromTo(w, { opacity: 0 }, { opacity: 1, duration: 0.2 }, t0);
    trs.forEach(function (p, i) { var L = p.getTotalLength ? p.getTotalLength() : 2000; tl.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 0.45, ease: "power1.inOut" }, t0 + 0.1 + i * 0.08); });
    tl.fromTo(capa.querySelector(".tx"), { opacity: 0, letterSpacing: "18px" }, { opacity: 1, letterSpacing: "2px", duration: 0.5, ease: "power2.out" }, t0 + 0.45);
    tl.to(w, { opacity: 0, duration: 0.25 }, t0 + 2.2);
  };
})();
