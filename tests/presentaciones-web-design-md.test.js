import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mapRoles, parseColors } from '../skills/design/scripts/design-md.mjs';
import { contraste } from '../skills/presentaciones-web/scripts/color.mjs';
import { contrasteSobreFondo } from '../skills/presentaciones-web/scripts/fondo.mjs';
import { FONDO_ALFA_MAX, VARIABLES_DEL_MOTOR, carpetaDe, esCliche, tokensCss } from '../skills/presentaciones-web/scripts/temas.mjs';
import {
  FUENTES_GOOGLE, SUSTITUTAS, parseDesignMd, resolverDesignMd, rolesDe, sustituirFuente, temaDesdeDesignMd,
} from '../skills/presentaciones-web/scripts/design-md-tema.mjs';
import { aplicarTema } from '../skills/presentaciones-web/scripts/aplicar-tema.mjs';

// Issue #69, ticket 13 (con el 02 de #65). El tema de un deck puede salir de un DESIGN.md: el del
// proyecto o uno de la coleccion de marcas reales. Aqui se fija lo que no puede fallar: que no se
// escriba un tema a medias, que el texto se lea sobre el fondo animado, que las fuentes de pago se
// sustituyan con la misma tabla de la guia y que el nombre de la marca de origen nunca llegue al deck.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'skills', 'presentaciones-web');
const read = (...p) => readFileSync(join(SKILL, ...p), 'utf8');
const GOOGLE = new Set(JSON.parse(readFileSync(join(ROOT, 'tests', 'fixtures', 'google-fonts-families.json'), 'utf8')).familias);
const tmp = () => mkdtempSync(join(tmpdir(), 'deck-dm-'));

const MARCA = 'Acmecorp';
const fm = (colors, extra = '') => `---\nversion: alpha\nname: ${MARCA}-Inspired-design-analysis\ndescription: Un lenguaje visual inspirado en ${MARCA}.\n\ncolors:\n${colors}\n\n${extra}---\n# ${MARCA}\n\nProsa sobre ${MARCA}.\n`;
const TIPOGRAFIA = `typography:
  display-xl:
    fontFamily: "sohne-var, 'SF Pro Display', system-ui, -apple-system, sans-serif"
    fontSize: 48px
    fontWeight: 300
  body-md:
    fontFamily: "sohne-var, 'SF Pro Display', system-ui, sans-serif"
    fontSize: 15px
  code:
    fontFamily: "'SF Mono', ui-monospace, monospace"
    fontSize: 13px

rounded:
  sm: 6px
  md: 8px
  lg: 12px
  pill: 9999px

`;
const CLARO = fm('  primary: "#533afd"\n  on-primary: "#ffffff"\n  ink: "#0d253d"\n  ink-mute: "#64748d"\n  canvas: "#ffffff"\n  canvas-soft: "#f6f9fc"\n  hairline: "#e3e8ee"', TIPOGRAFIA);
const OSCURO = fm("  primary: '#ff6b00'\n  on-primary: '#000000'\n  ink: '#f5f5f5'\n  canvas: '#0b0b0b'  # fondo oscuro", TIPOGRAFIA);

// ---- Leer el DESIGN.md --------------------------------------------------------------------------

test('parseDesignMd lee colors, typography anidada y rounded, con cabecera de procedencia, BOM y CRLF', () => {
  const cabecera = '<!-- agent-harness:design-md\nrepo: VoltAgent/awesome-design-md\ncommit: f263c87\n-->\n';
  for (const texto of [CLARO, cabecera + CLARO, `\uFEFF${CLARO}`, CLARO.replace(/\n/g, '\r\n')]) {
    const d = parseDesignMd(texto);
    assert.equal(d.colors.primary, '#533afd');
    assert.equal(d.colors.canvas, '#ffffff');
    assert.equal(d.typography['display-xl'].fontFamily, "sohne-var, 'SF Pro Display', system-ui, -apple-system, sans-serif");
    assert.equal(d.typography['body-md'].fontSize, '15px');
    assert.equal(d.rounded.md, '8px');
  }
  assert.equal(parseDesignMd(OSCURO).colors.canvas, '#0b0b0b', 'un comentario al final de la linea no es parte del valor');
});

test('parseDesignMd sin frontmatter o sin colors: devuelve colors vacio, no inventa nada', () => {
  assert.deepEqual(parseDesignMd('# Solo prosa\n').colors, {});
  assert.deepEqual(parseDesignMd('---\nname: X\n---\n# Sin colores\n').colors, {});
});

