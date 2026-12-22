import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// ADR-002: superpowers salió del harness. Ni el gate, ni `suggest`, ni las skills, ni el onboarding, ni la documentación lo
// nombran: lo que sustituye al plugin llega con el harness (tdd, diagnosing-bugs, codebase-design) y el resto son
// skills del catálogo. Este test recorre los ficheros versionados y falla si el nombre vuelve a aparecer fuera de una
// lista CERRADA de excepciones, cada una con su razón. Para añadir una excepción hay que justificarla aquí, a la vista.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Una ruta (o un prefijo que acaba en «/») → por qué puede nombrarlo.
const ALLOWED = new Map([
  ['docs/superpowers/', 'planes y specs históricos: son historia, y renombrar la carpeta es otro trabajo (spec §6)'],
  ['.gitignore', 'ignora los restos locales `.superpowers/` que deja el plugin si alguien lo usa'],
  ['skills/muscle-memory/.gitignore', 'idem, dentro de la skill'],
  ['skills/muscle-memory/README.md', 'documenta cómo se generó la skill, con el plugin de entonces'],
  ['skills/muscle-memory/docs/plans/', 'plan histórico de la skill'],
  ['tests/no-duplicate-skills.test.js', 'comentario que cita la spec histórica de docs/superpowers/specs/ (una ruta, no una dependencia)'],
  ['tests/result-envelope.test.js', 'idem'],
  ['targets/plugin-check.mjs', 'RETIRED_PLUGINS: el id del plugin retirado y el aviso del update que dice cómo desinstalarlo'],
  ['docs/adr/ADR-001-entradas-externas-en-el-catalogo.md', 'ADR aceptado: no se edita para cambiar de opinión, y cita la decisión de sacar superpowers'],
  ['docs/adr/ADR-002-superpowers-fuera-del-harness.md', 'es la decisión'],
  ['docs/adr/README.md', 'el índice enlaza el ADR-002 por su nombre de fichero'],
  ['THIRD_PARTY_NOTICES.md', 'el aviso de mattpocock/skills dice a qué plugin sustituyen las tres externas'],
  // Los tests que prueban la retirada tienen que nombrar lo retirado.
  ['tests/no-superpowers.test.js', 'este fichero'],
  ['tests/retire-superpowers.test.js', 'prueba la migración de un proyecto que lo tenía activado'],
  ['tests/plugin-check.test.js', 'prueba que el plugin retirado no se pide instalar'],
  ['tests/base-install.test.js', 'prueba que wireHook lo quita de enabledPlugins'],
  ['tests/onboarding.test.js', 'prueba que el plan ya no lo declara'],
  ['tests/always-on-body.test.js', 'prueba que el cuerpo always-on ya no lo nombra'],
  ['tests/gate-skill-flags.test.js', 'prueba que el gate ya no lo nombra'],
  ['tests/profile-nesting.test.js', 'prueba que `superpowers:x` es un id muerto'],
]);

const SKIP_DIRS = new Set(['node_modules', '.git', '.worktrees', '.scratch', '.agent-harness']);
const MAX_BYTES = 2 * 1024 * 1024;

function trackedFiles() {
  const r = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' });
  if (r.status === 0 && r.stdout) return r.stdout.split('\0').filter(Boolean);
  // Sin git (un paquete descomprimido): se recorre el directorio.
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) { if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name)); }
      else out.push(relative(ROOT, join(dir, entry.name)).split(sep).join('/'));
    }
  };
  walk(ROOT);
  return out;
}

const allowed = (file) => [...ALLOWED.keys()].some((rule) => (rule.endsWith('/') ? file.startsWith(rule) : file === rule));

function offenders() {
  const found = [];
  for (const file of trackedFiles()) {
    if (allowed(file) || file.startsWith('.scratch/') || file.startsWith('.worktrees/')) continue;
    let size;
    try { size = statSync(join(ROOT, file)).size; } catch { continue; }
    if (size > MAX_BYTES) continue;
    let body;
    try { body = readFileSync(join(ROOT, file)); } catch { continue; }
    if (body.includes(0)) continue; // binario (imágenes, onnx, webm…)
    const lines = body.toString('utf8').split('\n');
    lines.forEach((line, i) => { if (/superpowers/i.test(line)) found.push(`${file}:${i + 1}: ${line.trim().slice(0, 100)}`); });
  }
  return found;
}

test('ningún fichero del paquete nombra superpowers fuera de la lista cerrada de excepciones', () => {
  const found = offenders();
  assert.deepEqual(found, [], `superpowers volvió a aparecer (ADR-002):\n  ${found.join('\n  ')}`);
});

test('la lista de excepciones no tiene entradas muertas: cada una nombra algo que existe y que de verdad lo menciona', () => {
  const files = new Set(trackedFiles());
  const dead = [];
  for (const rule of ALLOWED.keys()) {
    const matches = rule.endsWith('/') ? [...files].filter((f) => f.startsWith(rule)) : (files.has(rule) ? [rule] : []);
    if (!matches.length) { dead.push(`${rule} (no existe)`); continue; }
    const mentions = matches.some((f) => { try { return /superpowers/i.test(readFileSync(join(ROOT, f), 'utf8')); } catch { return false; } });
    if (!mentions) dead.push(`${rule} (ya no lo menciona: quítala de la lista)`);
  }
  assert.deepEqual(dead, []);
});

test('la guardia de verdad ve una mención nueva: un gate o una skill que vuelve a decir superpowers: la rompe', () => {
  // Prueba de que el filtro no está mal hecho: las rutas del gate, de suggest y de una skill NO están permitidas.
  for (const file of ['targets/hook-once.mjs', 'targets/_md-block.js', 'targets/userprompt-gate.mjs', 'skills/suggest/SKILL.md', 'skills/implement/SKILL.md', 'scripts/lib/onboarding.js', 'README.md']) {
    assert.equal(allowed(file), false, `${file} no puede estar en la lista de excepciones`);
  }
});
