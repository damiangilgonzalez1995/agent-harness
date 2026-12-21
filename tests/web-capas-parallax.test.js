import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseFrontmatter } from '../scripts/lib/frontmatter.js';
import { DOMAINS } from '../scripts/lib/domains.js';
import { progreso, desplazamiento, limita } from '../skills/web-capas-parallax/assets/parallax.js';
import { revisar } from '../skills/web-capas-parallax/scripts/revisar-capas.mjs';

// Issue #66, ticket 12. Skill propia de webs por capas con parallax, escrita desde cero. Lo que se
// vigila: que enrute sin pisar a las skills de movimiento, que no cite ni copie la skill de otro
// autor, que cubra lo que el ticket exige (reduced-motion, transform/opacity, movil) y que lo que
// trae de codigo (el CSS, el respaldo en JS y el revisor estatico) funcione y se mida a si mismo.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'skills', 'web-capas-parallax');
const read = (...p) => readFileSync(join(DIR, ...p), 'utf8');
const SKILL = () => read('SKILL.md');

function* textos(dir) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.git', '.worktrees', 'img'].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* textos(p);
    else if (/\.(md|js|mjs|cjs|json|ya?ml|html|css|txt|sh|tsx?)$/.test(name)) yield p;
  }
}

// ---- Alta en el catalogo ---------------------------------------------------------------------

test('la skill existe, es propia y entra en los perfiles de interfaz', () => {
  assert.ok(existsSync(join(DIR, 'SKILL.md')), 'falta skills/web-capas-parallax/SKILL.md');
  const fm = parseFrontmatter(SKILL());
  assert.equal(fm.name, 'web-capas-parallax');
  assert.equal(fm.origin, 'damiangil');
  assert.deepEqual([...fm.profiles].sort(), ['full', 'ui']);
  assert.ok((fm.tags || []).length >= 1, 'sin tags');
});

test('la descripcion cabe en 350 caracteres y enruta con NOT hacia motion-craft, animar y sitios-calidad-premio', () => {
  const { description } = parseFrontmatter(SKILL());
  assert.ok(description.length <= 350, `descripcion de ${description.length} caracteres`);
  for (const sibling of ['motion-craft', 'animar', 'sitios-calidad-premio']) {
    assert.match(description, new RegExp(`NOT [^.]*\\(that is \`${sibling}\`\\)`), `sin «NOT … (that is \`${sibling}\`)»`);
  }
});

test('esta en un dominio y en el catalogo', () => {
  assert.ok(DOMAINS.some((d) => d.ids.includes('web-capas-parallax')), 'no esta en domains.js');
  assert.ok(read('..', '..', 'docs', 'catalogo.md').includes('(../skills/web-capas-parallax/)'));
});

test('las skills de movimiento y la de imagenes la mandan a su sitio y ella a ellas', () => {
  const body = SKILL();
  for (const id of ['motion-craft', 'animar', 'sitios-calidad-premio', 'nano-banana']) {
    assert.ok(body.includes(`\`${id}\``), `el SKILL.md no nombra a ${id}`);
  }
});

// ---- Escrita desde cero ----------------------------------------------------------------------

test('ni una mencion a la skill de otro autor ni a su autor, en ninguna parte del repo', () => {
  // Los nombres se montan por trozos para que este fichero no sea el primero en contener lo que prohibe.
  const prohibidos = [new RegExp(['scroll', 'craft'].join('[-_ ]?'), 'i'), new RegExp(['nate', 'herk'].join('[\\s_-]*'), 'i')];
  const hallazgos = [];
  for (const file of textos(ROOT)) {
    const text = readFileSync(file, 'utf8');
    for (const re of prohibidos) if (re.test(text)) hallazgos.push(`${file.slice(ROOT.length + 1)}: ${re}`);
  }
  assert.deepEqual(hallazgos, []);
});

// ---- Lo que el ticket exige que cubra ---------------------------------------------------------

test('cubre prefers-reduced-motion, rendimiento con transform y opacity, y movil', () => {
  const todo = [SKILL(), ...readdirSync(join(DIR, 'references')).map((f) => read('references', f))].join('\n');
  assert.match(todo, /prefers-reduced-motion/);
  assert.match(todo, /transform/);
  assert.match(todo, /opacity/);
  assert.match(todo, /\b100svh\b/, 'el alto en movil va en svh, no en vh');
  assert.match(todo, /m[oó]vil/i);
  assert.match(todo, /animation-timeline/, 'la via sin JS');
  assert.match(todo, /IntersectionObserver|requestAnimationFrame/, 'el respaldo en JS');
  assert.match(todo, /will-change/);
  assert.match(todo, /WebP/);
});

test('cada referencia, asset y script esta enlazado desde el SKILL.md', () => {
  const body = SKILL();
  const sueltos = [];
  for (const sub of ['references', 'assets', 'scripts']) {
    for (const f of readdirSync(join(DIR, sub))) if (!body.includes(`${sub}/${f}`)) sueltos.push(`${sub}/${f}`);
  }
  assert.deepEqual(sueltos, []);
});

