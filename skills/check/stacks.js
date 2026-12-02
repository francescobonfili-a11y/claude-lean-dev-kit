/**
 * Rilevamento dello stack, condiviso da permissions.js e claude-md.js.
 * Monorepo: oltre alla radice si guardano le sottocartelle di primo livello (frontend/, backend/...).
 */
const fs = require('fs');
const path = require('path');

const SKIP = new Set(['node_modules', 'dist', 'build', 'target', 'vendor', 'storage', 'docs']);

// detect: come riconoscere lo stack. deny: percorsi rumorosi. ask: lockfile (opzionali).
const STACKS = {
  node:   { detect: (has) => has('package.json'), deny: ['node_modules/**', 'dist/**', 'build/**', '.next/**', '.nuxt/**'], ask: ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'] },
  python: { detect: (has) => has('pyproject.toml') || has('requirements.txt') || has('setup.py') || has('.venv') || has('venv'), deny: ['.venv/**', 'venv/**', '**/__pycache__/**', '.pytest_cache/**'], ask: ['poetry.lock', 'uv.lock', 'Pipfile.lock'] },
  dotnet: { detect: (has, hasExt) => hasExt('.sln') || hasExt('.csproj'), deny: ['**/bin/**', '**/obj/**'], ask: ['**/packages.lock.json'] },
  rust:   { detect: (has) => has('Cargo.toml'), deny: ['target/**'], ask: ['Cargo.lock'] },
  go:     { detect: (has) => has('go.mod'), deny: ['vendor/**'], ask: ['go.sum'] },
  java:   { detect: (has) => has('pom.xml') || has('build.gradle') || has('build.gradle.kts'), deny: ['target/**', 'build/**', '.gradle/**'], ask: [] },
  php:    { detect: (has) => has('composer.json'), deny: ['vendor/**'], ask: ['composer.lock'] },
  unity:  { detect: (has) => has('Assets') && has('ProjectSettings'), deny: ['Library/**', 'Temp/**', 'Logs/**', '**/obj/**'], ask: [] },
};

const listDir = dir => { try { return fs.readdirSync(dir); } catch { return []; } };

/** @returns {{stack: string, loc: string}[]} uno per ogni stack trovato nella radice ('') o in una sottocartella. */
function detectStacks(proj) {
  const entries = fs.readdirSync(proj, { withFileTypes: true });
  const locations = [''].concat(entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && !SKIP.has(e.name)).map(e => e.name));
  const found = [];
  for (const loc of locations) {
    const names = listDir(path.join(proj, loc));
    const has = n => names.includes(n);
    const hasExt = ext => names.some(e => e.endsWith(ext));
    for (const k of Object.keys(STACKS)) if (STACKS[k].detect(has, hasExt)) found.push({ stack: k, loc });
  }
  return found;
}

module.exports = { STACKS, detectStacks };
