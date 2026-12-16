import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Issue #42. `claude-project-setup` was installed for every student (profiles core/ui/full) but its
// only content is a private Notion page of the author, fetched by id. Students have no access, so
// the skill failed at the start of every project. A skill that reads a private Notion page may live
// in the catalog for its owner, never in a default profile.
const SKILLS = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills');
const PRIVATE_FETCH = /notion-fetch[\s\S]{0,200}?\b[0-9a-f]{32}\b/i;

test('no skill in a default profile depends on a private Notion page', () => {
  const offenders = [];
  for (const id of readdirSync(SKILLS)) {
    const file = join(SKILLS, id, 'SKILL.md');
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || '';
    const profiles = fm.match(/^profiles:\s*\[(.*)\]/m)?.[1].trim();
    if (profiles && PRIVATE_FETCH.test(text)) offenders.push(id);
  }
  assert.deepEqual(offenders, []);
});
