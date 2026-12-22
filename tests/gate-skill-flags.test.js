import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORKFLOW_GATE_TEXT, renderGate } from '../targets/hook-once.mjs';
import { CODE_FLOW_FLOOR } from '../scripts/lib/default-skill-floor.js';
import { loadExternalCatalog } from '../scripts/lib/external-catalog.js';

// El gate le decía al agente "usa `to-spec`" mientras el SKILL.md de `to-spec` lleva
// `disable-model-invocation: true`: la herramienta Skill lo rechaza y el usuario acababa
// escribiendo el comando a mano (visto tres veces en sesiones reales). El gate ahora lee esa
// marca del SKILL.md instalado y pide al usuario el `/comando` en vez de mandar al agente a un
// rechazo. Estos tests fijan ese render y que el flujo escrito a mano no se desvíe del suelo.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GATE = join(ROOT, 'targets', 'userprompt-gate.mjs');

function skill(root, id, flagged) {
  mkdirSync(join(root, '.claude', 'skills', id), { recursive: true });
  const flag = flagged ? 'disable-model-invocation: true\n' : '';
  writeFileSync(join(root, '.claude', 'skills', id, 'SKILL.md'), `---\nname: ${id}\n${flag}---\n\n# ${id}\n`);
}

function runGate(root) {
  // HOME aislado: una skill instalada en la máquina que corre los tests no puede colarse.
  const env = { ...process.env, HOME: root, USERPROFILE: root, AGENT_HARNESS_HOOK_MARKER_DIR: join(root, '.markers') };
  const r = spawnSync('node', [GATE, root], { encoding: 'utf8', env });
  assert.equal(r.status, 0);
  return r.stdout;
}

test('gate: una skill marcada se pide al usuario como /comando; una sin marcar se queda igual', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-flags-'));
  skill(root, 'to-spec', true);
  skill(root, 'code-review', false);
  const out = runGate(root);

  assert.match(out, /`\/to-spec`/, 'la marcada sale como el comando que escribe el usuario');
  assert.doesNotMatch(out, /`to-spec`/, 'y ya no como una skill que el agente pueda lanzar');
  assert.match(out, /Pide al usuario que escriba/);
  assert.match(out, /`code-review`/, 'la que no está marcada se sigue nombrando como skill');
  assert.doesNotMatch(out, /`\/code-review`/);
  // Sin SKILL.md legible no se sabe nada: se conserva el texto de siempre.
  assert.match(out, /`grill-with-docs`/);
});

test('gate: sin ninguna skill instalada el texto sale tal cual (fail-safe)', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-flags-'));
  const out = runGate(root);
  assert.doesNotMatch(out, /Pide al usuario que escriba/);
  assert.match(out, /`to-spec`/);
});

test('gate: con las skills reales del repo, ninguna marcada queda como invocable', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-real-'));
  for (const id of gateSkillIds()) {
    const src = join(ROOT, 'skills', id, 'SKILL.md');
    if (!existsSync(src)) continue;
    mkdirSync(join(root, '.claude', 'skills', id), { recursive: true });
    copyFileSync(src, join(root, '.claude', 'skills', id, 'SKILL.md'));
  }
  const out = renderGate(WORKFLOW_GATE_TEXT, [root]);
  for (const id of gateSkillIds()) {
    // Una externa (tdd, diagnosing-bugs) no tiene carpeta en skills/ ni la marca: se descarga tal cual.
    if (!existsSync(join(ROOT, 'skills', id, 'SKILL.md'))) continue;
    const md = readFileSync(join(ROOT, 'skills', id, 'SKILL.md'), 'utf8');
    const flagged = /^disable-model-invocation:\s*true\s*$/m.test(md.split(/\r?\n---/)[0]);
    if (flagged) assert.ok(!out.includes(`\`${id}\``), `\`${id}\` lleva la marca y el gate lo sigue ofreciendo al agente`);
    else assert.ok(out.includes(`\`${id}\``), `\`${id}\` no lleva la marca y el gate dejó de nombrarlo`);
  }
});

// Las skills que nombra el gate, propias o externas. `flujo-interfaz` es opcional
// a propósito: el gate quita su línea si no está instalada, así que no entra en el suelo.
const OPTIONAL = new Set(['flujo-interfaz']);
function gateSkillIds() {
  return [...new Set([...WORKFLOW_GATE_TEXT.matchAll(/`([a-z][a-z0-9-]*)`/g)].map((m) => m[1]))];
}

test('cada skill que nombra el gate existe en el catálogo, en skills/ o como externa', () => {
  const external = new Set(loadExternalCatalog().map((e) => e.id));
  const missing = gateSkillIds().filter((id) => !existsSync(join(ROOT, 'skills', id, 'SKILL.md')) && !external.has(id));
  assert.deepEqual(missing, []);
});

