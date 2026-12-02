const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const script = path.join(__dirname, '..', 'skills', 'check', 'claude-md.js');
const run = (dir, ...a) => spawnSync('node', [script, dir, ...a], { encoding: 'utf-8' });
const mk = files => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cmd-'));
  for (const [f, c] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true });
    fs.writeFileSync(path.join(d, f), c);
  }
  return d;
};

test('claude-md: anteprima con stack e comandi, senza scrivere', () => {
  const d = mk({
    'package.json': JSON.stringify({ name: 'app-x', description: 'Gestionale ordini', scripts: { dev: 'vite', test: 'vitest', postinstall: 'x' } }),
    'pnpm-lock.yaml': '',
    'api/composer.json': JSON.stringify({ scripts: { test: 'phpunit' } }),
    'api/artisan': '',
  });
  const out = run(d).stdout;
  assert.match(out, /# app-x/);
  assert.match(out, /Gestionale ordini/);
  assert.match(out, /node \(radice\)/);
  assert.match(out, /php \(api\/\)/);
  assert.match(out, /`pnpm run dev`/);
  assert.match(out, /`pnpm run test`/);
  assert.doesNotMatch(out, /postinstall/);
  assert.match(out, /`php artisan test`.*api\//);
  assert.match(out, /docs\/moduli/);
  assert.ok(!fs.existsSync(path.join(d, 'CLAUDE.md')));
});

test('claude-md: --apply scrive una bozza sotto i limiti', () => {
  const d = mk({ 'pyproject.toml': '[tool.pytest.ini_options]\n' });
  run(d, '--apply');
  const t = fs.readFileSync(path.join(d, 'CLAUDE.md'), 'utf-8');
  assert.match(t, /`pytest`/);
  assert.match(t, /TODO/);
  assert.ok(t.split('\n').length <= 120 && Buffer.byteLength(t) <= 5120);
});

test('claude-md: non tocca mai un CLAUDE.md esistente', () => {
  for (const f of ['CLAUDE.md', '.claude/CLAUDE.md']) {
    const d = mk({ [f]: 'mio contenuto', 'package.json': '{}' });
    assert.match(run(d, '--apply').stdout, /gia' presente/);
    assert.strictEqual(fs.readFileSync(path.join(d, f), 'utf-8'), 'mio contenuto');
    if (f !== 'CLAUDE.md') assert.ok(!fs.existsSync(path.join(d, 'CLAUDE.md')));
  }
});
