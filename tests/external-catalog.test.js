import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  loadExternalCatalog, validateExternalCatalog, externalUpstream, shortCommit, EXTERNAL_FILE,
} from '../scripts/lib/external-catalog.js';
import { copyRepo } from './helpers/repo-copy.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHA = 'a'.repeat(40);
const HASH = 'b'.repeat(64);

// Una entrada válida mínima; cada test rompe UNA cosa para que el error señale la regla que se prueba.
const entry = (over = {}) => ({
  id: 'ejemplo-externa',
  repo: 'acme/skills',
  commit: SHA,
  path: 'skills/ejemplo',
  license: 'MIT',
  description: 'Skill de prueba que solo existe en los tests del catálogo externo.',
  tags: ['prueba'],
  files: [{ path: 'SKILL.md', sha256: HASH }],
  ...over,
});

const errorsOf = (entries, skillIds = ['fastapi']) => validateExternalCatalog(entries, { skillIds });

test('una entrada válida no da errores', () => {
  assert.deepEqual(errorsOf([entry()]), []);
});

test('un catálogo vacío es válido', () => {
  assert.deepEqual(errorsOf([]), []);
});

test('el catálogo debe ser una lista', () => {
  assert.ok(errorsOf({ id: 'x' }).length > 0);
});

test('un commit que es una rama o un tag es un error', () => {
  for (const commit of ['main', 'v1.2.3', 'HEAD', 'abc1234', SHA.slice(0, 39), `${SHA}0`, 'A'.repeat(40)]) {
    const errors = errorsOf([entry({ commit })]);
    assert.ok(errors.some((e) => /commit/.test(e)), `commit "${commit}" debería rechazarse: ${errors.join(' | ')}`);
  }
});

test('una entrada sin licencia es un error', () => {
  const { license, ...sinLicencia } = entry();
  assert.ok(errorsOf([sinLicencia]).some((e) => /license/.test(e)));
  assert.ok(errorsOf([entry({ license: '' })]).length > 0, 'licencia vacía tampoco');
});

test('faltan campos obligatorios: cada uno se nombra', () => {
  for (const campo of ['id', 'repo', 'commit', 'path', 'description', 'files']) {
    const e = entry();
    delete e[campo];
    assert.ok(errorsOf([e]).some((m) => m.includes(campo)), `falta ${campo} y no se dice`);
  }
});

test('el repo tiene que ser owner/name', () => {
  for (const repo of ['../..', 'acme/..', './x', 'acme', 'https://github.com/acme/skills', 'acme/skills/extra', 'acme/ skills', '']) {
    assert.ok(errorsOf([entry({ repo })]).some((e) => /repo/.test(e)), `repo "${repo}" debería rechazarse`);
  }
});

test('las rutas de los ficheros no pueden salir de la carpeta de la skill', () => {
  for (const path of ['../x', 'a/../b', '/etc/passwd', 'C:/x', 'C:\\x', 'a\\b', './SKILL.md', 'a//b', '', 'a/']) {
    const errors = errorsOf([entry({ files: [{ path: 'SKILL.md', sha256: HASH }, { path, sha256: HASH }] })]);
    assert.ok(errors.some((e) => /files/.test(e)), `files[].path "${path}" debería rechazarse: ${errors.join(' | ')}`);
  }
});

test('la ruta de la carpeta dentro del repo tampoco puede salir de él', () => {
  for (const path of ['..', '../x', '/abs', 'a\\b', 'a/../b', 'a//b']) {
    assert.ok(errorsOf([entry({ path })]).some((e) => /path/.test(e)), `path "${path}" debería rechazarse`);
  }
});

test('la skill en la raíz del repo se declara con path vacío', () => {
  assert.deepEqual(errorsOf([entry({ path: '' })]), []);
});

test('el sha256 de cada fichero son 64 hex en minúscula', () => {
  for (const sha256 of ['x', 'B'.repeat(64), 'b'.repeat(63), 'b'.repeat(65), '']) {
    const errors = errorsOf([entry({ files: [{ path: 'SKILL.md', sha256 }] })]);
    assert.ok(errors.some((e) => /sha256/.test(e)), `sha256 "${sha256}" debería rechazarse`);
  }
});

test('una skill sin SKILL.md entre sus ficheros no es una skill', () => {
  const errors = errorsOf([entry({ files: [{ path: 'README.md', sha256: HASH }] })]);
  assert.ok(errors.some((e) => /SKILL\.md/.test(e)));
});