test('lee los colores igual que el parser de la coleccion (design-md.mjs)', () => {
  assert.deepEqual(parseDesignMd(CLARO).colors, parseColors(CLARO));
  assert.deepEqual(parseDesignMd(OSCURO).colors, parseColors(OSCURO));
});

test('rolesDe reparte los roles igual que mapRoles de la coleccion', () => {
  const casos = [
    { primary: '#533afd', ink: '#0d253d', 'ink-mute': '#64748d', canvas: '#ffffff', 'canvas-soft': '#f6f9fc' },
    { primary: '#ff6b00', ink: '#f5f5f5', canvas: '#0b0b0b' },
    { accent: '#00aa88', text: '#111111', background: '#fafafa' },
    { primary: '#123456', 'ink-primary': '#111111', 'ink-secondary': '#555555', 'canvas-dark': '#000000', 'canvas-light': '#ffffff' },
    { primary: '#123456', 'text-primary': '#111111', 'surface-base': '#ffffff' },
  ];
  for (const colors of casos) {
    const a = rolesDe(colors);
    const b = mapRoles(colors);
    assert.equal(a.ink, b.roles.ink, JSON.stringify(colors));
    assert.equal(a.accent, b.roles.accent, JSON.stringify(colors));
    assert.deepEqual(a.candidatos, b.groundCandidates, JSON.stringify(colors));
    assert.deepEqual(a.faltan, b.faltan, JSON.stringify(colors));
  }
});

// ---- El tema ---------------------------------------------------------------------------------------

test('un DESIGN.md claro da un tema con los colores del fichero y esquema light', () => {
  const { tema } = temaDesdeDesignMd(CLARO);
  assert.equal(tema.esquema, 'light');
  assert.equal(tema.tokens.bg, '#ffffff');
  assert.equal(tema.tokens.fg, '#0d253d');
  assert.equal(tema.tokens.primary, '#533afd');
  assert.equal(tema.tokens['accent-ink'], '#ffffff', 'el texto del boton sale de on-primary');
  assert.equal(tema.tokens.radius, '8px');
  assert.equal(tema.tokens['radius-sm'], '6px');
  assert.equal(tema.tokens['radius-lg'], '12px');
});

test('un DESIGN.md oscuro da esquema dark y el naranja no se confunde con el cliche entero', () => {
  const { tema, avisos } = temaDesdeDesignMd(OSCURO);
  assert.equal(tema.esquema, 'dark');
  assert.equal(tema.tokens.bg, '#0b0b0b');
  assert.equal(tema.tokens['accent-ink'], '#000000');
  assert.equal(esCliche(tema).cliche, false);
  assert.ok(!avisos.some((a) => /cliché|cliche/i.test(a)));
});