// ---- El respaldo en JS ------------------------------------------------------------------------

test('progreso: 0 cuando la escena entra por abajo, 1 cuando sale por arriba, 0.5 en el medio', () => {
  const vh = 800;
  assert.equal(progreso({ top: 800, height: 600 }, vh), 0);
  assert.equal(progreso({ top: -600, height: 600 }, vh), 1);
  assert.equal(progreso({ top: 100, height: 600 }, vh), 0.5);
  assert.equal(progreso({ top: 5000, height: 600 }, vh), 0, 'lejos por debajo no pasa de 0');
  assert.equal(progreso({ top: -5000, height: 600 }, vh), 1, 'lejos por encima no pasa de 1');
  assert.equal(progreso({ top: 0, height: 0 }, 0), 0.5, 'sin medidas no hay division por cero');
});

test('desplazamiento: el fondo lejano recorre todo el rango, la capa de primer plano no se mueve y la mas cercana va al reves', () => {
  assert.equal(desplazamiento(0.5, 0, 120), 0, 'en el medio nada se desplaza');
  assert.equal(desplazamiento(0, 0, 120), -120);
  assert.equal(desplazamiento(1, 0, 120), 120);
  assert.equal(desplazamiento(1, 1, 120), 0, 'prof 1 se mueve con la pagina');
  assert.equal(desplazamiento(1, 0.5, 120), 60);
  assert.equal(desplazamiento(1, 1.5, 120), -60, 'prof mayor que 1 va mas rapido que la pagina');
  assert.equal(desplazamiento(7, 0, 120), 120, 'un progreso fuera de rango se limita');
  assert.equal(limita(5, 0, 1), 1);
});

test('el CSS y el JS calculan el mismo desplazamiento en los dos extremos', () => {
  const css = read('assets', 'parallax.css');
  const kf = /@keyframes\s+capa-profundidad\s*\{\s*from\s*\{([^}]*)\}\s*to\s*\{([^}]*)\}\s*\}/.exec(css);
  assert.ok(kf, 'falta @keyframes capa-profundidad con from y to');
  assert.match(kf[1], /translate3d\(0,\s*calc\(var\(--rango\)\s*\*\s*\(1\s*-\s*var\(--prof\)\)\s*\*\s*-1\),\s*0\)/, 'from = -rango·(1-prof), como p=0 en JS');
  assert.match(kf[2], /translate3d\(0,\s*calc\(var\(--rango\)\s*\*\s*\(1\s*-\s*var\(--prof\)\)\),\s*0\)/, 'to = +rango·(1-prof), como p=1 en JS');
});

// ---- El CSS del asset se pasa su propio revisor -----------------------------------------------

test('parallax.css: reduced-motion, @supports de animation-timeline y solo transform en los keyframes', () => {
  const css = read('assets', 'parallax.css');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/, 'el movimiento es opt-in');
  assert.match(css, /@supports\s*\(animation-timeline:\s*view\(\)\)/);
  assert.match(css, /100svh/);
  assert.match(css, /overflow:\s*clip/);
  const sin = revisar([join(DIR, 'assets')]);
  assert.ok(sin.archivos >= 3, 'el revisor no leyo los tres ficheros de assets/ (ejemplo.html, parallax.css, parallax.js)');
  assert.deepEqual(sin.errores, [], sin.errores.join('\n'));
});

test('el ejemplo completo pasa el revisor sin errores', () => {
  const r = revisar([join(DIR, 'assets', 'ejemplo.html'), join(DIR, 'assets', 'parallax.css'), join(DIR, 'assets', 'parallax.js')]);
  assert.equal(r.archivos, 3, 'un fichero que no existe no puede contar como revisado');
  assert.deepEqual(r.errores, [], r.errores.join('\n'));
  assert.deepEqual(r.avisos, [], r.avisos.join('\n'));
});

// ---- El revisor estatico ------------------------------------------------------------------------

