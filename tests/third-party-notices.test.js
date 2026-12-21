import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// La licencia MIT pide conservar el aviso de copyright en las copias y en las partes sustanciales. Varias
// skills del flujo son adaptaciones (traducidas y retocadas) de mattpocock/skills y no figuraban en
// THIRD_PARTY_NOTICES.md (#78). Este test impide que una skill adaptada llegue sin su aviso.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NOTICES = readFileSync(join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8');
const SKILLS = join(ROOT, 'skills');

// El inventario de lo que parte de mattpocock/skills@6634aff (2026-12-19), comprobado una a una contra su
// original (misma estructura y mismas frases, traducidas o retocadas). Una skill nueva que se adapte de
// allí entra en esta lista y en el aviso; sin lo segundo, este test falla.
const ADAPTED_FROM_MATTPOCOCK = [
  'code-review', 'domain-modeling', 'grill-me', 'grill-with-docs', 'grilling', 'handoff', 'implement', 'implement-spec',
  'pr', 'prototype', 'research', 'retro', 'teach', 'to-questionnaire', 'to-spec', 'to-tickets', 'wait-what', 'wayfinder',
  'writing-for-agents',
];
const UPSTREAM = 'mattpocock/skills (MIT)';

const frontmatterOf = (id) => /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(join(SKILLS, id, 'SKILL.md'), 'utf8'))?.[1] ?? '';
const declaredUpstream = (id) => /^upstream:\s*"?([^"\r\n]+?)"?\s*$/m.exec(frontmatterOf(id))?.[1] ?? null;
const skillIds = () => readdirSync(SKILLS, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(SKILLS, d.name, 'SKILL.md'))).map((d) => d.name);

// El bloque de las adaptadas: de su encabezado al siguiente `## `.
function adaptedBlock() {
  const start = NOTICES.search(/^## mattpocock\/skills \(MIT\) — adapted skills/m);
  assert.ok(start >= 0, 'THIRD_PARTY_NOTICES.md no tiene el bloque «mattpocock/skills (MIT) — adapted skills»');
  const rest = NOTICES.slice(start + 3);
  const end = rest.search(/^## /m);
  return rest.slice(0, end < 0 ? undefined : end);
}

test('cada skill adaptada de mattpocock/skills declara su procedencia en el frontmatter', () => {
  const wrong = ADAPTED_FROM_MATTPOCOCK.filter((id) => !existsSync(join(SKILLS, id, 'SKILL.md')) || declaredUpstream(id) !== UPSTREAM);
  assert.deepEqual(wrong, [], `sin upstream: "${UPSTREAM}" en el frontmatter`);
});

test('cada skill adaptada de mattpocock/skills figura en THIRD_PARTY_NOTICES.md', () => {
  const block = adaptedBlock();
  const missing = ADAPTED_FROM_MATTPOCOCK.filter((id) => !block.includes(`\`${id}\``));
  assert.deepEqual(missing, []);
});

test('el aviso lleva el copyright de Matt Pocock y el texto MIT íntegro', () => {
  const block = adaptedBlock();
  assert.match(block, /Copyright \(c\) 2026 Matt Pocock/);
  assert.match(block, /Permission is hereby granted, free of charge/);
  assert.match(block, /The above copyright notice and this permission notice shall be included in all\s+copies or substantial portions of the Software\./);
  assert.match(block, /THE SOFTWARE IS PROVIDED "AS IS"/);
  assert.match(block, /https:\/\/github\.com\/mattpocock\/skills/);
});

test('cualquier skill con upstream: en el frontmatter nombra a su autor en THIRD_PARTY_NOTICES.md', () => {
  const missing = skillIds().flatMap((id) => {
    const up = declaredUpstream(id);
    if (!up) return [];
    const repo = up.replace(/\s*\(.*\)\s*$/, '').trim();
    return NOTICES.includes(repo) ? [] : [`${id} → ${repo}`];
  });
  assert.deepEqual(missing, []);
});

test('una skill que cita mattpocock/skills como origen en su frontmatter tiene que estar en el inventario', () => {
  const unknown = skillIds().filter((id) => /mattpocock/i.test(declaredUpstream(id) ?? '') && !ADAPTED_FROM_MATTPOCOCK.includes(id));
  assert.deepEqual(unknown, [], 'añádela a ADAPTED_FROM_MATTPOCOCK y al aviso');
});
