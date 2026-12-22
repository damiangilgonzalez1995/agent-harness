import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// #68 ticket 07 — dos punteros, ninguna regla nueva: `init` ofrece `overview start` al terminar la
// instalación y `orient` puede proponer el siguiente hito `due` del roadmap. Ni uno ni otro duplican
// lo que ya hace `overview`.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(ROOT, 'skills', ...p), 'utf8');
const section = (doc, from, to) => doc.slice(doc.indexOf(from), to ? doc.indexOf(to, doc.indexOf(from)) : undefined);

test('init: al terminar la instalación ofrece overview start con una pregunta y no lo lanza solo', () => {
  const doc = read('init', 'SKILL.md');
  const handoff = section(doc, '### Phase 5', '## Project grounding');
  assert.match(handoff, /overview start/);
  assert.match(handoff, /¿Te hago las preguntas de arranque y el roadmap\?/);
  assert.match(handoff, /offer/i);
  assert.match(handoff, /do not (?:launch|run|start)[^.]*yourself|never (?:launch|run|start)[^.]*yourself|not launch it/i);
  // La pregunta va después de montar el esqueleto, no antes.
  assert.ok(handoff.indexOf('overview start') > handoff.indexOf('invoke `harness` yourself'));
});

test('init no hace preguntas de producto ni copia el banco de overview', () => {
  const doc = read('init', 'SKILL.md');
  assert.match(doc, /overview` owns|`overview` owns|owns (?:that|the) (?:question )?bank/i);
  for (const id of ['screens-inventory', 'flow-forms', 'integrations', 'multitenant', 'visibility']) {
    assert.ok(!doc.includes(`\`${id}\``), `init no menciona ${id}`);
  }
});

test('init: la eval de «acabo de instalar, ¿y ahora qué?» pide ofrecer overview start', () => {
  const cases = read('init', 'evals', 'cases.yaml');
  const capability = cases.slice(cases.indexOf('capability:'));
  const at = capability.search(/acabo de instalar[^\n]*y ahora qu[eé]/i);
  assert.ok(at >= 0, 'escenario «acabo de instalar, ¿y ahora qué?»');
  const block = capability.slice(at, at + 900);
  assert.match(block, /overview start/);
  assert.match(block, /roadmap/);
  assert.match(block, /question|pregunta/i);
});

test('orient: propone el primer hito due de state.json como siguiente paso, en solo lectura', () => {
  const doc = read('orient', 'SKILL.md');
  const part = section(doc, '## The roadmap as the next step', '## See Also');
  assert.ok(part.length > 200, 'orient tiene su apartado del roadmap');
  assert.match(part, /\.agent-harness\/overview\/state\.json/);
  assert.match(part, /roadmap/);
  assert.match(part, /`due`/);
  assert.match(part, /first/i);
  assert.match(part, /➡️/);
  assert.match(part, /read-only|only read|never write/i);
  assert.match(part, /overview\.json/);
  // Sin estado, se comporta como hoy.
  assert.match(part, /(?:no|without|absent)[^.]*state\.json[^.]*(?:behave|as before|as today|say nothing|nothing)/i);
});

test('orient: no es una skill nueva ni cambia la brújula; solo suma un puntero corto', () => {
  const doc = read('orient', 'SKILL.md');
  assert.ok(doc.includes('## The roadmap as the next step'), 'el apartado existe');
  const part = section(doc, '## The roadmap as the next step', '## See Also');
  assert.ok(Buffer.byteLength(part, 'utf8') < 1200, `el apartado es corto (${Buffer.byteLength(part, 'utf8')} bytes)`);
  assert.match(doc, /^name: orient$/m);
  assert.match(doc, /## The brújula block/);
});

test('orient: evals con un state.json de ejemplo (redesign due) y sin él', () => {
  const cases = read('orient', 'evals', 'cases.yaml');
  const capability = cases.slice(cases.indexOf('capability:'));
  const withState = capability.search(/state\.json[^\n]*redesign|redesign[^\n]*state\.json/i);
  assert.ok(withState >= 0, 'escenario con state.json y redesign due');
  const block = capability.slice(withState, withState + 1000);
  assert.match(block, /redesign/);
  assert.match(block, /due/);
  assert.match(block, /➡️|next step|siguiente/i);
  const without = capability.search(/(?:no|without|there is no) `?\.agent-harness\/overview\/state\.json/i);
  assert.ok(without >= 0, 'escenario sin state.json');
  assert.match(capability.slice(without, without + 700), /(?:does not|never|no) mention[^\n]*roadmap|roadmap[^\n]*(?:not mentioned|never mentioned|absent)/i);
});
