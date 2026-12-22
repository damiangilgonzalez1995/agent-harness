import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadExternalCatalog, validateExternalCatalog, shortCommit } from '../scripts/lib/external-catalog.js';
import { DOMAINS } from '../scripts/lib/domains.js';
import { loadManifest } from '../scripts/lib/manifest.js';
import { profileInstallIds } from '../scripts/lib/default-skill-floor.js';

// Las skills de terceros que lista el issue #66 y que entran con el mecanismo de ADR-001. Ninguna
// copia su código: viven en external/skills.json (repo + commit + hashes) y se bajan al instalar.
// Este fichero no toca la red: lee el catálogo que viaja en el paquete.
//
// Decisión del dueño (2026-12-21): entran todas, también humanizer y ego-browser, y van en los
// perfiles de su dominio. `full` ya las trae todas (skillsForProfile('full') es el catálogo entero),
// así que aquí se vigila `ui` y, para humanizer, `core`.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED = {
  'gemini-frontend-design': {
    repo: 'google-gemini/demolab', path: 'skills/gemini-frontend-design', license: 'Apache-2.0',
    profiles: ['ui'], notProfiles: ['minimal', 'core'], domain: 'Motion & interface craft', needsNot: true,
  },
  'modern-web-guidance': {
    repo: 'GoogleChrome/modern-web-guidance', path: 'skills/modern-web-guidance', license: 'Apache-2.0',
    profiles: ['ui'], notProfiles: ['minimal', 'core'], domain: 'Motion & interface craft', needsNot: true,
  },
  'stitch-extract-design-md': {
    repo: 'google-labs-code/stitch-skills', path: 'plugins/stitch-design/skills/extract-design-md', license: 'Apache-2.0',
    profiles: ['ui'], notProfiles: ['minimal', 'core'], domain: 'Motion & interface craft', needsNot: true,
  },
  humanizer: {
    repo: 'blader/humanizer', path: 'skills/humanizer', license: 'MIT',
    profiles: ['core', 'ui'], notProfiles: ['minimal'], domain: 'Core & control plane', needsNot: true,
  },
  'ego-browser': {
    repo: 'citrolabs/ego-lite', path: 'skills/ego-browser', license: 'MIT',
    profiles: ['ui'], notProfiles: ['minimal', 'core'], domain: 'Ship & operate — quality & security', needsNot: false,
  },
};

const catalog = loadExternalCatalog();
const byId = new Map(catalog.map((e) => [e.id, e]));

test('las cinco skills de terceros del issue #66 están fijadas a un SHA completo, con su licencia y su SKILL.md', () => {
  for (const [id, want] of Object.entries(EXPECTED)) {
    const e = byId.get(id);
    assert.ok(e, `${id} falta en external/skills.json`);
    assert.equal(e.repo, want.repo, `${id}: repo`);
    assert.equal(e.path, want.path, `${id}: path`);
    assert.equal(e.license, want.license, `${id}: licencia`);
    assert.match(e.commit, /^[0-9a-f]{40}$/, `${id}: SHA completo, nunca rama ni tag`);
    assert.ok(e.files.some((f) => f.path === 'SKILL.md'), `${id}: SKILL.md`);
    for (const f of e.files) assert.match(f.sha256, /^[0-9a-f]{64}$/, `${id}/${f.path}: sha256`);
  }
});

test('el catálogo con ellas sigue siendo válido contra el esquema y contra skills/', () => {
  const skillIds = [...catalog.map((e) => e.id)].filter((id) => existsSync(join(ROOT, 'skills', id)));
  assert.deepEqual(skillIds, [], 'ningún id externo tiene carpeta en skills/: una skill es propia o externa');
  assert.deepEqual(validateExternalCatalog(catalog, { skillIds: [] }), []);
});

test('la descripción es nuestra, corta, y separa cada skill de las que ya hay', () => {
  for (const [id, want] of Object.entries(EXPECTED)) {
    const { description } = byId.get(id);
    assert.ok(description.length <= 350, `${id}: ${description.length} caracteres (máximo 350)`);
    if (want.needsNot) assert.match(description, /NOT /, `${id}: dice qué NO es, para que el enrutador no la confunda con otra`);
  }
});

