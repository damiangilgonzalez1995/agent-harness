// Papel recortado: 3 capas de cartulina con bordes irregulares y sombra, que entran giradas a saltos (globo 2, toolandtea 08).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["papel-recortado"] = function (tl, capa, t0, texto) {
    css("css-papel", ".papel{position:absolute;left:0;right:0;top:270px;height:560px}.papel .c{position:absolute;filter:drop-shadow(6px 8px 0 rgba(58,22,8,.28)) url(#bordes-papel)}" +
      ".papel .c1{left:90px;right:120px;top:40px;height:430px;background:#2f6f73;transform:rotate(-3deg)}.papel .c2{left:130px;right:80px;top:70px;height:380px;background:#e8b04a;transform:rotate(2.5deg)}" +
      ".papel .c3{left:150px;right:150px;top:110px;min-height:300px;background:#f7ead2;display:flex;align-items:center;justify-content:center;padding:30px;text-align:center;font:900 92px/1 Georgia,'Times New Roman',serif;color:#c4613f}");
    capa.innerHTML = '<svg width="0" height="0" style="position:absolute"><filter id="bordes-papel"><feTurbulence baseFrequency="0.04" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter></svg>' +
      '<div class="papel"><div class="c c1"></div><div class="c c2"></div><div class="c c3">' + esc(texto) + "</div></div>";
    var c = capa.querySelectorAll(".papel .c");
    tl.from(c, { y: 260, rotation: function (i) { return [-14, 10, -8][i]; }, opacity: 0, duration: 0.36, ease: "steps(5)", stagger: 0.14 }, t0);
    tl.to(c, { y: function (i) { return [-6, 4, -3][i]; }, duration: 0.5, yoyo: true, repeat: 2, ease: "sine.inOut" }, t0 + 0.75);
    tl.to(c, { y: -320, opacity: 0, duration: 0.3, ease: "steps(4)", stagger: 0.05 }, t0 + 2.1);
  };
})();
