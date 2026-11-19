// Terminal: una ventana oscura de Mac que se escribe sola, con cursor y check verde final (toolandtea 01).
(function () {
  window.ANIM = window.ANIM || {};
  function css(id, txt) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = txt; document.head.appendChild(s); }
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  window.ANIM["terminal"] = function (tl, capa, t0, texto) {
    css("css-term", ".term{position:absolute;left:90px;right:90px;top:300px;background:#16181d;border-radius:26px;box-shadow:0 30px 80px rgba(0,0,0,.55);overflow:hidden;font:600 54px/1.3 Consolas,'Cascadia Mono',monospace;color:#e8e8e8}" +
      ".term .bar{height:64px;background:#2a2d34;display:flex;gap:16px;align-items:center;padding:0 26px}.term .bar i{width:22px;height:22px;border-radius:50%;display:block}" +
      ".term .cuerpo{padding:30px 38px 38px}.term .pr{color:#7ee787}.term .cur{display:inline-block;width:28px;height:56px;background:#e8e8e8;vertical-align:-8px;margin-left:6px}.term .ok{color:#7ee787;opacity:0}");
    var t = String(texto || "");
    capa.innerHTML = '<div class="term"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div>' +
      '<div class="cuerpo"><span class="pr">&gt; </span><span class="tx"></span><span class="cur"></span><div class="ok">✓ hecho</div></div></div>';
    var w = capa.querySelector(".term"), tx = capa.querySelector(".tx"), cur = capa.querySelector(".cur");
    tl.fromTo(w, { y: 80, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, t0);
    var paso = Math.min(0.06, 1.1 / Math.max(1, t.length));
    for (var i = 1; i <= t.length; i++) { (function (n) { tl.call(function () { tx.innerHTML = esc(t.slice(0, n)); }, null, t0 + 0.3 + n * paso); })(i); }
    tl.call(function () { tx.innerHTML = ""; }, null, t0 + 0.001);
    tl.to(cur, { opacity: 0, duration: 0.01, repeat: 7, yoyo: true, repeatDelay: 0.14 }, t0 + 0.3);
    tl.to(capa.querySelector(".ok"), { opacity: 1, duration: 0.15 }, t0 + 0.45 + t.length * paso);
    tl.to(w, { y: -60, opacity: 0, duration: 0.25, ease: "power2.in" }, t0 + 2.2);
  };
})();
