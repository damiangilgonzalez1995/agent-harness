import { createInterface } from 'node:readline/promises';
import { emitKeypressEvents } from 'node:readline';
import { stdin, stdout } from 'node:process';
import { paint, frameWidth, frameHeight, WAVE, HAPPY } from './mascot.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function ask(question) {
  const rl = createInterface({ input: stdin, output: stdout });
  const a = await rl.question(question);
  rl.close();
  return a.trim();
}

export function say(...lines) {
  console.log(...lines);
}

export function yes(s) {
  return /^(s|si|sí|y|yes|ok|sure|yeah)/i.test(s.trim());
}

// ---------------------------------------------------------------------------
// Interactive arrow-key / space TUI (zero dependencies).
// Falls back to a typed-number prompt when there is no interactive TTY
// (CI, pipes, dumb terminals) so scripts and tests never hang.
// ---------------------------------------------------------------------------

function interactive() {
  return Boolean(stdin.isTTY && stdout.isTTY);
}

// The one criterion for "is a human here to answer". Exported so target resolution
// asks the same question the TUI already asks — two criteria for one question is how
// a terminal run and a CI run drift apart.
export const isInteractive = interactive;

const C = {
  dim: (s) => `\x1b[2m${s}\x1b[22m`,
  bold: (s) => `\x1b[1m${s}\x1b[22m`,
  cyan: (s) => `\x1b[36m${s}\x1b[39m`,
  green: (s) => `\x1b[32m${s}\x1b[39m`,
};

// ---------------------------------------------------------------------------
// Banner de bienvenida: la mascota de la web (la IA naranja) saluda con el brazo.
// Arte en scripts/lib/mascot-frames.js, pintado con medios bloques por mascot.js.
// ---------------------------------------------------------------------------

const ORANGE = (s) => `\x1b[1;38;5;209m${s}\x1b[22;39m`;
const tagline = (n) => `${n} skills · one CLI · zero bloat`;
const HELLO = 'hi! let\'s build your harness';
const FRAME_MS = 80;  // 9 fotogramas de saludo ≈ 0,7 s
const RISE_MS = 25;   // la mascota sube desde abajo, una fila por paso

// Cómo se muestra el banner, en un solo sitio:
//   plain    → texto sin color ni escapes: sin TTY, NO_COLOR, CI, TERM=dumb o terminal sin 256 colores
//   static   → la mascota a color, sin esperas: AGENT_HARNESS_NO_ANIMATION=1 o --no-animation
//   animated → la mascota saluda (≈1,2 s en total)
export function bannerMode({ out = stdout, env = process.env, argv = process.argv } = {}) {
  if (!out.isTTY) return 'plain';
  if ('NO_COLOR' in env && env.NO_COLOR !== '') return 'plain';
  if (env.CI && env.CI !== 'false' && env.CI !== '0') return 'plain';
  if (env.TERM === 'dumb') return 'plain';
  if (colorDepth(out, env) < 8) return 'plain';
  const off = (v) => v && v !== '0' && v !== 'false';
  if (off(env.AGENT_HARNESS_NO_ANIMATION ?? env.RSC_NO_ANIMATION) || argv.includes('--no-animation')) return 'static';
  return 'animated';
}

function colorDepth(out, env) {
  try { return typeof out.getColorDepth === 'function' ? out.getColorDepth(env) : 8; } catch { return 8; }
}

// Mascota a la izquierda, texto a la derecha, centrado en vertical. Cabe en 80 columnas.
function compose(mascot, text, width) {
  const top = Math.max(0, Math.floor((mascot.length - text.length) / 2));
  return mascot.map((m, i) => {
    const t = text[i - top];
    return t === undefined ? `  ${m}` : `  ${m}  ${' '.repeat(Math.max(0, width - visibleWidth(m)))}${t}`;
  });
}

