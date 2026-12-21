import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '../scripts/lib/frontmatter.js';
import { DOMAINS } from '../scripts/lib/domains.js';

// Issue #69. `presentaciones-web` vivia fuera del harness (en el repo de las clases), pensada solo
// para vender y con un estilo por defecto que es el cliche de la IA. Estas pruebas fijan lo que la
// importacion debe cumplir: skill propia, enrutada contra `presentations`/`pitch-deck`, sin restos
// del origen (rutas, claves, nombres de alumnos, la skill "motor", la demo del motor) y con el
// motor fijado a un commit completo, nunca copiado.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'skills', 'presentaciones-web');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');

function* ficheros(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* ficheros(p);
    else yield p;
  }
}

test('la skill existe, es propia y entra en los perfiles de interfaz', () => {
  assert.ok(existsSync(join(DIR, 'SKILL.md')), 'falta skills/presentaciones-web/SKILL.md');
  const fm = parseFrontmatter(read('skills', 'presentaciones-web', 'SKILL.md'));
  assert.equal(fm.name, 'presentaciones-web');
  assert.equal(fm.origin, 'damiangil');
  assert.deepEqual([...fm.profiles].sort(), ['full', 'ui']);
  assert.ok((fm.tags || []).length >= 1, 'sin tags');
});

test('la descripcion enruta con NO cruzados hacia presentations y pitch-deck', () => {
  const { description } = parseFrontmatter(read('skills', 'presentaciones-web', 'SKILL.md'));
  assert.match(description, /NOT [^()]*(PDF|pptx)[^()]*\(that is `presentations`\)/i, 'debe mandar PDF/PPTX a presentations');
  assert.match(description, /NOT [^()]*\(that is `pitch-deck`\)/i, 'debe mandar el relato inversor a pitch-deck');
  assert.ok(description.length <= 700, `descripcion demasiado larga: ${description.length}`);
});

test('presentations manda el deck web de un solo HTML a presentaciones-web', () => {
  const { description } = parseFrontmatter(read('skills', 'presentations', 'SKILL.md'));
  assert.match(description, /NOT[^.]*`presentaciones-web`/i);
  const cases = read('skills', 'presentations', 'evals', 'cases.yaml');
  assert.match(cases, /route_to:\s*"?presentaciones-web"?/, 'falta el caso de enrutado en las evals de presentations');
});

test('esta en un dominio del catalogo y documentada', () => {
  const dominio = DOMAINS.find((d) => d.ids.includes('presentaciones-web'));
  assert.equal(dominio?.title, 'Design & content craft');
  assert.ok(read('docs', 'catalogo.md').includes('(../skills/presentaciones-web/)'));
});

test('el motor va fijado a un commit completo y no se copia a la skill', () => {
  const sha = '53b55bcf365dc2864fac29e7a5594213611142be';
  assert.ok(read('skills', 'presentaciones-web', 'SKILL.md').includes(sha), 'SKILL.md sin el commit completo');
  assert.ok(read('skills', 'presentaciones-web', 'scripts', 'crear-deck.mjs').includes(sha), 'crear-deck.mjs sin el commit completo');
  assert.ok(!existsSync(join(DIR, 'src')), 'el motor Bolt Slides no se copia: se clona en el proyecto del usuario');
  assert.ok(!existsSync(join(DIR, 'node_modules')));
});

test('ni rastro del origen: skill motor, demo del motor, rutas, claves ni alumnos', () => {
  const malos = [
    [/crear-presentaciones/i, 'la skill "motor" de clases-comunidad'],
    [/clases-comunidad/i, 'el repo de origen'],
    [/skills-para-alumnos/i, 'la carpeta de origen'],
    [/Northwind/, 'texto de la demo del motor'],
    [/\$4\.2M/, 'cifra de la demo del motor'],
    [/[A-Za-z]:[\\/]Users[\\/]/, 'ruta personal de Windows'],
    [/\/Users\/[a-z]/i, 'ruta personal de macOS'],
    [/\/mnt\/user-data/, 'ruta del espacio de trabajo en la nube'],
    [/device_commit_files|SendUserFile/, 'herramientas de otro entorno'],
    [/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|r8_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}/, 'una clave'],
    [/GEMINI_API_KEY\s*=\s*\S+|REPLICATE_API_TOKEN\s*=\s*\S+/, 'una clave asignada'],
  ];
  const hallazgos = [];
  for (const file of ficheros(DIR)) {
    const text = readFileSync(file, 'utf8');
    for (const [re, que] of malos) {
      if (re.test(text)) hallazgos.push(`${relative(DIR, file)}: ${que}`);
    }
  }
  assert.deepEqual(hallazgos, []);
});

test('cada referencia esta enlazada desde el SKILL.md', () => {
  const refs = join(DIR, 'references');
  if (!existsSync(refs)) return;
  const body = read('skills', 'presentaciones-web', 'SKILL.md');
  const sueltas = readdirSync(refs).filter((f) => !body.includes(`references/${f}`));
  assert.deepEqual(sueltas, []);
});
