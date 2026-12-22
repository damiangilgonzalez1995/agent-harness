import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '../scripts/lib/frontmatter.js';
import { OPTIONAL_PLUGINS } from '../targets/claude.js';
import { agentByName } from '../targets/agents.js';

// #67 ticket 02 — `revision-interfaz` suma tres capas que miran la interfaz funcionando. Cada una tiene
// dueño (la pieza de terceros pone la evidencia, la skill propia pone la regla), se usa si está
// disponible y, si no, sale `No revisado` con la línea para activarla. Ninguna regla se copia aquí.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');

const SKILL = read('skills', 'revision-interfaz', 'SKILL.md');
const CASES = read('skills', 'revision-interfaz', 'evals', 'cases.yaml');
const SECTION = '## Capas en ejecucion';

// El texto de una sección `## …` hasta la siguiente.
function section(text, heading) {
  const start = text.indexOf(heading);
  assert.ok(start >= 0, `falta la sección «${heading}»`);
  const rest = text.slice(start + heading.length);
  const next = rest.search(/\n## /);
  return next < 0 ? rest : rest.slice(0, next);
}

const DOMAINS = ['mejor-accesibilidad', 'mejor-layout', 'mejor-redaccion', 'mejor-tipografia', 'mejor-colores', 'mejor-ui'];

// ---- evals ----------------------------------------------------------------------------------------

test('evals: medir Core Web Vitals y consola dispara la revisión; optimizar el LCP y escribir el test del login, no', () => {
  const trigger = CASES.slice(CASES.indexOf('should_trigger:'), CASES.indexOf('should_not_trigger:'));
  assert.match(trigger, /mide Core Web Vitals y errores de consola/);

  const notTrigger = CASES.slice(CASES.indexOf('should_not_trigger:'), CASES.indexOf('capability:'));
  const entry = (needle) => {
    const at = notTrigger.toLowerCase().indexOf(needle);
    assert.ok(at >= 0, `falta el caso «${needle}»`);
    return notTrigger.slice(at).split('\n').slice(0, 3).join('\n');
  };
  assert.match(entry('optimiza el lcp'), /route_to: "performance"/);
  assert.match(entry('test playwright del login'), /route_to: "e2e-testing"/);
});

test('evals: sin DevTools la cobertura muestra la capa No revisado y el veredicto no afirma cobertura completa', () => {
  const capability = CASES.slice(CASES.indexOf('capability:'));
  const at = capability.indexOf('sin Chrome DevTools');
  assert.ok(at >= 0, 'hay un caso de capacidad sin Chrome DevTools');
  const rest = capability.slice(at);
  const next = rest.indexOf('- scenario:');
  const scenario = next < 0 ? rest : rest.slice(0, next);
  assert.match(scenario, /No revisado: falta Chrome DevTools MCP/);
  assert.match(scenario, /cobertura parcial/);
});

// ---- las tres capas, después de los seis dominios -------------------------------------------------

test('las capas van después de los seis dominios, en su propia sección', () => {
  const layers = SKILL.indexOf(SECTION);
  assert.ok(layers > 0, 'hay una sección de capas en ejecución');
  for (const domain of DOMAINS) assert.ok(SKILL.indexOf(`\`${domain}\``) < layers, `${domain} se revisa antes de las capas`);
  assert.match(section(SKILL, SECTION), /despues de los seis dominios/i);
});

test('cada capa nombra su pieza y su dueño, y se trata como un dominio: sin la pieza, No revisado', () => {
  const body = section(SKILL, SECTION);
  for (const name of ['modern-web-guidance', 'Chrome DevTools', '`performance`', 'web-agent-testers', '`e2e-testing`']) {
    assert.ok(body.includes(name), name);
  }
  assert.match(body, /skill instalada/i);
  assert.match(body, /plugin activo/i);
  assert.match(body, /MCP conectado/);
  for (const miss of ['No revisado: falta modern-web-guidance', 'No revisado: falta Chrome DevTools MCP', 'No revisado: falta web-agent-testers']) {
    assert.ok(body.includes(miss), miss);
  }
  assert.match(body, /de memoria/);
});

test('la línea para activar cada capa es la real: la versión de DevTools, el commit del plugin y el add del catálogo', () => {
  const body = section(SKILL, SECTION);
  // La versión fijada del MCP vive en session-start.mjs; la skill no puede divergir de ella.
  const pinned = /const CHROME_DEVTOOLS_VERSION = '([^']+)'/.exec(read('targets', 'session-start.mjs'))[1];
  assert.ok(body.includes(`claude mcp add --scope user chrome-devtools -- npx -y chrome-devtools-mcp@${pinned}`));
  assert.doesNotMatch(body, /chrome-devtools-mcp@latest/);
  // El plugin se fija a un commit, igual que lo imprime el aviso de plugins de la sesión.
  const testers = OPTIONAL_PLUGINS.find((p) => p.id === 'web-agent-testers@web-agent-testers');
  assert.ok(body.includes(`claude plugin marketplace add ${testers.repo}@${testers.sha}`));
  assert.ok(body.includes(`claude plugin install ${testers.id} --scope user`));
  assert.ok(body.includes('npx @damiangilgonzalez/agent-harness@latest add modern-web-guidance'));
});

