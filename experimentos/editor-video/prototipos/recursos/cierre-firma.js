// Recurso «cierre-firma» (compartido A/B). Duración típica 2.5-3 s.
// El vídeo se funde a blanco roto con manchas difuminadas lavanda y salvia (blur 80 px) que derivan
// despacio; aparece el logo del abrazo, «@tuamigalapsicologa» en Outfit y, opcional, una frase en
// Source Serif cursiva. Al final no sale: se queda (es el último plano).
// Necesita la imagen recursos/img/abrazo-berenjena.png junto al index.html de la composición.
// opts:
//   frase  (str)  opcional, frase corta de despedida (1-2 líneas). *palabra* va en remate #8E73A0.
//   handle (str)  opcional, por defecto "@tuamigalapsicologa".
//   logo   (str)  opcional, ruta del logo (por defecto "recursos/img/abrazo-berenjena.png").
// zona: "pantalla".
(function () {
  window.REC = window.REC || {};
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function css() {
    if (document.getElementById("css-cierre-firma")) return;
    var s = document.createElement("style"); s.id = "css-cierre-firma";
    s.textContent =
      ".cf-fondo{position:absolute;inset:0;background:#FAF6F0;overflow:hidden}" +
      ".cf-fondo i{position:absolute;display:block;border-radius:50%;filter:blur(80px)}" +
      ".cf-fondo .m1{width:820px;height:820px;left:-300px;top:-160px;background:#B09BBA;opacity:.75}" +
      ".cf-fondo .m2{width:760px;height:760px;right:-320px;bottom:-120px;background:#A3B19B;opacity:.7}" +
      ".cf-fondo .m3{width:480px;height:480px;right:-80px;top:520px;background:#E2DACE;opacity:.9}" +
      ".cf-fondo .m4{width:420px;height:420px;left:-60px;bottom:280px;background:#B09BBA;opacity:.4}" +
      ".cf-cont{position:absolute;left:100px;right:100px;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#3A2E39}" +
      ".cf-cont .cf-logo{width:340px;height:auto;mix-blend-mode:multiply}" +
      ".cf-cont .cf-frase{font:italic 400 86px/1.08 'Source Serif 4';letter-spacing:-.015em;margin-top:70px;text-wrap:balance}" +
      ".cf-cont .cf-frase em{color:#8E73A0;font-weight:500}" +
      ".cf-cont .cf-raya{width:120px;height:4px;border-radius:2px;background:#B09BBA;margin:64px 0 34px}" +
      ".cf-cont .cf-handle{font:500 44px/1 'Outfit';letter-spacing:.03em;color:#3A2E39}" +
      ".cf-cont .cf-handle b{font-weight:500;color:#8E73A0}";
    document.head.appendChild(s);
  }
  window.REC["cierre-firma"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var handle = esc(opts.handle || "@tuamigalapsicologa").replace(/^@/, "<b>@</b>");
    var frase = opts.frase ? esc(opts.frase).replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>") : "";
    capa.innerHTML = '<div class="cf-fondo"><i class="m1"></i><i class="m2"></i><i class="m3"></i><i class="m4"></i></div>' +
      '<div class="cf-cont"><img class="cf-logo" src="' + esc(opts.logo || "recursos/img/abrazo-berenjena.png") + '" alt="">' +
      (frase ? '<div class="cf-frase">' + frase + "</div>" : "") +
      '<div class="cf-raya"></div><div class="cf-handle">' + handle + "</div></div>";
    var fondo = capa.querySelector(".cf-fondo"), ms = capa.querySelectorAll(".cf-fondo i");
    var logo = capa.querySelector(".cf-logo"), fr = capa.querySelector(".cf-frase");
    var raya = capa.querySelector(".cf-raya"), hd = capa.querySelector(".cf-handle");

    tl.fromTo(fondo, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: "power2.inOut", immediateRender: true }, t0);
    // Las manchas derivan durante todo el cierre (deterministas: desplazamientos fijos).
    var deriva = [[120, 90], [-110, -80], [-70, 60], [80, -50]];
    for (var i = 0; i < ms.length; i++) {
      tl.fromTo(ms[i], { x: 0, y: 0, scale: 0.85 }, { x: deriva[i][0], y: deriva[i][1], scale: 1.08, duration: dur, ease: "sine.inOut", immediateRender: true }, t0);
    }
    tl.fromTo(logo, { opacity: 0, scale: 0.86, y: 20, filter: "blur(6px)" },
      { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", duration: 0.6, ease: "power3.out", immediateRender: true }, t0 + 0.35);
    // Latido suave del abrazo.
    tl.to(logo, { scale: 1.05, duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: 1 }, t0 + 1.05);
    if (fr) tl.fromTo(fr, { opacity: 0, y: 18, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "power3.out", immediateRender: true }, t0 + 0.6);
    tl.fromTo(raya, { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: "power2.inOut", immediateRender: true }, t0 + 0.8);
    tl.fromTo(hd, { opacity: 0, y: 12, letterSpacing: "0.12em" }, { opacity: 1, y: 0, letterSpacing: "0.03em", duration: 0.6, ease: "power3.out", immediateRender: true }, t0 + 0.9);
    return { zona: "pantalla" };
  };
})();
