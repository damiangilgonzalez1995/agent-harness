import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Issues #44 and #63. Skills ship to every student's project, but two of them still named the
// project they were written in: `wayfinder` said the tracker lived in the `symplia-tech` org, and
// `code-review` pointed at `docs/CARTA-MAGNA.md`. A student then asked about an organization that
// is not theirs. Names that only make sense in the author's own projects must never ship.
const HERE = dirname(fileURLToPath(import.meta.url));
const SKILLS = join(HERE, '..', 'skills');
const LEAKS = [/symplia/i, /CARTA-MAGNA/];

function* mdFiles(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* mdFiles(p);
    else if (name.endsWith('.md')) yield p;
  }
}

test('no shipped skill names a project of the author', () => {
  const hits = [];
  for (const file of mdFiles(SKILLS)) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (LEAKS.some((re) => re.test(line))) hits.push(`${relative(SKILLS, file)}:${i + 1}`);
    });
  }
  assert.deepEqual(hits, []);
});
