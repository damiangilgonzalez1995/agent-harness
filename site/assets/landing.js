// Plankton sea, kernel diagram, memory brain, terminals, Inspo wall, counters, copy buttons, reveals.
// plankton.js is a prebuilt bundle of ascii-animals (MIT), plankton only, built with esbuild.
import { AnimalEngine, plankton } from "./plankton.js";
import { mountKernel } from "./kernel.js";
import { mountMethod } from "./method.js";
import { mountBrain, mountMemoryChat } from "./brain.js";
import { tabbedTerminal, loopTerminal } from "./terminal.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ── the sea ─────────────────────────────────────────── */
// Cell size in CSS px. The engine sizes cells from the width (width / 124 / detail),
// so pick the detail that gives this size on any screen. 1 CSS px is the finest that stays fluid:
// one device pixel (0.5 on retina) quadruples the cells and drops to ~17 fps.
const CELL = 1;
// Fish per screen: the engine places one per ~170,000 px² at density 1 (about 8 on a laptop).
const FISH = 0.8;
const detailFor = (width) => Math.max(1, width / 124 / CELL);
const sea = $("#sea");
try {
  const engine = new AnimalEngine(sea, { animal: plankton, theme: "dark", tuning: { detail: detailFor(innerWidth), density: FISH, wake: 1.8, glow: 1.7, plankton: 0.9, afterglow: 2.6, brush: 5, splash: 0.4 } });
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => engine.set("detail", detailFor(innerWidth)), 150);
  });
  // The engine only lights the water when the pointer is over the canvas itself.
  // Text and cards sit on top, so pass those moves through too: the water glows under the page.
  window.addEventListener("pointermove", (e) => {
    if (still.matches || e.target === sea) return;
    engine.flock?.animal?.hover?.(e.clientX, e.clientY, engine.flock);
  }, { passive: true });
} catch (err) {
  console.warn("plankton sea disabled:", err);
  sea.remove();
}

/* ── kernel + memory ─────────────────────────────────── */
const kernel = $("#kernel");
if (kernel) mountKernel(kernel);
const method = $("#metodo");
if (method) mountMethod(method);

const brainRoot = $("#brain");
if (brainRoot) {
  const brain = mountBrain(brainRoot);
  mountMemoryChat($("#memchat"), brain, brainRoot);
}

