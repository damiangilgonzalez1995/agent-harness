// Recurso «mito-realidad» (compartido A/B): dos tarjetas de papel bajo la barbilla.
// Primero la beige «lo que creemos» con el mito, que se tacha a mano con un trazo remate; luego encima,
// algo girada y con cinta salvia, la blanco roto «lo que pasa» con la realidad.
// opts:
//   mito      (str)  frase corta (≤ 60 caracteres para que quepa en 2 líneas).
//   realidad  (str)  frase corta; *palabra* va en cursiva remate.
//   etiquetas (lista de 2 str)  por defecto ["lo que creemos", "lo que pasa"].
//   grande    (bool) tamaño de móvil (~1,3×, frases de 62-66 px). Por defecto true en estilo B, false en A.
// zona: "abajo".
(function () {
  window.REC = window.REC || {};
  var W = 1080, H = 1920;
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function css() {
    if (document.getElementById("css-mito-realidad")) return;
    var s = document.createElement("style"); s.id = "css-mito-realidad";
    s.textContent =
      ".rb-mr{position:absolute;left:0;right:0;color:#3A2E39}" +
      ".rb-mr .tj{position:relative;border-radius:30px;padding:30px 40px 36px;box-shadow:0 16px 40px rgba(58,46,57,.22),0 2px 5px rgba(58,46,57,.12)}" +
      ".rb-mr .uno{margin-left:64px;width:780px;background:#E2DACE;transform:rotate(-2deg)}" +
      ".rb-mr .dos{margin-left:200px;width:820px;margin-top:-4px;background:#FAF6F0;transform:rotate(1.6deg)}" +
      ".rb-mr .eti{display:inline-block;font:700 25px/1 'Outfit';letter-spacing:.1em;text-transform:uppercase;border-radius:20px;padding:9px 18px 10px;margin-bottom:16px}" +
      ".rb-mr .uno .eti{background:#FAF6F0;color:#3A2E39}" +
      ".rb-mr .dos .eti{background:#A3B19B;color:#3A2E39}" +
      ".rb-mr .fr{position:relative;font:500 50px/1.12 'Source Serif 4';letter-spacing:-.01em}" +
      ".rb-mr .uno .fr{font-size:46px;color:rgba(58,46,57,.82)}" +
      ".rb-mr .fr em{font-style:italic;color:#8E73A0;font-weight:600}" +
      ".rb-mr .pw{position:relative;white-space:nowrap}" +
      ".rb-mr .tacha{position:absolute;left:-7px;top:.36em;width:calc(100% + 14px);height:.36em;overflow:visible}" +
      ".rb-mr .tacha path{fill:none;stroke:#8E73A0;stroke-width:8;stroke-linecap:round;vector-effect:non-scaling-stroke}" +
      ".rb-mr .cinta{position:absolute;top:-24px;left:50%;width:190px;height:52px;margin-left:-95px;background:rgba(163,177,155,.82);transform:rotate(-4deg);transform-origin:0 50%}" +
      // «grande» (estilo B o opts.grande): ~1,3× para el móvil, sin pasar del 88 % del alto ni del 8 % derecho
      ".rb-mr.grande .tj{padding:18px 32px 22px;border-radius:34px}" +
      ".rb-mr.grande .uno{margin-left:40px;width:900px}" +
      ".rb-mr.grande .dos{margin-left:96px;width:880px;margin-top:6px}" +
      ".rb-mr.grande .eti{font-size:31px;padding:9px 18px 10px;margin-bottom:10px}" +
      ".rb-mr.grande .fr{font-size:64px;line-height:1.06}" +
      ".rb-mr.grande .uno .fr{font-size:58px}";
    document.head.appendChild(s);
  }
  window.REC["mito-realidad"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var mito = String(opts.mito || "Si me ponen un diagnóstico, ya sé quién soy");
    var real = String(opts.realidad || "Un diagnóstico describe lo que te pasa, *no quién eres*");
    var et = opts.etiquetas || ["lo que creemos", "lo que pasa"];
    var c = (ctx && ctx.cara) || {};
    var grande = opts.grande != null ? !!opts.grande : (ctx && ctx.estilo === "B");
    var top = Math.round((c.barbilla != null ? c.barbilla : .47) * H + (grande ? 2 : 44));
    // tachón palabra a palabra (cada palabra lleva su trazo y se revelan en cadena): no depende de medir el texto
    var pals = mito.split(/\s+/), mitoHtm = pals.map(function (w, i) {
      var y1 = 9 + (i % 3) - 1, y2 = 11 - (i % 2) * 2;
      return '<span class="pw">' + esc(w) + '<svg class="tacha" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0,' + y1 + " C30," + (y1 - 3) + " 70," + (y2 + 3) + " 100," + y2 + '"/></svg></span>';
    }).join(" ");
    capa.innerHTML = '<div class="rb-mr' + (grande ? " grande" : "") + '" style="top:' + top + 'px">' +
      '<div class="tj uno"><div class="eti">' + esc(et[0]) + '</div><div class="fr">' + mitoHtm + '</div></div>' +
      '<div class="tj dos"><div class="cinta"></div><div class="eti">' + esc(et[1]) + '</div><div class="fr">' +
      esc(real).replace(/\*(.+?)\*/g, "<em>$1</em>") + "</div></div></div>";
    var uno = capa.querySelector(".uno"), dos = capa.querySelector(".dos"), tacha = capa.querySelectorAll(".tacha"), cinta = capa.querySelector(".cinta");
    var fin = t0 + dur;
    var tT = t0 + Math.min(0.6, dur * 0.18), tD = tT + 0.7;
    tl.fromTo(uno, { autoAlpha: 0, y: 70, rotation: -6 }, { autoAlpha: 1, y: 0, rotation: -2, duration: 0.45, ease: "power3.out", immediateRender: true }, t0);
    var pt = 0.6 / tacha.length;
    tl.fromTo(tacha, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: pt, ease: "none", stagger: pt, immediateRender: true }, tT);
    tl.to(uno, { scale: 0.97, duration: 0.3, ease: "power2.out" }, tT + 0.4);
    tl.fromTo(dos, { autoAlpha: 0, y: 90, rotation: 7, scale: 0.92 }, { autoAlpha: 1, y: 0, rotation: 1.6, scale: 1, duration: 0.5, ease: "back.out(1.6)", immediateRender: true }, tD);
    tl.fromTo(cinta, { scaleX: 0 }, { scaleX: 1, duration: 0.25, ease: "power2.out", immediateRender: true }, tD + 0.35);
    tl.to(dos, { y: -6, duration: Math.max(0.4, fin - tD - 1.0), ease: "sine.inOut" }, tD + 0.5);
    tl.to([uno, dos], { autoAlpha: 0, y: "+=40", duration: 0.28, ease: "power2.in", stagger: 0.05 }, fin - 0.33);
    return { zona: "abajo" };
  };
})();
