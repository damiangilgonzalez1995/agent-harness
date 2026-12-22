import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { imagenesRotas } from '../skills/presentaciones-web/scripts/fondo.mjs';
import { TEMAS } from '../skills/presentaciones-web/scripts/temas.mjs';
import { buscarVariable, decidirVia, main, nb3Cerca, promptBase } from '../skills/presentaciones-web/scripts/ilustraciones.mjs';

// Issue #69, ticket 14. Las ilustraciones y miniaturas 3D de un deck salen de `nano-banana` si esta,
// de `replicate-images` si hay token de Replicate y, si no hay ninguna clave, el deck sale SIN
// ilustraciones y se dice. Nunca se pide una clave por el chat y ningun test llama a una API de imagenes.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'skills', 'presentaciones-web');
const read = (...p) => readFileSync(join(SKILL, ...p), 'utf8');
const tmp = () => mkdtempSync(join(tmpdir(), 'ilus-'));
const KEY = 'AIzaSyFAKE-test-key-0123456789abcdefghij';
const TOKEN = 'r8_FAKE0123456789abcdefghijklmnopqrstu';

/** Ejecuta `main` con todo inyectado. */
async function run(argv, { env = {}, cwd = tmp(), scriptDir } = {}) {
  const out = [];
  const err = [];
  const code = await main(argv, { env, cwd, scriptDir, out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, out: out.join(''), err: err.join(''), all: out.join('') + err.join('') };
}

/** Una carpeta de skills con nano-banana dentro, como queda en .agent-harness/skills/. */
function skillsConNanoBanana() {
  const base = tmp();
  mkdirSync(join(base, 'presentaciones-web', 'scripts'), { recursive: true });
  mkdirSync(join(base, 'nano-banana', 'scripts'), { recursive: true });
  writeFileSync(join(base, 'nano-banana', 'scripts', 'nb3.mjs'), '// nb3\n');
  return join(base, 'presentaciones-web', 'scripts');
}
const sinNanoBanana = () => {
  const base = tmp();
  mkdirSync(join(base, 'presentaciones-web', 'scripts'), { recursive: true });
  return join(base, 'presentaciones-web', 'scripts');
};

// ---- Que hay disponible -----------------------------------------------------------------------------

test('decidirVia: nano-banana con su clave primero; si no, Replicate; si no hay ninguna, sin ilustraciones', () => {
  assert.equal(decidirVia({ nanoBanana: true, gemini: true, replicate: true }).via, 'nano-banana');
  assert.equal(decidirVia({ nanoBanana: true, gemini: true, replicate: false }).via, 'nano-banana');
  assert.equal(decidirVia({ nanoBanana: true, gemini: false, replicate: true }).via, 'replicate');
  assert.equal(decidirVia({ nanoBanana: false, gemini: false, replicate: true }).via, 'replicate');
  assert.equal(decidirVia({ nanoBanana: false, gemini: true, replicate: true }).via, 'replicate', 'una clave de Gemini sin la skill no sirve');
  for (const caso of [{ nanoBanana: true, gemini: false, replicate: false }, { nanoBanana: false, gemini: false, replicate: false }, { nanoBanana: false, gemini: true, replicate: false }]) {
    const r = decidirVia(caso);
    assert.equal(r.via, 'ninguna', JSON.stringify(caso));
    assert.match(r.aviso, /sin ilustraciones/i);
    assert.match(r.aviso, /no (le )?pidas la clave|nunca la pidas/i, 'nunca se pide la clave por el chat');
  }
});

test('decidirVia explica que falta: la clave de Gemini, la skill o el token de Replicate, sin pedir ningun valor', () => {
  assert.match(decidirVia({ nanoBanana: true, gemini: false, replicate: false }).aviso, /GEMINI_API_KEY/);
  assert.match(decidirVia({ nanoBanana: false, gemini: true, replicate: false }).aviso, /add nano-banana/);
  const nada = decidirVia({ nanoBanana: false, gemini: false, replicate: false }).aviso;
  assert.match(nada, /GEMINI_API_KEY/);
  assert.match(nada, /REPLICATE_API_TOKEN/);
  assert.match(decidirVia({ nanoBanana: true, gemini: false, replicate: true }).aviso, /GEMINI_API_KEY/, 'dice por que no se usa nano-banana');
});

test('buscarVariable dice si existe, del entorno o del .env del proyecto, y nunca devuelve el valor', () => {
  const repo = tmp();
  mkdirSync(join(repo, '.git'));
  mkdirSync(join(repo, 'web'), { recursive: true });
  writeFileSync(join(repo, '.env'), `# claves\nexport GEMINI_API_KEY="${KEY}"\nREPLICATE_API_TOKEN=pega-aqui-tu-token\n`);
  assert.equal(buscarVariable('GEMINI_API_KEY', { env: {}, cwd: join(repo, 'web') }), true);
  assert.equal(buscarVariable('REPLICATE_API_TOKEN', { env: {}, cwd: join(repo, 'web') }), false, 'el relleno de una plantilla no cuenta');
  assert.equal(buscarVariable('REPLICATE_API_TOKEN', { env: { REPLICATE_API_TOKEN: TOKEN }, cwd: repo }), true);
  assert.equal(buscarVariable('GEMINI_API_KEY', { env: { GEMINI_API_KEY: '  ' }, cwd: tmp() }), false);
  const fuera = tmp();
  writeFileSync(join(fuera, '.env'), `GEMINI_API_KEY=${KEY}\n`);
  mkdirSync(join(fuera, 'p', '.git'), { recursive: true });
  assert.equal(buscarVariable('GEMINI_API_KEY', { env: {}, cwd: join(fuera, 'p') }), false, 'un .env por encima de la raiz del repo no es del proyecto');
  assert.equal(typeof buscarVariable('GEMINI_API_KEY', { env: { GEMINI_API_KEY: KEY }, cwd: repo }), 'boolean');
});

test('nb3Cerca encuentra la skill nano-banana junto a esta, en .agent-harness/skills o en .claude/skills', () => {
  assert.match(nb3Cerca(skillsConNanoBanana(), tmp()), /nano-banana[\\/]scripts[\\/]nb3\.mjs$/);
  for (const dir of ['.agent-harness/skills', '.claude/skills']) {
    const proyecto = tmp();
    mkdirSync(join(proyecto, dir, 'nano-banana', 'scripts'), { recursive: true });
    writeFileSync(join(proyecto, dir, 'nano-banana', 'scripts', 'nb3.mjs'), '//\n');
    assert.match(nb3Cerca(sinNanoBanana(), proyecto), /nb3\.mjs$/, dir);
  }
  assert.equal(nb3Cerca(sinNanoBanana(), tmp()), null);
});

// ---- La CLI -------------------------------------------------------------------------------------------

test('via con nano-banana y clave: da el comando de nb3.mjs y no imprime la clave', async () => {
  const cwd = tmp();
  const r = await run(['via'], { env: { GEMINI_API_KEY: KEY }, cwd, scriptDir: skillsConNanoBanana() });
  assert.equal(r.code, 0, r.all);
  const j = JSON.parse(r.out);
  assert.equal(j.via, 'nano-banana');
  assert.match(j.comando, /nb3\.mjs" gen /);
  assert.match(j.comando, /src\/ilustraciones\//, 'las imagenes van dentro de src/ para que entren en el HTML unico');
  assert.ok(!r.all.includes(KEY));
});

test('via sin ninguna clave: dice que el deck sale sin ilustraciones, sale con 0 y no pide nada por el chat', async () => {
  const r = await run(['via'], { env: {}, scriptDir: skillsConNanoBanana() });
  assert.equal(r.code, 0, 'no es un fallo: el deck sale igual');
  const j = JSON.parse(r.out);
  assert.equal(j.via, 'ninguna');
  assert.match(j.aviso, /sin ilustraciones/i);
  assert.doesNotMatch(r.all, /AIza|r8_/);
});

test('via con Replicate: nombra el modelo y la skill replicate-images, y no imprime el token', async () => {
  const r = await run(['via'], { env: { REPLICATE_API_TOKEN: TOKEN }, scriptDir: sinNanoBanana() });
  const j = JSON.parse(r.out);
  assert.equal(j.via, 'replicate');
  assert.equal(j.modelo, 'google/nano-banana-2');
  assert.match(j.nota, /replicate-images/);
  assert.ok(!r.all.includes(TOKEN));
});

test('prompt: el sujeto con los colores del tema, sin texto ni logos y con el fondo que se pide', async () => {
  const t = TEMAS.noche.tokens;
  const r = await run(['prompt', 'a rocket launching', '--tema', 'noche']);
  assert.equal(r.code, 0, r.all);
  assert.match(r.out, /a rocket launching/);
  for (const hex of [t.bg, t.primary, t.fg]) assert.ok(r.out.toUpperCase().includes(hex.toUpperCase()), `falta ${hex}`);
  assert.match(r.out, /No text, no letters, no logos/i);
  assert.match(r.out, /Transparent background/i, 'por defecto, fondo transparente');
  const solido = await run(['prompt', 'a rocket', '--tema', 'dia', '--fondo', 'tema']);
  assert.match(solido.out, new RegExp(`Solid ${TEMAS.dia.tokens.bg} background`, 'i'));
  assert.doesNotMatch(solido.out, /Transparent background/i);
});

test('prompt desde un DESIGN.md usa sus colores y no nombra la marca de origen', async () => {
  const cwd = tmp();
  writeFileSync(join(cwd, 'DESIGN.md'), '---\nname: Acmecorp-Inspired\ncolors:\n  primary: "#533afd"\n  ink: "#0d253d"\n  canvas: "#ffffff"\n---\n# Acmecorp\n');
  const r = await run(['prompt', 'a coin', '--design-md', 'DESIGN.md'], { cwd });
  assert.equal(r.code, 0, r.all);
  assert.match(r.out, /#533afd/i);
  assert.doesNotMatch(r.out, /acmecorp/i);
});

test('prompt exige el mismo tema con el que se creo el deck, y un sujeto', async () => {
  const sinTema = await run(['prompt', 'a rocket']);
  assert.equal(sinTema.code, 1);
  assert.match(sinTema.err, /--tema|--design-md/);
  const sinSujeto = await run(['prompt', '--tema', 'noche']);
  assert.equal(sinSujeto.code, 1);
  assert.match(sinSujeto.err, /sujeto/i);
  const raro = await run(['prompt', 'x', '--tema', 'inventado']);
  assert.equal(raro.code, 1);
  const fondo = await run(['prompt', 'x', '--tema', 'noche', '--fondo', 'verde']);
  assert.equal(fondo.code, 1);
  assert.equal((await run(['frobnicar'])).code, 1);
});

test('promptBase usa el mismo estilo en todas las ilustraciones y cambia solo el sujeto', () => {
  const a = promptBase(TEMAS.noche, 'a rocket', {});
  const b = promptBase(TEMAS.noche, 'a coin', {});
  assert.equal(a.replace('a rocket', 'X'), b.replace('a coin', 'X'), 'mismo estilo para que el juego sea coherente');
});

test('la CLI funciona como programa: via sin red ni claves sale con 0', () => {
  const env = { ...process.env };
  delete env.GEMINI_API_KEY;
  delete env.REPLICATE_API_TOKEN;
  const r = spawnSync(process.execPath, [join(SKILL, 'scripts', 'ilustraciones.mjs'), 'via'], { cwd: tmp(), env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(['nano-banana', 'replicate', 'ninguna'].includes(JSON.parse(r.stdout).via));
});

// ---- Que entren en el HTML unico -----------------------------------------------------------------------

test('imagenesRotas: una imagen cargada con ancho 0 esta rota; una pendiente o que carga bien, no', () => {
  const rotas = imagenesRotas([
    { src: '/ilustraciones/portada.png', completa: true, ancho: 0 },
    { src: 'data:image/png;base64,AAAA', completa: true, ancho: 640 },
    { src: 'file:///x/lenta.png', completa: false, ancho: 0 },
    { src: `data:image/png;base64,${'A'.repeat(500)}`, completa: true, ancho: 0 },
  ]);
  assert.equal(rotas.length, 2);
  assert.equal(rotas[0], '/ilustraciones/portada.png');
  assert.ok(rotas[1].length < 80, 'un data: roto no vuelca megas en la pantalla');
  assert.deepEqual(imagenesRotas([]), []);
});

test('crear-deck.mjs deja src/vite-env.d.ts para que tsc acepte importar las ilustraciones', () => {
  // Sin esa referencia, `npx tsc --noEmit` (el paso 4 de la skill) falla con TS2307 en cuanto una diapositiva
  // hace `import portada from './ilustraciones/portada.png'`. Comprobado contra un deck real.
  const src = read('scripts', 'crear-deck.mjs');
  assert.match(src, /vite-env\.d\.ts/);
  assert.match(src, /reference types=\\?"vite\/client\\?"/);
});

test('capturas.mjs falla si hay imagenes rotas: las de public/ no entran en el HTML unico', () => {
  const src = read('scripts', 'capturas.mjs');
  assert.match(src, /imagenesRotas/);
  assert.match(src, /im[aá]genes rotas/);
});

// ---- La skill lo cuenta ---------------------------------------------------------------------------------

test('el SKILL.md tiene el paso de ilustraciones con sus tres vias, el coste y la regla de no pedir la clave', () => {
  const body = read('SKILL.md');
  for (const re of [/ilustraciones/i, /`nano-banana`/, /nb3\.mjs/, /replicate-images/, /google\/nano-banana-2/, /REPLICATE_API_TOKEN/, /GEMINI_API_KEY/, /ilustraciones\.mjs/, /src\/ilustraciones\//]) {
    assert.match(body, re, String(re));
  }
  assert.match(body, /0,05/, 'el coste orientativo, dicho antes de generar');
  assert.match(body, /sin ilustraciones/i);
  assert.match(body, /clave[^.\n]*(chat)|chat[^.\n]*clave/i, 'nunca pedir la clave por el chat');
  assert.match(body, /references\/ilustraciones\.md/);
  assert.doesNotMatch(body, /public\/ilustraciones/, 'public/ no entra en el HTML unico');
});

test('references/ilustraciones.md explica por que van en src/ y no en public/, y el peso', () => {
  const ref = read('references', 'ilustraciones.md');
  assert.match(ref, /src\/ilustraciones/);
  assert.match(ref, /public\//);
  assert.match(ref, /base64/i);
  assert.match(ref, /1K/);
  assert.match(ref, /0,05/);
  assert.match(ref, /sin texto|no text/i);
});

test('las evals cubren la via nano-banana y la ausencia de claves sin pedirlas', () => {
  const cases = read('evals', 'cases.yaml');
  assert.match(cases, /nb3\.mjs/);
  assert.match(cases, /sin ilustraciones/i);
  assert.match(cases, /sin pedir la clave/i);
});

test('ningun fichero de la skill lleva una clave ni una ruta personal', () => {
  for (const f of ['scripts/ilustraciones.mjs', 'references/ilustraciones.md']) {
    assert.ok(existsSync(join(SKILL, f)), `falta ${f}`);
    const t = read(...f.split('/'));
    assert.doesNotMatch(t, /AIza[0-9A-Za-z_-]{20,}|r8_[A-Za-z0-9]{20,}|[A-Za-z]:[\\/]Users[\\/]/);
  }
});