/* ── skills terminal ─────────────────────────────────── */
// Every claim below comes from README.md §6 "Skills útiles". Item shapes: see terminal.js.
const SKILLS = {
  "no-me-rayes": {
    title: "claude · ~/mi-app", foot: "no-me-rayes · en cada respuesta", busy: "pensando",
    prompt: "›", cmd: "¿cómo va el login?",
    lines: [
      { spin: "revisando lo que ha pasado…", done: '<span class="t-dim">respuesta en viñetas, una idea por línea</span>', ms: 900 },
      { k: "✅ Hecho", v: "login con email · tests en verde", delay: 420 },
      { k: "🔄 Ahora", v: "el botón de Google" },
      { k: "⛔ Bloqueos", v: '<span class="t-bad">falta el client ID de Google</span>' },
      { k: "📌 Resumen", v: "<b>con el ID, listo hoy</b>" },
      ['<span class="t-dim">— sin muros de texto</span>', 600],
    ],
  },
  wayfinder: {
    title: "claude · /wayfinder", foot: "skill · wayfinder", busy: "trazando el mapa",
    prompt: "›", cmd: "/wayfinder migrar los pagos a Stripe", hint: '<b>/wayfinder</b>  <span class="t-dim">demasiado grande para una sesión</span>',
    lines: [
      { spin: "nombrando el destino…", done: '<span class="t-dim">destino:</span> la spec de la migración', delay: 200 },
      { spin: "mapeando la frontera en anchura…", done: "6 decisiones abiertas · 2 tomables ya", ms: 1200 },
      { spin: "gh issue create --label wayfinder:map", done: "<b>mapa</b> creado en el issue tracker", ms: 900 },
      { k: '<span class="t-ok">●</span> frontera', v: "¿webhooks o polling?" },
      { k: '<span class="t-warn">●</span> bloqueado', v: "¿cómo migrar las suscripciones?" },
      { k: '<span class="t-dim">░</span> niebla', v: '<span class="t-dim">aún sin especificar</span>' },
      { bar: "una sesión · un ticket de decisión", done: "decidido: webhooks · la niebla se despeja", ms: 1300 },
      ['<span class="t-dim">— planifica, no ejecuta · camino claro →</span> <b>to-spec</b>', 600],
    ],
  },
  pr: {
    title: "claude · /pr", foot: "skill · pr", busy: "preparando la PR",
    prompt: "›", cmd: "/pr", hint: '<b>/pr</b>  <span class="t-dim">la PR que se entiende sin leer el diff</span>',
    lines: [
      { spin: "leyendo el diff…", done: '<span class="t-dim">después de</span> code-review <span class="t-dim">· diff leído</span>', delay: 200 },
      { k: "Qué faltaba", v: "el login no aceptaba Google" },
      { k: "Por qué cambia", v: "quien usa Google no podía entrar" },
      { k: "Resumen", v: "visual: antes → después" },
      { k: "Evidencia", v: "capturas de antes y después" },
      { k: "Peligro", v: '<span class="t-warn">puerta de dos sentidos · radio pequeño</span>' },
      { bar: "título vs regla de CI", done: "título comprobado contra la regla de CI", ms: 1100 },
      ['<span class="t-ok">✓</span> gh pr create  <span class="t-dim">→</span>  <b>PR #42</b>', 500],
    ],
  },
  sweep: {
    title: "claude · /sweep", foot: "skill · sweep", busy: "barriendo",
    prompt: "›", cmd: "/sweep", hint: '<b>/sweep</b>  <span class="t-dim">barrer el contexto que ya no es verdad</span>',
    lines: [
      { bar: "escaneando TODOs, tickets, wiki, lecciones, CLAUDE.md", done: "14 afirmaciones comprobables", delay: 200 },
      { spin: "pruebas en git · log -S · blame · status:", done: "pruebas de git reunidas" },
      { spin: "verificador a ciegas, con contexto limpio…", done: "verificado a ciegas · ante la duda, no se toca", ms: 1300 },
      ['<span class="t-nw"><span class="t-bad">■</span> obsoleto 9</span>  <span class="t-nw"><span class="t-warn">■</span> conflicto 2</span>  <span class="t-nw"><span class="t-dim">■</span> sin pruebas 3</span>', 500],
      { k: '<span class="t-warn">conflicto</span>', v: "te enseño las dos fuentes y decides tú" },
      { k: '<span class="t-dim">sin pruebas</span>', v: "no se toca: viejo no es falso" },
      { q: "¿Archivo estas 9?", a: "sí", delay: 500 },
      { spin: "git mv → docs/archive/", done: "9 archivadas · nunca se borra nada", ms: 800 },
    ],
  },
  overview: {
    title: "claude · /overview scan", foot: "skill · overview", busy: "revisando zonas",
    prompt: "›", cmd: "/overview scan", hint: '<b>/overview</b>  <span class="t-dim">qué está revisado, qué está mal</span>',
    lines: [
      { spin: "comparando lo revisado con el contenido de hoy…", done: "4 zonas · los fallos primero", ms: 1300, delay: 200 },
      { k: '<span class="t-bad">●</span> security', v: '2 fallos <span class="t-dim">→ secure-coding</span>' },
      { k: '<span class="t-dim">○</span> database', v: 'nunca revisada <span class="t-dim">→ code-review</span>' },
      { k: '<span class="t-warn">●</span> docs', v: "no cuadran con el código" },
      { k: '<span class="t-ok">●</span> frontend', v: "revisada con el contenido de hoy" },
      ['<b>empieza por security</b>', 500],
      '<span class="t-dim">/overview show → dashboard · /overview informe → la carta</span>',
    ],
  },
  retro: {
    title: "claude · /retro", foot: "skill · retro", busy: "repasando",
    prompt: "›", cmd: "/retro", hint: '<b>/retro</b>  <span class="t-dim">qué cambiar para la próxima sesión</span>',
    lines: [
      { spin: "repasando la sesión…", done: "sesión repasada", ms: 1300, delay: 200 },
      '<b>3 cambios para la próxima:</b>',
      { k: "instrucciones", v: "CLAUDE.md: «corre los tests antes de cerrar»" },
      { k: "navegación", v: "wiki: cómo se siembra la base de datos" },
      { k: "comprobaciones", v: "marcar como lento el test de pagos" },
      ['<span class="t-dim">— cambios concretos, no una charla</span>', 600],
    ],
  },
};
const skillsTerm = $("#skills-term");
if (skillsTerm) tabbedTerminal(skillsTerm, SKILLS);

