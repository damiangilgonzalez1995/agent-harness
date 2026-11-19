// Isométrico: un bloque 3D de tres caras (luz arriba, media izquierda, sombra derecha) que cae y rebota con el texto encima (globo 3).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["isometrico"] = function (tl, capa, t0, texto) {
    css("css-iso", ".iso{position:absolute;left:50%;top:300px;width:0;height:0}.iso .pila{position:absolute;left:-330px;top:0;width:660px;height:420px}" +
      ".iso svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 30px 30px rgba(0,0,0,.35))}" +
      ".iso .tx{position:absolute;left:110px;right:110px;top:78px;height:120px;display:flex;align-items:center;justify-content:center;text-align:center;font:900 64px/1 'Segoe UI',system-ui,sans-serif;color:#3a2a20;transform:skewY(-0deg)}");
    capa.innerHTML = '<div class="iso"><div class="pila"><svg viewBox="0 0 660 420">' +
      '<polygon points="330,10 650,150 330,290 10,150" fill="#f6d9a0"/><polygon points="10,150 330,290 330,410 10,270" fill="#d7a35a"/><polygon points="650,150 330,290 330,410 650,270" fill="#a46a35"/>' +
      '</svg><div class="tx">' + esc(texto) + "</div></div></div>";
    var p = capa.querySelector(".pila");
    tl.fromTo(p, { y: -500, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "bounce.out" }, t0);
    tl.fromTo(capa.querySelector(".tx"), { scale: 0 }, { scale: 1, duration: 0.25, ease: "back.out(3)" }, t0 + 0.5);
    tl.to(p, { y: -12, duration: 0.6, yoyo: true, repeat: 1, ease: "sine.inOut" }, t0 + 0.9);
    tl.to(p, { y: -400, opacity: 0, duration: 0.3, ease: "power2.in" }, t0 + 2.2);
  };
})();