test('modern-web-guidance no pina su corpus: la skill lo sirve por npx y son más de 200 ficheros', () => {
  const e = byId.get('modern-web-guidance');
  assert.ok(e.exclude?.includes('guides'), 'exclude: guides');
  assert.ok(e.files.length <= 5, `solo la skill, no el corpus (${e.files.length} ficheros)`);
  assert.ok(e.files.every((f) => !f.path.startsWith('guides/')));
});

test('ninguna lleva los tests ni los logos de su repo: solo lo que la skill usa', () => {
  const stitch = byId.get('stitch-extract-design-md');
  assert.ok(stitch.files.every((f) => !f.path.startsWith('tests/')), 'stitch: sin tests/');
  const ego = byId.get('ego-browser');
  assert.ok(ego.files.every((f) => !f.path.startsWith('assets/') && !f.path.startsWith('agents/')), 'ego-browser: sin assets/ ni agents/');
  assert.ok(ego.files.some((f) => f.path.startsWith('scripts/install')), 'ego-browser: sus install.* siguen, la skill los nombra');
});

test('cada una está en el dominio que toca y solo en uno', () => {
  for (const [id, want] of Object.entries(EXPECTED)) {
    const where = DOMAINS.filter((d) => d.ids.includes(id)).map((d) => d.title);
    assert.deepEqual(where, [want.domain], `${id}`);
  }
});

test('el manifest las trae como externas, con su procedencia, y en los perfiles de su dominio', () => {
  const manifest = loadManifest();
  for (const [id, want] of Object.entries(EXPECTED)) {
    const s = manifest.skills.find((x) => x.id === id);
    assert.ok(s, `${id} no está en manifest.json (¿falta npm run manifest?)`);
    assert.equal(s.source, 'external');
    assert.equal(s.upstream, `${want.repo}@${shortCommit(byId.get(id).commit)}`);
    assert.equal(s.license, want.license);
    for (const p of want.profiles) assert.ok((s.profiles || []).includes(p), `${id} tiene que estar en el perfil ${p}`);
    for (const p of want.notProfiles) assert.ok(!(s.profiles || []).includes(p), `${id} no va en el perfil ${p}`);
  }
});

test('agent-harness install --profile: ui y full las descargan; minimal no; core solo humanizer', () => {
  const manifest = loadManifest();
  const ids = Object.keys(EXPECTED);
  for (const profile of ['ui', 'full']) {
    const got = profileInstallIds(manifest, profile);
    for (const id of ids) assert.ok(got.includes(id), `${profile} trae ${id}`);
  }
  const core = profileInstallIds(manifest, 'core');
  assert.deepEqual(ids.filter((id) => core.includes(id)), ['humanizer']);
  const minimal = profileInstallIds(manifest, 'minimal');
  assert.deepEqual(ids.filter((id) => minimal.includes(id)), []);
});

test('THIRD_PARTY_NOTICES las lista como «Not distributed here», con repo y licencia', () => {
  const notices = readFileSync(join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  for (const [id, want] of Object.entries(EXPECTED)) {
    assert.ok(notices.includes(`\`${id}\``), `${id} no aparece en THIRD_PARTY_NOTICES.md`);
    assert.ok(notices.includes(`github.com/${want.repo}`), `${id}: falta el repo ${want.repo}`);
    assert.ok(notices.includes(want.license), `${id}: falta la licencia ${want.license}`);
  }
  assert.match(notices, /Not distributed here/);
});

test('docs/catalogo.md las marca como externas, con repo@commit corto y licencia', () => {
  const doc = readFileSync(join(ROOT, 'docs', 'catalogo.md'), 'utf8');
  for (const [id, want] of Object.entries(EXPECTED)) {
    const line = doc.split('\n').find((l) => l.includes(`**${id}**`) || l.includes(`\`${id}\``) || l.includes(`[${id}]`));
    assert.ok(line, `${id} no aparece en docs/catalogo.md`);
    assert.ok(line.includes(`${want.repo}@${shortCommit(byId.get(id).commit)}`), `${id}: falta la marca repo@commit`);
    assert.ok(line.includes(want.license), `${id}: falta la licencia`);
    assert.match(line, /externa/);
  }
});