test('un id externo que coincide con una carpeta de skills/ es un error', () => {
  const errors = errorsOf([entry({ id: 'fastapi' })], ['fastapi', 'nextjs']);
  assert.ok(errors.some((e) => /fastapi/.test(e) && /skills\//.test(e)), errors.join(' | '));
});

test('dos entradas con el mismo id es un error', () => {
  const errors = errorsOf([entry(), entry({ repo: 'otra/cosa' })]);
  assert.ok(errors.some((e) => /ejemplo-externa/.test(e) && /duplic|repetid/i.test(e)), errors.join(' | '));
});

test('dos ficheros con la misma ruta es un error', () => {
  const errors = errorsOf([entry({ files: [{ path: 'SKILL.md', sha256: HASH }, { path: 'SKILL.md', sha256: HASH }] })]);
  assert.ok(errors.some((e) => /duplic|repetid/i.test(e)), errors.join(' | '));
});

test('el id sigue el mismo patrón que el nombre de una skill', () => {
  for (const id of ['Mayuscula', 'con espacio', '../x', '', 'a/b']) {
    assert.ok(errorsOf([entry({ id })]).length > 0, `id "${id}" debería rechazarse`);
  }
});

test('un campo desconocido es un error: el esquema no deja colar nada', () => {
  assert.ok(errorsOf([entry({ branch: 'main' })]).length > 0);
});

test('profiles solo admite los perfiles que existen', () => {
  assert.deepEqual(errorsOf([entry({ profiles: ['ui', 'full'] })]), []);
  assert.ok(errorsOf([entry({ profiles: ['inventado'] })]).length > 0);
});

test('shortCommit y externalUpstream dan la marca corta que se enseña a la persona', () => {
  assert.equal(shortCommit(SHA), 'aaaaaaa');
  assert.equal(externalUpstream(entry()), 'acme/skills@aaaaaaa');
});

test('el catálogo externo que viaja en el paquete es válido contra las skills reales', () => {
  const skillIds = readdirSync(join(ROOT, 'skills')).filter((d) => existsSync(join(ROOT, 'skills', d, 'SKILL.md')));
  const entries = loadExternalCatalog(EXTERNAL_FILE);
  assert.ok(Array.isArray(entries));
  assert.deepEqual(validateExternalCatalog(entries, { skillIds }), []);
});

test('si el fichero no existe, el catálogo externo es una lista vacía', () => {
  assert.deepEqual(loadExternalCatalog(join(tmpdir(), 'no-existe-agent-harness', 'skills.json')), []);
});

test('el paquete npm lleva external/', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.files.includes('external'), 'package.json#files tiene que incluir "external"');
});

// `npm run validate` es lo que corre prepublishOnly: si no mira el catálogo externo, una entrada rota
// llega a npm. Se prueba como programa principal sobre una copia, igual que build-manifest-cli.test.js,
// para no tocar el external/skills.json real que leen otros tests en paralelo.
test('npm run validate falla con una entrada mala y pasa con una buena', () => {
  const tmpRoot = copyRepo('agent-harness-external-validate-');
  try {
    const script = join(tmpRoot, 'scripts', 'build-manifest.js');
    const run = () => spawnSync(process.execPath, [script, '--validate'], { cwd: tmpRoot, encoding: 'utf8' });
    const target = join(tmpRoot, 'external', 'skills.json');

    writeFileSync(target, JSON.stringify([entry({ commit: 'main' })], null, 2));
    const malo = run();
    assert.equal(malo.status, 1, `una entrada con commit "main" tiene que tumbar validate\n${malo.stdout}${malo.stderr}`);
    assert.match(malo.stderr, /ejemplo-externa/);

    writeFileSync(target, JSON.stringify([entry()], null, 2));
    const bueno = run();
    assert.equal(bueno.status, 0, `una entrada válida no tiene que tumbarlo\n${bueno.stdout}${bueno.stderr}`);
    assert.match(bueno.stdout, /external catalog OK/);
  } finally {
    rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('el catálogo rechaza ficheros que solo cambian en mayúsculas (chocan en Windows y macOS)', () => {
  const errs = errorsOf([entry({ files: [{ path: 'SKILL.md', sha256: HASH }, { path: 'skill.md', sha256: HASH }] })]);
  assert.ok(errs.some((e) => /repetido/.test(e)), errs.join('\n'));
});

test('exclude admite rutas relativas a la carpeta de la skill y rechaza las raras', () => {
  assert.deepEqual(errorsOf([entry({ exclude: ['guides', 'tests/unit'] })]), []);
  for (const bad of ['../x', '/guides', 'a\\b', 'a//b', '', 'a:b']) {
    assert.ok(errorsOf([entry({ exclude: [bad] })]).some((e) => /exclude/.test(e)), `exclude "${bad}" debería rechazarse`);
  }
});
