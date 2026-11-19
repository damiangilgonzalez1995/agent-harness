// Interfaz: una tarjeta de app cálida con cursor que pulsa un botón que pasa a verde (toolandtea 02).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["interfaz"] = function (tl, capa, t0, texto) {
    css("css-ui", ".ui{position:absolute;left:110px;right:110px;top:300px;background:#fbf7f1;border-radius:36px;padding:44px 48px;box-shadow:0 24px 70px rgba(60,40,20,.35);font:600 40px/1.25 'Segoe UI',system-ui,sans-serif;color:#2b2420}" +
      ".ui .tit{font-weight:800;font-size:64px;margin-bottom:30px}.ui .btn{display:inline-block;background:#e86a33;color:#fff;border-radius:999px;padding:20px 46px;font-weight:800}" +
      ".ui .cursor{position:absolute;width:56px;height:56px;left:70%;top:120%}");
    capa.innerHTML = '<div class="ui"><div class="tit">' + esc(texto) + '</div><span class="btn">Aplicar</span>' +
      '<svg class="cursor" viewBox="0 0 24 24"><path d="M3 2l17 9-7 2-3 8z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg></div>';
    var w = capa.querySelector(".ui"), b = capa.querySelector(".btn"), c = capa.querySelector(".cursor");
    tl.fromTo(w, { y: 60, opacity: 0, scale: 0.95 }, { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: "back.out(1.6)" }, t0);
    tl.fromTo(c, { left: "85%", top: "130%" }, { left: "30%", top: "78%", duration: 0.6, ease: "power2.inOut" }, t0 + 0.4);
    tl.to(b, { scale: 0.92, duration: 0.08, yoyo: true, repeat: 1 }, t0 + 1.02);
    tl.to(b, { backgroundColor: "#2fb45a", duration: 0.2 }, t0 + 1.1);
    tl.call(function () { b.textContent = "✓ Listo"; }, null, t0 + 1.12);
    tl.call(function () { b.textContent = "Aplicar"; }, null, t0 + 0.001);
    tl.to(w, { y: -50, opacity: 0, duration: 0.25, ease: "power2.in" }, t0 + 2.2);
  };
})();