/* ── install terminal ────────────────────────────────── */
const installBody = $("#install-term");
// The flow from README.md §1 "Instalar" and §9: four questions, read only the root,
// print the exact plan (with its id), write nothing until it is accepted.
if (installBody) loopTerminal(installBody, {
  title: "zsh · ~/mi-app", foot: "onboard", busy: "onboarding",
  cmd: "npx @damiangilgonzalez/agent-harness@latest onboard",
  lines: [
    { spin: "descargando harness@latest", done: "harness listo", ms: 800, delay: 200 },
    '<span class="t-dim">cuatro preguntas:</span>',
    { q: "Nivel técnico", a: "mixto", delay: 300 },
    { q: "Acompañamiento", a: "L1", delay: 200 },
    { q: "Tipo de proyecto", a: "software", delay: 200 },
    { q: "Objetivo", a: "app de reservas", delay: 200 },
    { spin: "leyendo solo la raíz del proyecto…", done: 'raíz leída <span class="t-dim">· nada escrito todavía</span>', ms: 1200 },
    ['<b>Plan exacto</b> <span class="t-dim">· id 3f9c…a71e</span>', 500],
    { k: "skills", v: '.agent-harness/skills/ <span class="t-dim">· cada asistente las enlaza</span>' },
    { k: "hooks", v: "gate · danger-guard · ship-guard…" },
    { k: "git", v: 'lo compartido <span class="t-dim">· el estado de tu máquina, no</span>' },
    { q: "¿Aceptas el plan?", a: "sí", delay: 600 },
    { bar: "escribiendo", done: 'escrito <span class="t-dim">· después de tu sí</span>', ms: 1300 },
    ['<span class="t-ok">listo.</span> Abre tu agente y pídele algo.', 400],
  ],
});

