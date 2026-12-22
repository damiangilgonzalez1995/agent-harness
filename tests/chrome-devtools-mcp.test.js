import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyInstall } from '../scripts/install-apply.js';

// Chrome DevTools MCP (issue #66): el harness imprime el comando, no escribe la conexión. Conectar un
// MCP es consentimiento individual (decisión del 2026-11-18, la misma de Context7 e Inspo).
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function filesUnder(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) filesUnder(p, out); else out.push(p);
  }
  return out;
}

test('tras instalar, ni .mcp.json ni el ~/.claude.json de esta máquina llevan chrome-devtools', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agent-harness-devtools-proj-'));
  const home = mkdtempSync(join(tmpdir(), 'agent-harness-devtools-home-'));
  await applyInstall({ skillIds: ['orient', 'suggest', 'revision-interfaz'], target: 'claude', cwd, home });
  for (const file of [join(cwd, '.mcp.json'), join(home, '.claude.json')]) {
    if (existsSync(file)) assert.doesNotMatch(readFileSync(file, 'utf8'), /chrome-devtools/, file);
  }
  // Ni en ningún JSON de configuración que el instalador haya escrito en el proyecto (settings, .agent-harness.json…).
  // Los .mjs de .agent-harness/ sí lo nombran: es el hook que imprime el comando.
  const configs = filesUnder(cwd).filter((f) => f.endsWith('.json') && !f.includes(`${join('.agent-harness', 'skills')}`) && !f.includes(`${join('.claude', 'skills')}`));
  const hits = configs.filter((f) => /chrome-devtools/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits.map((f) => f.slice(cwd.length)), [], 'el instalador no escribe la conexión en ningún fichero de configuración');
});

test('ningún script del harness escribe el MCP: solo session-start lo nombra, para imprimir el comando', () => {
  const writers = [];
  for (const dir of ['scripts', 'targets']) {
    for (const file of filesUnder(join(ROOT, dir))) {
      if (!/\.(js|mjs)$/.test(file)) continue;
      const text = readFileSync(file, 'utf8');
      if (/chrome-devtools/.test(text) && /(writeFileSync|appendFileSync)\([^)]*(\.mcp\.json|\.claude\.json)/.test(text)) writers.push(file.slice(ROOT.length));
    }
  }
  assert.deepEqual(writers, []);
});

test('THIRD_PARTY_NOTICES lo nombra como no distribuido aquí, con repo y licencia', () => {
  const notices = readFileSync(join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.match(notices, /Chrome DevTools MCP/);
  assert.ok(notices.includes('github.com/ChromeDevTools/chrome-devtools-mcp'));
  assert.ok(notices.includes('BSD-3-Clause'));
});
