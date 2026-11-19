// Mapa con ruta: fondo crema, una ruta que se dibuja, un marcador que la recorre y la etiqueta al llegar (toolandtea 06).
// Texto "Origen → Destino" (o "Origen > Destino"); si no hay flecha, todo el texto es el destino. Ruta estilizada, no geográfica.
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["mapa-ruta"] = function (tl, capa, t0, texto) {
    css("css-mapa", ".mapa{position:absolute;left:80px;right:80px;top:280px;height:520px;background:#f4ead8;border:5px solid #2a2320;border-radius:30px;overflow:hidden}" +
      ".mapa svg{position:absolute;inset:0;width:100%;height:100%}.mapa .et{position:absolute;font:800 44px 'Segoe UI',system-ui,sans-serif;color:#2a2320;background:#fff;border:4px solid #2a2320;border-radius:14px;padding:6px 18px;opacity:0}");
    var partes = String(texto || "").split(/\s*(?:→|->|>)\s*/), a = partes.length > 1 ? partes[0] : "", b = partes[partes.length - 1];
    capa.innerHTML = '<div class="mapa"><svg viewBox="0 0 920 520"><path d="M0 400 Q200 330 330 420 T640 380 T920 300" fill="none" stroke="#d8cbb2" stroke-width="40"/>' +
      '<path class="ruta" d="M120 400 C260 120 520 460 780 150" fill="none" stroke="#e8462a" stroke-width="12" stroke-linecap="round" stroke-dasharray="14 18"/>' +
      '<circle class="pin" r="22" fill="#e8462a" stroke="#2a2320" stroke-width="6"/></svg>' +
      (a ? '<div class="et a" style="left:40px;top:420px">' + esc(a) + "</div>" : "") + '<div class="et b" style="right:40px;top:40px">' + esc(b) + "</div></div>";
    var w = capa.querySelector(".mapa"), ruta = capa.querySelector(".ruta"), pin = capa.querySelector(".pin"), L = ruta.getTotalLength();
    tl.fromTo(w, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" }, t0);
    if (a) tl.to(capa.querySelector(".et.a"), { opacity: 1, duration: 0.2 }, t0 + 0.2);
    var obj = { p: 0 };
    tl.fromTo(ruta, { strokeDashoffset: L, strokeDasharray: L }, { strokeDashoffset: 0, duration: 1.2, ease: "power1.inOut" }, t0 + 0.3);
    tl.fromTo(obj, { p: 0 }, { p: 1, duration: 1.2, ease: "power1.inOut", onUpdate: function () { var q = ruta.getPointAtLength(obj.p * L); pin.setAttribute("cx", q.x); pin.setAttribute("cy", q.y); } }, t0 + 0.3);
    tl.fromTo(capa.querySelector(".et.b"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.25, ease: "back.out(2)" }, t0 + 1.5);
    tl.to(w, { scale: 1.06, transformOrigin: "85% 20%", duration: 0.6 }, t0 + 1.5);
    tl.to(w, { opacity: 0, duration: 0.25 }, t0 + 2.2);
  };
})();
