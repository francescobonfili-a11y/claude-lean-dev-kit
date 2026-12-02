const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// /plugin marketplace update reinstalla solo se la versione cambia: ogni modifica ai file
// distribuiti deve aumentarla, altrimenti le postazioni restano sulla vecchia versione.
const root = path.join(__dirname, '..');
const PJ = '.claude-plugin/plugin.json';
const SHIPPED = ['hooks', 'skills', 'templates'];
const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf-8' });

test('version: aumentata dopo ogni modifica ai file distribuiti', t => {
  if (git('rev-parse', 'HEAD').status !== 0) return t.skip('fuori da un repo git');
  const cur = JSON.parse(fs.readFileSync(path.join(root, PJ), 'utf-8')).version;
  const head = git('show', `HEAD:${PJ}`);
  if (head.status === 0 && JSON.parse(head.stdout).version !== cur) return; // aumento in corso
  const base = git('log', '-1', '--format=%H', '-G"version"', '--', PJ).stdout.trim();
  if (!base) return t.skip('nessuna versione nella storia');
  const changed = git('diff', '--name-only', base, '--', ...SHIPPED).stdout.trim();
  assert.strictEqual(changed, '', `file distribuiti cambiati dopo la versione ${cur}: aumenta "version" in ${PJ}\n${changed}`);
});
