import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Un comando que se le da a la persona tiene que funcionar: `npx @damiangilgonzalez1995/harness` (el usuario
// de GitHub) no existe en npm; el paquete es el de package.json.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PKG = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).name;

test('ningún fichero del repo manda a instalar un paquete npm con el nombre de usuario de GitHub', () => {
  assert.equal(PKG, '@damiangilgonzalez/agent-harness');
  let hits = '';
  try {
    hits = execFileSync('git', ['grep', '-n', '-E', '@damiangilgonzalez1995/harness', '--', '.', ':!tests/npm-package-name.test.js'], { cwd: ROOT, encoding: 'utf8' });
  } catch (e) {
    if (e.status !== 1) throw e; // 1 = sin coincidencias
  }
  assert.equal(hits, '', `usa ${PKG}:\n${hits}`);
});