function proyecto(files) {
  const dir = mkdtempSync(join(tmpdir(), 'capas-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
const REDUCED = '@media (prefers-reduced-motion: no-preference) { .capa { animation: x linear both; animation-timeline: view(); } }';
const msgs = (r) => r.errores.join('\n');

test('revisor: animar top, left, width, height, margin o background-position en keyframes o transition es un error', () => {
  for (const prop of ['top', 'left', 'width', 'height', 'margin-top', 'padding-left', 'background-position', 'inset']) {
    const dir = proyecto({ 'a.css': `${REDUCED}\n@keyframes x { from { ${prop}: 0 } to { ${prop}: 40px } }\n` });
    const r = revisar([dir]);
    assert.ok(r.errores.some((e) => e.includes(prop)), `${prop} en keyframes no se detecto:\n${msgs(r)}`);
  }
  const t = proyecto({ 'a.css': `${REDUCED}\n.capa { transition: top 0.3s ease, opacity 0.2s; }\n` });
  assert.match(msgs(revisar([t])), /top/, 'top en transition');
  const todo = proyecto({ 'a.css': `${REDUCED}\n.capa { transition: all 0.3s; }\n` });
  assert.match(msgs(revisar([todo])), /all/, 'transition: all anima layout');
  const ok = proyecto({ 'a.css': `${REDUCED}\n@keyframes x { from { transform: translate3d(0,0,0); opacity: 0 } to { transform: translate3d(0,40px,0); opacity: 1 } }\n.capa { transition: transform 0.3s, opacity 0.2s; }\n` });
  assert.deepEqual(revisar([ok]).errores, []);
});

test('revisor: background-attachment fixed es un error (iOS lo ignora y en Android va a tirones)', () => {
  const dir = proyecto({ 'a.css': `${REDUCED}\n.fondo { background-attachment: fixed; }\n` });
  assert.match(msgs(revisar([dir])), /background-attachment/);
});

test('revisor: movimiento ligado al scroll sin prefers-reduced-motion en ningun sitio es un error', () => {
  const css = proyecto({ 'a.css': '.capa { animation: x linear both; animation-timeline: view(); }\n' });
  assert.match(msgs(revisar([css])), /prefers-reduced-motion/);
  const js = proyecto({ 'a.js': "addEventListener('scroll', () => { el.style.transform = 'translateY(1px)'; }, { passive: true });\n" });
  assert.match(msgs(revisar([js])), /prefers-reduced-motion/);
  const ok = proyecto({ 'a.js': "if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('scroll', f, { passive: true });\n" });
  assert.deepEqual(revisar([ok]).errores, []);
  const sinMovimiento = proyecto({ 'a.css': '.x { color: red }\n' });
  assert.deepEqual(revisar([sinMovimiento]).errores, [], 'sin movimiento no se exige nada');
});

test('revisor: un listener de scroll sin passive es un error; dentro de rAF no hace falta leer rect cada evento', () => {
  const dir = proyecto({ 'a.js': "const q = matchMedia('(prefers-reduced-motion: reduce)');\nwindow.addEventListener('scroll', () => { x(); });\n" });
  assert.match(msgs(revisar([dir])), /passive/);
});

test('revisor: --prof fuera de 0 a 2 deja ver el borde de la capa', () => {
  for (const prof of ['2.5', '-0.5', '3']) {
    const dir = proyecto({ 'a.html': `<section class="capas" data-capas><img class="capa" src="x.webp" alt="" style="--prof: ${prof}"></section>` });
    assert.match(msgs(revisar([dir])), /--prof/, prof);
  }
  const ok = proyecto({ 'a.html': '<section class="capas" data-capas><img class="capa" src="x.webp" alt="" style="--prof: 0.4"><img class="capa" src="y.webp" alt="" style="--prof:1.25"></section>' });
  assert.deepEqual(revisar([ok]).errores, []);
});

test('revisor: una imagen local de mas de 300 KB, o un PNG de capa, es un aviso y no un error; sin alt ni medidas tambien', () => {
  const dir = proyecto({ 'a.html': '<section class="capas" data-capas><img class="capa" src="capa.png" style="--prof:0.2"></section>' });
  writeFileSync(join(dir, 'capa.png'), Buffer.alloc(400 * 1024));
  const r = revisar([dir]);
  assert.deepEqual(r.errores, []);
  const avisos = r.avisos.join('\n');
  assert.match(avisos, /capa\.png/);
  assert.match(avisos, /WebP/);
  assert.match(avisos, /alt/);
  assert.match(avisos, /width|height/);
});

test('revisor: mas de cinco will-change es un aviso', () => {
  const css = `${REDUCED}\n${Array.from({ length: 7 }, (_, i) => `.c${i} { will-change: transform; }`).join('\n')}\n`;
  const r = revisar([proyecto({ 'a.css': css })]);
  assert.match(r.avisos.join('\n'), /will-change/);
});

test('revisor: la linea de comandos sale con 1 si hay errores, con 0 si no, y con 2 si no encuentra nada que revisar', () => {
  const script = join(DIR, 'scripts', 'revisar-capas.mjs');
  const malo = proyecto({ 'a.css': '.fondo { background-attachment: fixed; }\n' });
  const bueno = proyecto({ 'a.css': '.x { color: red }\n' });
  const vacio = mkdtempSync(join(tmpdir(), 'capas-vacio-'));
  assert.equal(spawnSync(process.execPath, [script, malo], { encoding: 'utf8' }).status, 1);
  assert.equal(spawnSync(process.execPath, [script, bueno], { encoding: 'utf8' }).status, 0);
  const sinNada = spawnSync(process.execPath, [script, vacio], { encoding: 'utf8' });
  assert.equal(sinNada.status, 2);
  assert.match(sinNada.stderr, /nada que revisar/i);
  assert.equal(spawnSync(process.execPath, [script], { encoding: 'utf8' }).status, 2, 'sin argumentos tampoco');
});