const visibleWidth = (s) => [...s.replace(/\x1b\[[0-9;]*m/g, '')].length;

function bannerText(skillCount, hello) {
  return [
    `${ORANGE('agent-')}\x1b[1mharness\x1b[22m`,
    C.dim(tagline(skillCount)),
    '',
    hello ? `\x1b[38;5;223m${hello}\x1b[39m` : '',
  ];
}

// Pinta el banner en `out`. Opciones inyectables para los tests y la vista previa.
export async function banner(skillCount = 'all', { out = stdout, env = process.env, argv = process.argv, wait = sleep } = {}) {
  const mode = bannerMode({ out, env, argv });
  const write = (s) => out.write(s);
  if (mode === 'plain') {
    write(`\n  agent-harness\n  ${tagline(skillCount)}\n\n`);
    return mode;
  }
  const depth = colorDepth(out, env);
  const width = Math.max(...WAVE.map(frameWidth));
  const blank = WAVE[0].map(() => '');
  const draw = (rows, hello) => compose(paint(rows, depth, width), bannerText(skillCount, hello), width)
    .map((l) => `\x1b[2K${l}\x1b[0m`).join('\n') + '\n';
  const last = WAVE[WAVE.length - 1];
  if (mode === 'static') {
    write('\n' + draw(last, HELLO) + '\n');
    return mode;
  }
  const height = frameHeight(WAVE[0]);
  const up = `\x1b[${height}A`;
  const restore = () => out.write('\x1b[?25h\x1b[0m');
  process.once('exit', restore);  // si se corta a mitad, el cursor vuelve
  write('\n\x1b[?25l' + draw(blank));
  // 1) sube desde abajo: se ven primero los pies, luego el cuerpo
  for (let shown = 2; shown <= WAVE[0].length; shown += 2) {
    const rows = [...blank.slice(shown), ...WAVE[0].slice(0, shown)];
    write(up + draw(rows));
    await wait(RISE_MS);
  }
  // 2) saluda con el brazo mientras el saludo se escribe letra a letra
  for (let f = 0; f < WAVE.length; f++) {
    const typed = HELLO.slice(0, Math.ceil(((f + 1) / WAVE.length) * HELLO.length));
    write(up + draw(WAVE[f], typed));
    await wait(FRAME_MS);
  }
  write(up + draw(last, HELLO) + '\n');
  restore();
  process.removeListener('exit', restore);
  return mode;
}

// Al terminar una instalación, la mascota contenta celebra junto al resumen. Sin esperas.
export function celebrate(message, { out = stdout, env = process.env, argv = process.argv } = {}) {
  if (bannerMode({ out, env, argv }) === 'plain') {
    out.write(`\n${message}\n`);
    return;
  }
  const depth = colorDepth(out, env);
  const art = paint(HAPPY, depth);
  out.write('\n' + compose(art, ['', `\x1b[1m${message}\x1b[22m`], frameWidth(HAPPY)).join('\n') + '\x1b[0m\n');
}

// Repaint a fixed block of lines in place (cursor ends just below the block).
function makePainter() {
  let height = 0;
  return (lines) => {
    if (height) stdout.write(`\x1b[${height}A`);
    stdout.write(lines.map((l) => `\x1b[2K${l}`).join('\n') + '\n');
    height = lines.length;
  };
}

function captureKeys(onKey) {
  emitKeypressEvents(stdin);
  if (stdin.isTTY) stdin.setRawMode(true);
  stdin.resume();
  const handler = (str, key) => onKey(str, key || {});
  stdin.on('keypress', handler);
  return () => {
    stdin.off('keypress', handler);
    if (stdin.isTTY) stdin.setRawMode(false);
    stdin.pause();
  };
}

// Single choice: ↑↓ to move, Enter to pick. options: [{ key, label }].
function tuiSelect(question, options) {
  return new Promise((resolve) => {
    let i = 0;
    const paint = makePainter();
    const render = () => paint([
      C.bold(question),
      C.dim('  ↑↓ move · enter select · esc back'),
      ...options.map((o, idx) =>
        idx === i ? `${C.cyan('❯')} ${C.cyan(o.label)}` : `  ${o.label}`),
    ]);
    render();
    const stop = captureKeys((str, key) => {
      if (key.name === 'up' || key.name === 'k') { i = (i - 1 + options.length) % options.length; render(); }
      else if (key.name === 'down' || key.name === 'j') { i = (i + 1) % options.length; render(); }
      else if (key.name === 'return') { stop(); resolve(options[i].key); }
      else if (key.name === 'escape') { stop(); resolve(null); }              // back / cancel
      else if (key.ctrl && key.name === 'c') { stop(); stdout.write('\n'); process.exit(130); } // hard quit
    });
  });
}

// Multi-select: ↑↓ move, space toggle, a = all, enter confirm. Viewport scrolls.
// What Enter returns. With `enterPicksCurrent`, an empty selection means the highlighted row: in a
// one-answer-is-normal picker (which assistant?), pressing Enter on «Claude Code» without toggling it
// is a choice, not a refusal. Reading it as "none" let the caller fill in a default instead (#27).
export function checklistResult(sel, cur, items, opts = {}) {
  if (!sel.size && opts.enterPicksCurrent && items[cur]) return [items[cur].id];
  return [...sel].sort((x, y) => x - y).map((idx) => items[idx].id);
}

function tuiChecklist(title, items, opts = {}) {
  return new Promise((resolve) => {
    const VISIBLE = Math.min(items.length, 12);
    const sel = new Set();
    let cur = 0; let top = 0;
    const paint = makePainter();
    const render = () => {
      if (cur < top) top = cur;
      if (cur >= top + VISIBLE) top = cur - VISIBLE + 1;
      const rows = [];
      for (let r = top; r < top + VISIBLE; r++) {
        const it = items[r];
        const box = sel.has(r) ? C.green('◉') : '◯';
        const line = `${box} ${it.label}`;
        rows.push(r === cur ? `${C.cyan('❯')} ${C.cyan(line)}` : `  ${line}`);
      }
      const more = items.length > VISIBLE ? C.dim(`  (${cur + 1}/${items.length})`) : '';
      paint([
        C.bold(title),
        C.dim('  ↑↓ move · space toggle · a all · enter confirm · esc back') + more,
        ...rows,
      ]);
    };
    render();
    const stop = captureKeys((str, key) => {
      if (key.name === 'up' || key.name === 'k') { cur = (cur - 1 + items.length) % items.length; render(); }
      else if (key.name === 'down' || key.name === 'j') { cur = (cur + 1) % items.length; render(); }
      else if (key.name === 'space') { sel.has(cur) ? sel.delete(cur) : sel.add(cur); render(); }
      else if (str === 'a') { if (sel.size === items.length) sel.clear(); else items.forEach((_, idx) => sel.add(idx)); render(); }
      else if (key.name === 'return') { stop(); resolve(checklistResult(sel, cur, items, opts)); }
      else if (key.name === 'escape') { stop(); resolve(null); }              // back without changing
      else if (key.ctrl && key.name === 'c') { stop(); stdout.write('\n'); process.exit(130); } // hard quit
    });
  });
}

// Public: single-choice menu. options: [{ key, label }]. Returns the chosen key.
export async function select(question, options) {
  if (interactive()) return tuiSelect(question, options);
  // Fallback: typed number.
  say(question);
  options.forEach((o, i) => say(`  ${i + 1}) ${o.label}`));
  const a = (await ask('> ')).toLowerCase();
  const n = parseInt(a, 10);
  if (n >= 1 && n <= options.length) return options[n - 1].key;
  const byKey = options.find((o) => o.key.toLowerCase() === a);
  return byKey ? byKey.key : null;
}

// Public: yes/no confirmation. Arrow TUI when interactive, typed prompt otherwise.
export async function confirm(question) {
  if (interactive()) {
    const k = await tuiSelect(question, [
      { key: 'yes', label: 'Yes, install it' },
      { key: 'no', label: 'No, cancel' },
    ]);
    return k === 'yes';
  }
  return yes(await ask(`${question} (yes / no) > `));
}

// Public: multi-select. items: array of strings or { id, label }. Returns ids.
export async function pickFrom(title, items, opts = {}) {
  const norm = items.map((it) => (typeof it === 'string' ? { id: it, label: it } : it));
  if (interactive()) return tuiChecklist(title, norm, opts);
  // Fallback: comma-separated numbers.
  say(`\n${title}`);
  norm.forEach((it, i) => say(`  ${String(i + 1).padStart(2)}) ${it.label}`));
  say('   Comma-separated numbers (e.g. 1,3,4), "all", or Enter for none.');
  const a = (await ask('> ')).trim();
  if (!a) return [];
  if (/^(all|todo|todas)$/i.test(a)) return norm.map((it) => it.id);
  return [...new Set(
    a.split(',').map((s) => parseInt(s.trim(), 10)).filter((x) => x >= 1 && x <= norm.length).map((x) => norm[x - 1].id),
  )];
}