/* ── Inspo wall ──────────────────────────────────────── */
const wall = $("#inspo-wall");
if (wall) {
  const PALETTES = [
    ["#0f1117", "#e8ecf4", "#28e1ff"], ["#f4efe6", "#1c1b19", "#e0592a"], ["#101a14", "#e6f2ea", "#5ef2a0"],
    ["#ffffff", "#111111", "#4f46e5"], ["#14101c", "#efe8ff", "#c6a8ff"], ["#eef3f8", "#0d2238", "#0a84ff"],
    ["#1a1410", "#f6ece2", "#ffb35c"], ["#f7f7f2", "#20201c", "#2f7d5c"],
  ];
  const card = (i) => {
    const [bg, ink, acc] = PALETTES[i % PALETTES.length];
    const kind = i % 4;
    const inner = [
      `<i class="w-nav"></i><i class="w-h1"></i><i class="w-h1 s"></i><i class="w-btn"></i><i class="w-img"></i>`,
      `<i class="w-nav"></i><i class="w-h1 c"></i><div class="w-grid"><i></i><i></i><i></i></div>`,
      `<i class="w-nav"></i><div class="w-split"><div><i class="w-h1"></i><i class="w-p"></i><i class="w-btn"></i></div><i class="w-img t"></i></div>`,
      `<i class="w-nav"></i><div class="w-price"><i></i><i class="hl"></i><i></i></div>`,
    ][kind];
    return `<div class="wcard" style="--bg:${bg};--ink:${ink};--acc:${acc}">${inner}</div>`;
  };
  $$(".wcol", wall).forEach((col, c) => {
    const items = Array.from({ length: 6 }, (_, k) => card(k * 3 + c * 5)).join("");
    col.innerHTML = `<div class="wtrack">${items}${items}</div>`;
  });
  // One round: type a query (the three ways to search, from the README), pick three real webs,
  // fly them to the tray, choose one, and "your screen" drops the grey template for its palette.
  const host = wall.closest(".inspo");
  const query = $("#inspo-query"), result = $("#inspo-result");
  const slots = $$(".slot", host), slotRow = $(".slots", host);
  const mine = $(".mine", host), mineLabel = $("#inspo-mine-l");
  const QUERIES = [
    ["search_screens", "fintech oscuro y tranquilo", "3 webs reales"],
    ["find_examples_for_macrostructure", "heros y pricings buenos", "3 webs reales"],
    ["find_by_color", "#0a84ff · #eef3f8", "3 webs con tu paleta"],
  ];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Loops only run while their element is on screen and the tab is visible.
  const watch = (el) => { const s = { on: false }; new IntersectionObserver(([e]) => { s.on = e.isIntersecting; }, { threshold: 0.15 }).observe(el); return s; };
  const until = async (s) => { while (!s.on || document.hidden) await wait(400); };
  const hostSeen = watch(host);
  // a copy of a wall card, scaled to the slot's height and centred in it
  const mini = (src, slot) => {
    const w = src.offsetWidth, h = src.offsetHeight, s = slot.clientHeight / h;
    const el = src.cloneNode(true);
    el.classList.remove("pick");
    Object.assign(el.style, { width: `${w}px`, height: `${h}px`, transform: `translate(${(slot.clientWidth - w * s) / 2}px, 0) scale(${s})` });
    return el;
  };
  const fill = (src, slot) => { slot.replaceChildren(mini(src, slot)); slot.classList.add("full"); };
  const fly = async (src, slot) => {
    const hr = host.getBoundingClientRect(), from = src.getBoundingClientRect(), to = slot.getBoundingClientRect();
    const w = src.offsetWidth, h = src.offsetHeight, s = slot.clientHeight / h;
    const x0 = from.left - hr.left + (from.width - w) / 2, y0 = from.top - hr.top + (from.height - h) / 2;
    const dx = to.left - hr.left + slot.clientLeft + (slot.clientWidth - w * s) / 2 - x0;
    const dy = to.top - hr.top + slot.clientTop - y0;
    const ghost = src.cloneNode(true);
    ghost.classList.remove("pick");
    ghost.classList.add("wfly");
    Object.assign(ghost.style, { left: `${x0}px`, top: `${y0}px`, width: `${w}px`, height: `${h}px` });
    host.append(ghost);
    const anim = ghost.animate([
      { transform: "translate(0, 0) scale(1)" },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 28}px) scale(${(1 + s) / 2 * 1.08})`, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s})` },
    ], { duration: 820, easing: "cubic-bezier(.45, 0, .2, 1)", fill: "forwards" });
    await anim.finished.catch(() => {});
    fill(src, slot);
    ghost.remove();
  };
  const reset = () => {
    slots.forEach((s) => { s.classList.remove("full", "chosen"); s.replaceChildren(); });
    slotRow.classList.remove("picked");
    mine.classList.remove("styled");
    mine.removeAttribute("style");
    mineLabel.textContent = "de memoria";
    mineLabel.classList.remove("on");
    $$(".wcard.pick", wall).forEach((el) => el.classList.remove("pick"));
  };
  let q = 0;
  const cycle = async () => {
    const calm = still.matches;
    await until(hostSeen);
    reset();
    const [tool, text, res] = QUERIES[q++ % QUERIES.length];
    query.innerHTML = `<span class="t-dim">inspo.</span>${tool}(<span class="t-a"></span>)`;
    result.textContent = "";
    const typed = $(".t-a", query);
    if (calm) typed.textContent = `"${text}"`;
    else for (const ch of `"${text}"`) { typed.textContent += ch; await wait(35); }
    await wait(calm ? 0 : 450);
    result.textContent = "→ " + res;
    const wr = wall.getBoundingClientRect();
    const visible = $$(".wcard", wall).filter((el) => { const r = el.getBoundingClientRect(); return r.top > wr.top + 24 && r.bottom < wr.bottom - 24; });
    const picks = visible.sort(() => Math.random() - 0.5).slice(0, slots.length);
    if (!picks.length) { await wait(1000); return cycle(); }
    await Promise.all(picks.map(async (el, k) => {
      if (calm) return fill(el, slots[k]);
      await wait(k * 240);
      el.classList.add("pick");
      await wait(420);
      await fly(el, slots[k]);
    }));
    await wait(calm ? 0 : 550);
    const c = Math.floor(Math.random() * picks.length);
    slots[c].classList.add("chosen");
    slotRow.classList.add("picked");
    result.textContent = "→ eliges una";
    await wait(calm ? 0 : 500);
    for (const v of ["--bg", "--ink", "--acc"]) mine.style.setProperty(v, picks[c].style.getPropertyValue(v));
    mine.classList.add("styled");
    mineLabel.textContent = "tu pantalla";
    mineLabel.classList.add("on");
    if (calm) return; // reduced motion: one finished frame, no loop
    await wait(2800);
    cycle();
  };
  cycle();

  // /redesign: walk the seven steps; the two that are yours (✋) wait longer.
  const steps = $("#redesign");
  if (steps && !still.matches) {
    const items = $$("li", steps);
    const seen = watch(steps);
    (async () => {
      for (;;) {
        await until(seen);
        items.forEach((li) => li.classList.remove("on", "done"));
        steps.classList.remove("end");
        steps.style.setProperty("--p", 0);
        await wait(600);
        for (const [i, li] of items.entries()) {
          await until(seen);
          li.classList.add("on");
          steps.style.setProperty("--p", (i + 0.5) / items.length);
          await wait(li.classList.contains("you") ? 2400 : 1300);
          li.classList.replace("on", "done");
          steps.style.setProperty("--p", (i + 1) / items.length);
        }
        steps.classList.add("end");
        await wait(2400);
      }
    })();
  }
}