test('define todas las variables que usa el motor, con el mismo formato que los temas propios', () => {
  for (const texto of [CLARO, OSCURO]) {
    const css = tokensCss(temaDesdeDesignMd(texto).tema);
    for (const v of VARIABLES_DEL_MOTOR) assert.match(css, new RegExp(`--${v}:\\s*\\S`), `falta --${v}`);
    assert.match(css, /^:root \{/);
  }
});

test('el texto se lee: 4.5:1 el cuerpo, 3:1 el acento, sobre el fondo y sobre el peor instante del fondo animado', () => {
  for (const texto of [CLARO, OSCURO]) {
    const t = temaDesdeDesignMd(texto).tema.tokens;
    for (const rol of ['fg', 'fg-muted', 'fg-faint']) {
      assert.ok(contraste(t[rol], t.bg) >= 4.5, `${rol} sobre bg: ${contraste(t[rol], t.bg).toFixed(2)}`);
      assert.ok(contraste(t[rol], t['surface-2']) >= 4.5, `${rol} sobre surface-2: ${contraste(t[rol], t['surface-2']).toFixed(2)}`);
    }
    assert.ok(contraste(t.primary, t.bg) >= 3, 'el acento es texto grande: 3:1');
    assert.ok(contraste(t['accent-ink'], t.primary) >= 4.5, 'el texto del boton sobre el acento');
    const fondo = contrasteSobreFondo(t, FONDO_ALFA_MAX);
    assert.deepEqual(fondo.noMedido, []);
    assert.deepEqual(fondo.fallos, [], JSON.stringify(fondo.fallos));
  }
});

test('un tinta apagada (ink-mute) no se usa como tinta: el cuerpo sale de ink', () => {
  const t = temaDesdeDesignMd(CLARO).tema.tokens;
  assert.equal(t.fg, '#0d253d');
  assert.notEqual(t.fg, '#64748d');
});

test('con dos lienzos (de dia y de noche) la tinta se mide sobre el que mejor la sostiene', () => {
  const dos = fm('  primary: "#533afd"\n  ink: "#0d253d"\n  canvas-dark: "#0b0b0b"\n  canvas-light: "#ffffff"');
  assert.equal(temaDesdeDesignMd(dos).tema.tokens.bg, '#ffffff');
});

// ---- Lo que no se escribe: un tema a medias ------------------------------------------------------

test('sin colors: error claro que nombra el bloque y dice que no se genera un tema a medias', () => {
  for (const texto of ['# Solo prosa\n', '---\nname: X\ndescription: y\n---\n# Sin colores\n']) {
    assert.throws(() => temaDesdeDesignMd(texto), (e) => /colors:/.test(e.message) && /a medias|ning[uú]n tema/i.test(e.message));
  }
});

test('falta un rol, un color que no es hex o un contraste que no llega: error que dice cual', () => {
  assert.throws(() => temaDesdeDesignMd(fm('  primary: "#533afd"\n  canvas: "#ffffff"')), /ink|tinta/i);
  assert.throws(() => temaDesdeDesignMd(fm('  ink: "#0d253d"\n  canvas: "#ffffff"')), /primary|acento/i);
  assert.throws(() => temaDesdeDesignMd(fm('  primary: "#533afd"\n  ink: "#0d253d"')), /canvas|fondo/i);
  assert.throws(() => temaDesdeDesignMd(fm('  primary: "#533afd"\n  ink: "rgb(1,2,3)"\n  canvas: "#ffffff"')), /ink|hex/i);
  // gris medio sobre blanco: 3.03:1
  assert.throws(() => temaDesdeDesignMd(fm('  primary: "#533afd"\n  ink: "#949494"\n  canvas: "#ffffff"')), /4\.5|contraste/i);
  // amarillo palido sobre blanco como acento: no llega a 3:1
  assert.throws(() => temaDesdeDesignMd(fm('  primary: "#ffe066"\n  ink: "#0d253d"\n  canvas: "#ffffff"')), /3:1|contraste/i);
});

test('un DESIGN.md que da la receta crema + verde + serif avisa, pero no se bloquea: lo pidio la persona', () => {
  const crema = fm('  primary: "#507255"\n  ink: "#050609"\n  canvas: "#f9f7f3"', 'typography:\n  display:\n    fontFamily: "Tiempos Headline, Georgia, serif"\n\n');
  const { tema, avisos } = temaDesdeDesignMd(crema);
  assert.equal(esCliche(tema).cliche, true);
  assert.ok(avisos.some((a) => /cliché|cliche/i.test(a) && /palabras|pid/i.test(a)), avisos.join('\n'));
});

// ---- Las fuentes ------------------------------------------------------------------------------------

test('la fuente de pago se sustituye con la tabla de la guia y se dice cual y por que', () => {
  const { tema, avisos } = temaDesdeDesignMd(CLARO);
  assert.match(tema.fuentes.titular, /^'Inter Tight'/);
  assert.match(tema.fuentes.cuerpo, /^'Inter Tight'/);
  assert.match(tema.fuentes.mono, /^'JetBrains Mono'/, 'SF Mono -> JetBrains Mono');
  assert.match(tema.fuentes.importUrl, /^https:\/\/fonts\.googleapis\.com\/css2\?/);
  assert.match(tema.fuentes.importUrl, /family=Inter\+Tight:wght@400;500;600;700/);
  assert.match(tema.fuentes.importUrl, /family=JetBrains\+Mono:wght@400;500;600;700/);
  assert.match(tema.fuentes.importUrl, /display=swap$/);
  assert.doesNotMatch(JSON.stringify(tema), /sohne|s[oö]hne/i, 'la fuente de pago no llega al tema');
  assert.ok(avisos.some((a) => /sohne/i.test(a) && /Inter Tight/.test(a)), avisos.join('\n'));
});

test('la tabla de sustitutas coincide con la de la guia de la coleccion, fila por fila', () => {
  const guia = readFileSync(join(ROOT, 'skills', 'design', 'references', 'design-md-collection.md'), 'utf8');
  const tabla = guia.split('## 4.')[1].split('\n## ')[0];
  const filas = tabla.split('\n').filter((l) => l.startsWith('|') && !/^\|[\s:|-]+\|$/.test(l)).slice(1)
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  assert.ok(filas.length >= 20);
  for (const [original, sustituta] of filas) {
    for (const nombre of original.split('/').map((s) => s.trim())) {
      const r = sustituirFuente(nombre);
      assert.equal(r.familia, sustituta, `«${nombre}» deberia dar ${sustituta} y da ${r.familia}`);
      assert.equal(r.origen, 'tabla');
    }
  }
  // Y nada de la tabla del script se queda sin respaldo en la guia.
  const enGuia = new Set(filas.flatMap(([o]) => o.split('/').map((s) => s.trim())).map((n) => sustituirFuente(n).clave));
  for (const [clave] of SUSTITUTAS) assert.ok(enGuia.has(clave) || /^(sf pro (display|text)|sohne (var|buch))$/.test(clave), `«${clave}» no esta en la guia`);
});

test('todas las familias de Google que el script conoce existen de verdad y piden solo pesos que tienen', () => {
  assert.ok(Object.keys(FUENTES_GOOGLE).length >= 60);
  for (const [familia, { pesos }] of Object.entries(FUENTES_GOOGLE)) {
    assert.ok(GOOGLE.has(familia), `«${familia}» no esta en Google Fonts (lista fija del repo)`);
    assert.match(pesos, /^(\d{3};)*\d{3}$/);
    for (const p of pesos.split(';')) assert.ok(Number(p) >= 400 && Number(p) <= 700, `${familia}: peso ${p}`);
  }
  for (const [, sustituta] of SUSTITUTAS) assert.ok(sustituta in FUENTES_GOOGLE, `la sustituta «${sustituta}» no tiene pesos conocidos`);
  assert.equal(FUENTES_GOOGLE['Instrument Serif'].pesos, '400', 'una familia de un solo peso no pide 500;600;700: Google responde 400');
});

test('sustituirFuente: Google tal cual, sistema sin importar, propietaria desconocida con aviso y la primera familia manda', () => {
  assert.deepEqual(pick(sustituirFuente('Space Grotesk')), { familia: 'Space Grotesk', origen: 'google' });
  assert.deepEqual(pick(sustituirFuente('inter')), { familia: 'Inter', origen: 'google' }, 'sin importar mayusculas');
  assert.deepEqual(pick(sustituirFuente('system-ui')), { familia: null, origen: 'sistema' });
  assert.deepEqual(pick(sustituirFuente('-apple-system')), { familia: null, origen: 'sistema' });
  assert.equal(sustituirFuente('Airbnb Cereal').origen, 'desconocida', 'la cara propia de una marca no se aproxima');
  assert.equal(sustituirFuente('Sohne-Var').familia, 'Inter Tight');
  assert.equal(sustituirFuente('Söhne Mono').familia, 'Geist Mono');
  assert.equal(sustituirFuente('SF Pro Rounded').familia, 'Nunito');
  assert.equal(sustituirFuente('SF Pro Display').familia, 'Inter');
  assert.equal(sustituirFuente('Calibri').origen, 'desconocida', 'Calibri no es Calibre');
});
const pick = ({ familia, origen }) => ({ familia, origen });

test('una fuente desconocida cae en una neutra y avisa de que hay que elegir otra', () => {
  const t = fm('  primary: "#533afd"\n  ink: "#0d253d"\n  canvas: "#ffffff"', 'typography:\n  display:\n    fontFamily: "Airbnb Cereal, Helvetica, sans-serif"\n  body:\n    fontFamily: "Airbnb Cereal, sans-serif"\n\n');
  const { tema, avisos } = temaDesdeDesignMd(t);
  assert.match(tema.fuentes.titular, /^'Inter Tight'/);
  assert.ok(avisos.some((a) => /Airbnb Cereal/.test(a) && /tabla/.test(a)), avisos.join('\n'));
});

test('sin typography usa fuentes neutras sin avisar de nada raro, y una serif lleva Georgia de reserva', () => {
  const sin = temaDesdeDesignMd(fm('  primary: "#533afd"\n  ink: "#0d253d"\n  canvas: "#ffffff"'));
  assert.match(sin.tema.fuentes.titular, /^'Inter Tight'/);
  const serif = temaDesdeDesignMd(fm('  primary: "#533afd"\n  ink: "#0d253d"\n  canvas: "#ffffff"', 'typography:\n  display:\n    fontFamily: "Tiempos Headline, serif"\n\n'));
  assert.match(serif.tema.fuentes.titular, /^'Source Serif 4', Georgia, serif$/);
});

// ---- Nunca la marca ------------------------------------------------------------------------------------

test('el nombre de la marca de origen no llega al tema, ni al CSS, ni a la URL de fuentes', () => {
  for (const texto of [CLARO, OSCURO]) {
    const { tema } = temaDesdeDesignMd(texto);
    const todo = `${JSON.stringify(tema)}\n${tokensCss(tema)}\n${tema.fuentes.importUrl}`;
    assert.doesNotMatch(todo, new RegExp(MARCA, 'i'));
    assert.doesNotMatch(todo, /inspired|design-analysis/i);
  }
});

test('aplicarTema escribe tokens.css, el @import, color-scheme y theme-color sin rastro de la marca ni de la fuente de pago', () => {
  const dir = tmp();
  mkdirSync(join(dir, 'src', 'styles'), { recursive: true });
  writeFileSync(join(dir, 'src', 'styles', 'tokens.css'), '/* tokens */\n:root {\n  --bg: #05070a;\n  --fg: #f4f7fa;\n}\n\n.x { color: red; }\n');
  writeFileSync(join(dir, 'src', 'styles', 'base.css'), "@import url('https://fonts.googleapis.com/css2?family=Inter&display=swap');\n\n:root {\n  color-scheme: dark;\n}\n");
  writeFileSync(join(dir, 'index.html'), '<!doctype html>\n<html lang="en">\n<head>\n<meta name="theme-color" content="#05070a" />\n<title>Replace me</title>\n</head></html>\n');
  const { tema } = temaDesdeDesignMd(CLARO);
  aplicarTema(dir, tema);
  const tokens = readFileSync(join(dir, 'src', 'styles', 'tokens.css'), 'utf8');
  const base = readFileSync(join(dir, 'src', 'styles', 'base.css'), 'utf8');
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  assert.match(tokens, /--bg: #ffffff;/);
  assert.match(tokens, /--primary: #533afd;/);
  assert.match(tokens, /\.x \{ color: red; \}/, 'solo se reescribe el bloque :root');
  assert.match(base, /^@import url\('https:\/\/fonts\.googleapis\.com\/css2\?family=Inter\+Tight/);
  assert.match(base, /color-scheme: light;/);
  assert.match(html, /<html lang="es">/);
  assert.match(html, /name="theme-color" content="#ffffff"/);
  assert.doesNotMatch(`${tokens}${base}${html}`, new RegExp(`${MARCA}|sohne`, 'i'));
});

// ---- De donde sale el fichero ----------------------------------------------------------------------------

test('resolverDesignMd: una ruta que existe, o un slug ya bajado en .agent-harness/design-md de la carpeta o de las de arriba', () => {
  const raiz = tmp();
  mkdirSync(join(raiz, '.agent-harness', 'design-md'), { recursive: true });
  mkdirSync(join(raiz, 'web', 'decks'), { recursive: true });
  writeFileSync(join(raiz, '.agent-harness', 'design-md', 'linear.app.md'), CLARO);
  writeFileSync(join(raiz, 'DESIGN.md'), OSCURO);
  assert.equal(resolverDesignMd('DESIGN.md', { cwd: raiz }).texto, OSCURO);
  assert.equal(resolverDesignMd(join(raiz, 'DESIGN.md'), { cwd: tmp() }).texto, OSCURO);
  assert.equal(resolverDesignMd('linear.app', { cwd: join(raiz, 'web', 'decks') }).texto, CLARO, 'sube por las carpetas hasta dar con .agent-harness/design-md');
});

test('resolverDesignMd: un slug sin bajar dice el comando exacto y una ruta rara no se trata como slug', () => {
  const raiz = tmp();
  assert.throws(() => resolverDesignMd('stripe', { cwd: raiz }), (e) => /design-md get stripe/.test(e.message));
  assert.throws(() => resolverDesignMd('../../no-hay-nada-aqui/passwd', { cwd: raiz }), /no existe|no es un slug/i);
  assert.throws(() => resolverDesignMd('', { cwd: raiz }), /--design-md/);
  assert.throws(() => resolverDesignMd('no-existe.md', { cwd: raiz }), /no existe/i);
});

test('carpetaDe salta el valor de --design-md', () => {
  assert.equal(carpetaDe(['--design-md', 'stripe', 'deck-x']), 'deck-x');
  assert.equal(carpetaDe(['deck-x', '--design-md', 'DESIGN.md']), 'deck-x');
  assert.equal(carpetaDe(['--design-md=stripe', 'deck-x']), 'deck-x');
});

// ---- La linea de comandos --------------------------------------------------------------------------------

const crear = (args, cwd) => spawnSync(process.execPath, [join(SKILL, 'scripts', 'crear-deck.mjs'), ...args], { cwd, encoding: 'utf8' });

test('CLI: un DESIGN.md sin colors: falla con codigo 1 antes de clonar nada y sin crear la carpeta', () => {
  const cwd = tmp();
  writeFileSync(join(cwd, 'DESIGN.md'), '---\nname: X\n---\n# Sin colores\n');
  const r = crear(['deck-x', '--design-md', 'DESIGN.md'], cwd);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /colors:/);
  assert.ok(!existsSync(join(cwd, 'deck-x')), 'no se creo la carpeta del deck');
});

test('CLI: un slug que no esta bajado dice como bajarlo, y --design-md junto a --tema es un error', () => {
  const cwd = tmp();
  const a = crear(['deck-x', '--design-md', 'stripe'], cwd);
  assert.equal(a.status, 1);
  assert.match(a.stderr, /design-md get stripe/);
  writeFileSync(join(cwd, 'DESIGN.md'), CLARO);
  const b = crear(['deck-x', '--tema', 'noche', '--design-md', 'DESIGN.md'], cwd);
  assert.equal(b.status, 1);
  assert.match(b.stderr, /--tema/);
  assert.match(b.stderr, /--design-md/);
  assert.ok(!existsSync(join(cwd, 'deck-x')));
  const c = crear(['deck-x', '--design-md'], cwd);
  assert.equal(c.status, 1);
  assert.match(c.stderr, /--design-md/);
});

test('CLI: --temas explica --design-md y crear-deck.mjs aplica el tema con aplicarTema, sin escribir tokens a mano', () => {
  const r = crear(['--temas'], tmp());
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /--design-md/);
  const src = read('scripts', 'crear-deck.mjs');
  assert.match(src, /aplicar-tema\.mjs/);
  assert.match(src, /design-md-tema\.mjs/);
  assert.doesNotMatch(src, /writeFileSync\(tokens/, 'el volcado de tokens vive en aplicar-tema.mjs');
});

// ---- La skill lo cuenta -----------------------------------------------------------------------------------

test('el SKILL.md explica --design-md, la coleccion, el limite de marca y que claude y anthropic no se ofrecen', () => {
  const body = read('SKILL.md');
  assert.match(body, /--design-md/);
  assert.match(body, /design-md get/);
  assert.match(body, /design-md check/);
  assert.match(body, /`claude`/);
  assert.match(body, /`anthropic`/);
  assert.match(body, /nombre|logo/i, 'limite de marca');
  assert.match(body, /colors:/);
  assert.doesNotMatch(body, /#F9F7F3|#507255|Cormorant/i);
  assert.match(body, /references\/tema-design-md\.md/);
});

test('references/tema-design-md.md cubre el orden de fuentes, el limite de marca y los errores que paran antes de clonar', () => {
  const ref = read('references', 'tema-design-md.md');
  for (const re of [/DESIGN\.md/, /design-md list --filtro/, /design-md get/, /design-md check/, /`claude`/, /`anthropic`/, /colors:/, /antes de clonar/, /AVISO/, /4\.5:1/, /nombre, el logo/]) assert.match(ref, re, String(re));
  assert.doesNotMatch(ref, /AIza|[A-Za-z]:[\\/]Users[\\/]/);
});

test('las evals cubren el DESIGN.md del proyecto y el de la coleccion', () => {
  const cases = read('evals', 'cases.yaml');
  assert.match(cases, /--design-md/);
  assert.match(cases, /design-md check/);
});

test('ningun fichero de la skill nombra una marca real de la coleccion como tema por defecto', () => {
  const marcas = /\b(stripe|linear\.app|vercel|airbnb)\b/i;
  const enScripts = [];
  for (const f of readdirSync(join(SKILL, 'scripts'))) {
    if (!statSync(join(SKILL, 'scripts', f)).isFile()) continue;
    if (marcas.test(readFileSync(join(SKILL, 'scripts', f), 'utf8'))) enScripts.push(f);
  }
  assert.deepEqual(enScripts, [], 'los scripts no cablean ninguna marca');
});