test('no copia ninguna regla de performance, de e2e-testing ni de las piezas de terceros: solo nombra al dueño', () => {
  const body = section(SKILL, SECTION);
  for (const copied of [/\b2[.,]5\s?s\b/, /\b200\s?ms\b/, /\bCLS\b[^.\n]*\b0[.,]1\b/, /getBy(Role|Label|Text|TestId)/, /storageState/, /web-first/i, /toHaveScreenshot/, /nth-child/]) {
    assert.doesNotMatch(body, copied, String(copied));
  }
  // Y el umbral y el arreglo se mandan al dueño, no se deciden aquí.
  assert.match(body, /umbral y el arreglo son de `performance`/);
  assert.match(body, /calidad del test es de `e2e-testing`/);
});

test('un hallazgo de rendimiento cita la traza o la medida de DevTools; sin ella es No verificado', () => {
  const body = section(SKILL, SECTION);
  assert.match(body, /cita la traza o la medida/);
  assert.match(body, /sin (?:ella|traza ni medida)[^.]*`No verificado`/);
});

test('lo que proponen los testers va a .scratch/frontend-review/ y nunca al código', () => {
  const body = section(SKILL, SECTION);
  assert.match(body, /WAT_OUT=\.scratch\/frontend-review\//);
  assert.match(body, /nunca (?:en|al) (?:el )?codigo/i);
  assert.match(body, /gitignore/);
  // Ningún otro destino de escritura: el plugin escribe por defecto en `web-agent-testers/` de la raíz.
  assert.match(body, /web-agent-testers\/.*raiz|raiz.*web-agent-testers\//s);
  // Los testers arrancan subagentes, cosa que un agente no puede hacer.
  assert.match(body, /subagentes/);
});

test('un hallazgo de capa entra en la tabla única con la misma escala y el mismo tope de 15', () => {
  const body = section(SKILL, SECTION);
  assert.match(body, /misma escala/);
  assert.match(body, /tope de 15/);
  assert.match(body, /una sola tabla|tabla unica/);
});

// ---- formato de salida ----------------------------------------------------------------------------

test('la tabla de cobertura del formato de salida lista los 6 dominios y las 3 capas', () => {
  const format = section(SKILL, '## Formato de salida');
  for (const domain of DOMAINS) assert.ok(format.includes(domain), domain);
  for (const layer of ['APIs web', 'Rendimiento', 'Recorridos']) assert.ok(format.includes(layer), layer);
  assert.match(format, /cobertura parcial/);
  assert.match(format, /No revisado: falta Chrome DevTools MCP/);
});

// ---- catálogo -------------------------------------------------------------------------------------

test('recommends de revision-interfaz nombra a los dueños y ningún id que no exista en manifest.json', () => {
  const fm = parseFrontmatter(SKILL);
  const ids = new Set(JSON.parse(read('manifest.json')).skills.map((s) => s.id));
  assert.ok(Array.isArray(fm.recommends), 'recommends declarado');
  for (const id of fm.recommends) assert.ok(ids.has(id), `${id} no está en manifest.json`);
  for (const owner of ['performance', 'e2e-testing', 'modern-web-guidance']) assert.ok(fm.recommends.includes(owner), owner);
  const entry = JSON.parse(read('manifest.json')).skills.find((s) => s.id === 'revision-interfaz');
  assert.deepEqual(entry.recommends, fm.recommends, 'manifest.json al día');
});

// ---- el agente ------------------------------------------------------------------------------------

test('frontend-reviewer usa cada capa si su pieza está disponible, y si no la deja No revisado con la línea para activarla', () => {
  const { body } = agentByName('frontend-reviewer');
  assert.match(body, /available/);
  assert.match(body, /installed skill, an active plugin or a connected MCP/);
  assert.match(body, /`No revisado`/);
  assert.match(body, /line to (?:turn it on|activate it)/);
  assert.doesNotMatch(body, /until its piece is installed/, 'la frase vieja: «No revisado hasta que se instale» a secas');
  assert.match(body, /\.scratch\/frontend-review\//);
  // Un agente no lanza subagentes y los testers lo son.
  assert.match(body, /subagents/);
  assert.ok(Buffer.byteLength(body, 'utf8') < 6500);
});
