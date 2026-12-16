// Recurso de ejemplo: una placa beige bajo la barbilla con una etiqueta y una frase.
// opts: {texto: "frase", etiqueta: "opcional"}. Ocupa la zona «abajo».
(function () {
  window.REC = window.REC || {};
  function esc(t) { return String(t || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function css() {
    if (document.getElementById("css-placa-prueba")) return;
    var s = document.createElement("style"); s.id = "css-placa-prueba";
    s.textContent =
      ".placa{position:absolute;left:90px;right:120px;padding:40px 56px 48px;background:#E2DACE;border-radius:44px;" +
      "box-shadow:0 18px 50px rgba(58,46,57,.22);color:#3A2E39}" +
      ".placa .eti{display:inline-block;font:600 28px/1 'Outfit';letter-spacing:.08em;text-transform:uppercase;" +
      "background:#A3B19B;color:#3A2E39;border-radius:22px;padding:10px 22px 11px;margin-bottom:24px}" +
      ".placa .fr{font:400 62px/1.14 'Source Serif 4';text-wrap:balance}" +
      ".placa .fr em{font-style:italic;color:#8E73A0}" +
      ".placa .raya{height:6px;width:120px;border-radius:3px;background:#B09BBA;margin-top:28px;transform-origin:0 50%}";
    document.head.appendChild(s);
  }
  window.REC["placa-prueba"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    var cara = (ctx && ctx.cara) || { barbilla: 0.6 };
    var top = Math.round(cara.barbilla * 1920 + 40);
    var texto = esc(opts.texto || "Placa de prueba").replace(/\*(.+?)\*/g, "<em>$1</em>");
    capa.innerHTML = '<div class="placa" style="top:' + top + 'px"><div class="eti">' + esc(opts.etiqueta || "prueba") +
      '</div><div class="fr">' + texto + '</div><div class="raya"></div></div>';
    var p = capa.querySelector(".placa"), raya = capa.querySelector(".raya");
    tl.fromTo(p, { opacity: 0, y: 70, rotation: -1.5 }, { opacity: 1, y: 0, rotation: 0, duration: 0.5, ease: "power3.out", immediateRender: true }, t0);
    tl.fromTo(raya, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "power2.inOut", immediateRender: true }, t0 + 0.3);
    tl.to(p, { y: -6, duration: Math.max(0.5, dur - 1.0), ease: "sine.inOut" }, t0 + 0.5);
    tl.to(p, { opacity: 0, y: 40, duration: 0.3, ease: "power2.in" }, t0 + dur - 0.3);
    return { zona: "abajo" };
  };
})();