/* ── counters ────────────────────────────────────────── */
$$("[data-count]").forEach((el) => {
  const end = +el.dataset.count;
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); // 2320 → 2.320, as the README writes it
  el.dataset.final = fmt(end); // CSS reserves this width, so the text beside it does not move while it counts
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (still.matches) { el.textContent = fmt(end); return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1400);
      el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 }).observe(el);
});

/* ── copy buttons ────────────────────────────────────── */
for (const box of $$(".cmd[data-copy]")) {
  const button = $(".copy", box);
  const label = button.textContent;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(box.dataset.copy);
      button.textContent = "¡Copiado!";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("code", box));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = "Selecciona";
    }
    button.classList.add("done");
    setTimeout(() => { button.textContent = label; button.classList.remove("done"); }, 1600);
  });
}

/* ── reveal on scroll ────────────────────────────────── */
const reveals = $$(".reveal");
if ("IntersectionObserver" in window && !still.matches) {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
    }
  }, { rootMargin: "0px 0px -10% 0px" });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("in"));
}

/* ── la IA: every pose is a short alpha loop ────────── */
// Each <video data-ia="pose"> shows its still (poster) and plays assets/ia/ia_<pose>_bucle.* while on screen.
// Safari can't read the WebM's alpha and only Safari reliably reads the HEVC's, so pick by engine
// (every browser on iPhone/iPad is WebKit). A missing loop keeps the still; reduced motion keeps the still.
{
  const vids = $$("video[data-ia]");
  if (vids.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const ua = navigator.userAgent;
    const webkit = /iP(hone|ad|od)/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
      || (/Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/.test(ua));
    const ext = webkit ? "mov" : "webm";
    const io = new IntersectionObserver((entries) => {
      for (const { target: v, isIntersecting } of entries) {
        if (!isIntersecting) { v.pause(); continue; }
        if (!v.dataset.loaded) { v.dataset.loaded = "1"; v.src = `assets/ia/ia_${v.dataset.ia}_bucle.${ext}`; }
        v.play().catch(() => {});
      }
    }, { rootMargin: "200px 0px" });
    for (const v of vids) {
      // no loop for this pose yet: stop watching it and keep showing the still
      v.addEventListener("error", () => { io.unobserve(v); v.pause(); }, { once: true });
      io.observe(v);
    }
  }
}