test('CODE_FLOW_FLOOR trae cada skill que nombra el gate', () => {
  // El flujo está escrito a mano en hook-once.mjs, suggest/SKILL.md, _md-block.js y el suelo. Si el
  // gate nombra una skill que el update no instala, el gate apunta a algo que no está.
  const missing = gateSkillIds().filter((id) => !OPTIONAL.has(id) && !CODE_FLOW_FLOOR.includes(id));
  assert.deepEqual(missing, []);
});

test('las skills de la cadena del gate las puede lanzar el agente: ninguna lleva disable-model-invocation', () => {
  // El agente encadena él solo to-spec -> to-tickets -> implement-spec; una marca obliga al usuario
  // a escribir cada /comando y, peor, el agente se salta el paso (así se perdían los tickets).
  const flagged = gateSkillIds().filter((id) => {
    const file = join(ROOT, 'skills', id, 'SKILL.md');
    if (!existsSync(file)) return false;
    return /^disable-model-invocation:\s*true\s*$/m.test(readFileSync(file, 'utf8').split(/\r?\n---/)[0]);
  });
  assert.deepEqual(flagged, []);
});

// ---------------------------------------------------------------------------------------------------
// Sin superpowers (ADR-002): el gate nombra skills que llegan con el harness, y si una no está lo dice en llano.
// ---------------------------------------------------------------------------------------------------

test('el gate no nombra superpowers y sí las skills que lo sustituyen', () => {
  assert.doesNotMatch(WORKFLOW_GATE_TEXT, /superpowers/i);
  for (const id of ['grilling', 'tdd', 'diagnosing-bugs']) assert.ok(gateSkillIds().includes(id), `el gate no nombra ${id}`);
  assert.match(WORKFLOW_GATE_TEXT, /ejecuta las comprobaciones\s+y ensena su salida/, 'la regla de verificacion en llano');
});

test('CODE_FLOW_FLOOR trae las skills nuevas del gate y la que tdd consulta', () => {
  for (const id of ['grilling', 'grill-me', 'tdd', 'diagnosing-bugs', 'codebase-design']) {
    assert.ok(CODE_FLOW_FLOOR.includes(id), `${id} falta en CODE_FLOW_FLOOR`);
  }
});

test('con tdd, diagnosing-bugs y grilling instaladas el gate las nombra', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-new-'));
  for (const id of ['tdd', 'diagnosing-bugs', 'grilling']) skill(root, id, false);
  const out = runGate(root);
  for (const id of ['tdd', 'diagnosing-bugs', 'grilling']) assert.ok(out.includes(`\`${id}\``), `falta ${id}`);
  assert.doesNotMatch(out, /test que falla/);
});

test('sin tdd instalada el gate no la nombra y da la regla en llano', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-no-tdd-'));
  for (const id of ['diagnosing-bugs', 'grilling']) skill(root, id, false);
  const out = runGate(root);
  assert.ok(!out.includes('`tdd`'), 'nombra una skill que no esta');
  assert.match(out, /escribe primero el test que falla/);
  assert.ok(out.includes('`diagnosing-bugs`'), 'las que si estan se siguen nombrando');
});

test('sin diagnosing-bugs instalada el gate no la nombra y da la regla en llano', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-no-diag-'));
  for (const id of ['tdd', 'grilling']) skill(root, id, false);
  const out = runGate(root);
  assert.ok(!out.includes('`diagnosing-bugs`'));
  assert.match(out, /reproduce el fallo con un comando antes de tocar nada/);
  assert.ok(out.includes('`tdd`'));
});

test('sin ninguna de las tres, el gate no nombra ninguna skill ausente y conserva el resto de la cadena', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-bare-'));
  const out = runGate(root);
  for (const id of ['tdd', 'diagnosing-bugs']) assert.ok(!out.includes(`\`${id}\``), `nombra ${id} sin tenerla`);
  assert.match(out, /escribe primero el test que falla/);
  assert.match(out, /reproduce el fallo con un comando antes de tocar nada/);
  assert.match(out, /ejecuta las comprobaciones/);
  for (const id of ['implement', 'to-spec', 'code-review']) assert.ok(out.includes(`\`${id}\``), `${id} desaparecio`);
});

test('la skill se busca tambien a nivel usuario, no solo en el proyecto', () => {
  const root = mkdtempSync(join(tmpdir(), 'agent-harness-gate-user-'));
  const home = mkdtempSync(join(tmpdir(), 'agent-harness-gate-home-'));
  skill(home, 'tdd', false);
  const env = { ...process.env, HOME: home, USERPROFILE: home, AGENT_HARNESS_HOOK_MARKER_DIR: join(root, '.markers') };
  const r = spawnSync('node', [GATE, root], { encoding: 'utf8', env });
  assert.equal(r.status, 0);
  assert.ok(r.stdout.includes('`tdd`'));
});
