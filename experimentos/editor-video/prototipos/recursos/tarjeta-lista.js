// Recurso «tarjeta-lista» (estilo A, editorial cálido).
// Tarjeta blanco roto (radio 40 px, sombra suave, como las tarjetas de theme.css) bajo la barbilla.
// Título en Outfit 600 con una raya lavanda; 2-4 puntos que aparecen uno a uno: el círculo salvia
// salta con back.out(1.7) y el check se dibuja dentro; el punto en curso va en negrita.
// opts:
//   titulo (str)        título corto de la tarjeta (opcional).
//   items  (str[])      2-3 puntos (cortos: caben ~24 letras por línea; con 4 o con 2 líneas baja del 88 % del alto).
// Tamaños pensados para móvil: título 58 px, puntos 58 px; deja libre el 8 % derecho de los botones de Instagram (con 3 puntos y título llega a ~87 % del alto).
//   ticks  (num[])      opcional, segundos relativos a t0 en que aparece cada punto
//                       (por defecto se reparten entre 0.55 s y dur-0.9 s).
//   lado   (str)        opcional, "centro" (por defecto, bajo la barbilla) o "derecha" (columna estrecha a la derecha).
// zona: "abajo".
(function () {
  window.REC = window.REC || {};
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function css() {
    if (document.getElementById("css-tarjeta-lista")) return;
    var s = document.createElement("style"); s.id = "css-tarjeta-lista";
    s.textContent =
      ".tl-card{position:absolute;background:rgba(250,246,240,.97);border-radius:40px;color:#3A2E39;" +
      "box-shadow:0 24px 60px rgba(58,46,57,.20),0 2px 0 rgba(255,255,255,.9) inset;padding:44px 56px 30px;transform-origin:50% 100%}" +
      ".tl-card .tl-tit{font:600 58px/1.1 'Outfit';letter-spacing:-.015em}" +
      ".tl-card .tl-raya{height:6px;width:130px;border-radius:3px;background:#B09BBA;margin:18px 0 14px;transform-origin:0 50%}" +
      ".tl-card .tl-it{display:flex;align-items:flex-start;gap:30px;padding:10px 0;font:400 58px/1.16 'Outfit';letter-spacing:-.005em}" +
      ".tl-card .tl-it + .tl-it{border-top:2px solid rgba(226,218,206,.9)}" +
      ".tl-card .tl-txt{flex:1;padding-top:2px}" +
      ".tl-card .tl-bola{flex:none;width:64px;height:64px;border-radius:50%;background:#A3B19B;position:relative}" +
      ".tl-card .tl-hueco{flex:none;width:64px;height:64px;border-radius:50%;border:3px dashed #E2DACE;position:absolute;left:0;top:0}" +
      ".tl-card .tl-marca{flex:none;width:64px;height:64px;position:relative}" +
      ".tl-card .tl-bola svg{position:absolute;left:0;top:0;width:64px;height:64px}" +
      ".tl-card .tl-bola path{fill:none;stroke:#FAF6F0;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}";
    document.head.appendChild(s);
  }
  window.REC["tarjeta-lista"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var cara = (ctx && ctx.cara) || { barbilla: 0.47 };
    var items = (opts.items && opts.items.length ? opts.items : ["Punto uno", "Punto dos"]).slice(0, 4);
    var top = Math.round(cara.barbilla * 1920 + 26);
    var geo = opts.lado === "derecha" ? "right:92px;width:560px;" : "left:70px;right:92px;";
    var h = '<div class="tl-card" style="top:' + top + "px;" + geo + '">';
    if (opts.titulo) h += '<div class="tl-tit">' + esc(opts.titulo) + '</div><div class="tl-raya"></div>';
    else h += '<div style="height:6px"></div>';
    items.forEach(function (it) {
      h += '<div class="tl-it"><div class="tl-marca"><div class="tl-hueco"></div><div class="tl-bola">' +
        '<svg viewBox="0 0 56 56"><path d="M16 29 L25 38 L41 19"/></svg></div></div><div class="tl-txt">' + esc(it) + "</div></div>";
    });
    capa.innerHTML = h + "</div>";
    var card = capa.querySelector(".tl-card"), raya = capa.querySelector(".tl-raya");
    var filas = capa.querySelectorAll(".tl-it");

    tl.fromTo(card, { opacity: 0, y: 80, scale: 0.96, rotation: -1.2 },
      { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.5, ease: "power3.out", immediateRender: true }, t0);
    if (raya) tl.fromTo(raya, { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: "power2.inOut", immediateRender: true }, t0 + 0.25);

    var n = filas.length, ini = 0.55, fin = Math.max(ini + 0.3, dur - 0.9);
    var ticks = opts.ticks && opts.ticks.length >= n ? opts.ticks :
      items.map(function (_, i) { return n === 1 ? ini : ini + (fin - ini) * i / (n - 1); });
    for (var i = 0; i < n; i++) {
      var f = filas[i], bola = f.querySelector(".tl-bola"), txt = f.querySelector(".tl-txt"), p = f.querySelector("path");
      var t = t0 + ticks[i];
      p.style.strokeDasharray = 40;
      tl.fromTo(txt, { opacity: 0.28, x: -10 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out", immediateRender: true }, t);
      tl.fromTo(bola, { scale: 0 }, { scale: 1, duration: 0.42, ease: "back.out(1.7)", immediateRender: true }, t);
      tl.fromTo(p, { strokeDashoffset: 40 }, { strokeDashoffset: 0, duration: 0.3, ease: "power2.out", immediateRender: true }, t + 0.14);
      // El punto en curso va en negrita; al llegar el siguiente vuelve a peso normal.
      tl.set(txt, { fontWeight: 600 }, t);
      if (i < n - 1) tl.set(txt, { fontWeight: 400 }, t0 + ticks[i + 1]);
    }
    tl.to(card, { opacity: 0, y: 40, scale: 0.98, duration: 0.32, ease: "power2.in" }, t0 + dur - 0.32);
    return { zona: "abajo" };
  };
})();
