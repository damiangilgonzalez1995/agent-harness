// Recurso «chat-comentarios» (compartido A/B).
// 2-4 bocadillos estilo chat de la marca (como el estilo chat de theme.css): salvia a la izquierda y
// beige a la derecha, alternos, radio 56 px con colita, Outfit. Cabecera opcional en pastilla blanco roto.
// Entran uno a uno desde su lado con un pequeño rebote (back.out(1.6)), y los anteriores suben un poco
// para hacer sitio. Bajo la barbilla. Tamaños pensados para móvil (bocadillo 62 px; deja libre el 8 % derecho): con cabecera y 2 mensajes llega a ~85 % del alto;
// con 3 pasa del 88 % (zona de botones de Instagram) salvo que la barbilla quede alta.
// opts:
//   titulo   (str)              opcional, cabecera (p. ej. "comentarios").
//   mensajes (str[] | obj[])    2-4 mensajes; cada uno un texto o {texto, quien}. `quien` (opcional)
//                               sale pequeño encima del texto (p. ej. "@lucia_88"). *palabra* va en negrita.
//   ticks    (num[])            opcional, segundos relativos a t0 en que entra cada bocadillo.
// zona: "abajo".
(function () {
  window.REC = window.REC || {};
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function css() {
    if (document.getElementById("css-chat-comentarios")) return;
    var s = document.createElement("style"); s.id = "css-chat-comentarios";
    s.textContent =
      ".cc-chat{position:absolute;left:70px;right:92px;display:flex;flex-direction:column;gap:20px}" +
      ".cc-chat .cc-cab{align-self:center;display:flex;align-items:center;gap:16px;height:80px;padding:0 40px;border-radius:40px;" +
      "background:rgba(250,246,240,.95);color:#3A2E39;font:600 40px/1 'Outfit';letter-spacing:.14em;text-transform:uppercase;" +
      "box-shadow:0 8px 22px rgba(58,46,57,.16)}" +
      ".cc-chat .cc-cab i{display:block;width:18px;height:18px;border-radius:50%;background:#A3B19B}" +
      ".cc-chat .cc-b{position:relative;max-width:900px;padding:26px 48px 30px;border-radius:64px;color:#3A2E39;" +
      "font:500 62px/1.15 'Outfit';letter-spacing:-.005em;box-shadow:0 14px 34px rgba(58,46,57,.18)}" +
      ".cc-chat .cc-b b{font-weight:700}" +
      ".cc-chat .cc-b .cc-q{display:block;font:600 36px/1 'Outfit';letter-spacing:.02em;opacity:.7;margin-bottom:8px}" +
      ".cc-chat .cc-iz{align-self:flex-start;background:#A3B19B;transform-origin:0 100%}" +
      ".cc-chat .cc-de{align-self:flex-end;background:#E2DACE;transform-origin:100% 100%}" +
      ".cc-chat .cc-b::after{content:'';position:absolute;bottom:-28px;border:20px solid transparent}" +
      ".cc-chat .cc-iz::after{left:50px;border-top:28px solid #A3B19B;border-left:28px solid #A3B19B}" +
      ".cc-chat .cc-de::after{right:50px;border-top:28px solid #E2DACE;border-right:28px solid #E2DACE}";
    document.head.appendChild(s);
  }
  window.REC["chat-comentarios"] = function (tl, capa, t0, dur, opts, ctx) {
    css();
    opts = opts || {};
    var cara = (ctx && ctx.cara) || { barbilla: 0.47 };
    var msgs = (opts.mensajes && opts.mensajes.length ? opts.mensajes : ["¿Esto me pasa solo a mí?", "Literal, soy yo"]).slice(0, 4);
    var top = Math.round(cara.barbilla * 1920 + 26);
    var h = '<div class="cc-chat" style="top:' + top + 'px">';
    if (opts.titulo) h += '<div class="cc-cab"><i></i>' + esc(opts.titulo) + "</div>";
    msgs.forEach(function (m, i) {
      var o = typeof m === "string" ? { texto: m } : (m || {});
      var txt = esc(o.texto).replace(/\*(.+?)\*/g, "<b>$1</b>");
      h += '<div class="cc-b ' + (i % 2 ? "cc-de" : "cc-iz") + '">' + (o.quien ? '<span class="cc-q">' + esc(o.quien) + "</span>" : "") + txt + "</div>";
    });
    capa.innerHTML = h + "</div>";
    var cab = capa.querySelector(".cc-cab"), bs = capa.querySelectorAll(".cc-b");
    var n = bs.length;

    // La columna está anclada arriba, justo bajo la barbilla (todos los bocadillos ocupan su sitio desde el principio, invisibles);
    // al llegar uno nuevo, los anteriores dan un pequeño empujón hacia arriba, como en un chat.
    if (cab) tl.fromTo(cab, { opacity: 0, y: 16, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "power3.out", immediateRender: true }, t0);
    var ini = cab ? 0.3 : 0.05, fin = Math.max(ini + 0.3, dur - 1.1);
    var ticks = opts.ticks && opts.ticks.length >= n ? opts.ticks :
      msgs.map(function (_, i) { return n === 1 ? ini : ini + (fin - ini) * i / (n - 1); });
    for (var i = 0; i < n; i++) {
      var b = bs[i], t = t0 + ticks[i], dx = i % 2 ? 60 : -60;
      tl.fromTo(b, { opacity: 0, scale: 0.6, x: dx, y: 30 },
        { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.45, ease: "back.out(1.6)", immediateRender: true }, t);
      // Los de antes hacen un pequeño empujón hacia arriba al llegar el nuevo.
      for (var j = 0; j < i; j++) tl.fromTo(bs[j], { y: 24 }, { y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, t);
      if (cab && i > 0) tl.fromTo(cab, { y: 24 }, { y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, t);
    }
    var ts = t0 + dur - 0.35;
    var todo = cab ? [cab].concat([].slice.call(bs)) : [].slice.call(bs);
    tl.to(todo, { opacity: 0, y: 30, duration: 0.3, ease: "power2.in", stagger: 0.03 }, ts);
    return { zona: "abajo" };
  };
})();
