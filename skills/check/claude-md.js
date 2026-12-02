#!/usr/bin/env node
/**
 * lean-dev-kit check, CLAUDE.md minimo: se il progetto non ne ha uno, prepara una bozza dai dati
 * certi (nome, descrizione, stack, comandi dai manifest) con TODO per cio' che va letto nel codice.
 * Non sovrascrive mai un CLAUDE.md esistente. Senza --apply mostra solo la bozza.
 * Uso: node claude-md.js [cartella-progetto] [--apply]
 */
const fs = require('fs');
const path = require('path');
const { detectStacks } = require('./stacks');

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const proj = path.resolve(args.find(a => !a.startsWith('--')) || process.env.CLAUDE_PROJECT_DIR || process.cwd());
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf-8')); } catch { return null; } };
const readTxt = f => { try { return fs.readFileSync(f, 'utf-8'); } catch { return ''; } };
const exists = (...p) => fs.existsSync(path.join(proj, ...p));

const existing = ['CLAUDE.md', path.join('.claude', 'CLAUDE.md')].find(f => exists(f));
if (existing) {
  console.log(`${existing} gia' presente: nessuna bozza. Se e' pesante, comprimilo (passo CLAUDE.md di /lean-dev-kit:check).`);
  process.exit(0);
}

let found = [];
try { found = detectStacks(proj); } catch { console.error(`Cartella non leggibile: ${proj}`); process.exit(1); }

// Comandi utili da manifest: solo quelli quotidiani, mai hook di installazione.
const NPM_SCRIPTS = ['dev', 'start', 'build', 'test', 'lint', 'typecheck'];
const commands = [];
const where = loc => (loc ? ` (in ${loc}/)` : '');
for (const { stack, loc } of found) {
  if (stack === 'node') {
    const pkg = readJson(path.join(proj, loc, 'package.json')) || {};
    const pm = exists(loc, 'pnpm-lock.yaml') ? 'pnpm' : exists(loc, 'yarn.lock') ? 'yarn' : 'npm';
    for (const s of NPM_SCRIPTS) if (pkg.scripts && pkg.scripts[s]) commands.push(`\`${pm} run ${s}\`${where(loc)}`);
  } else if (stack === 'php') {
    if (exists(loc, 'artisan')) commands.push(`\`php artisan serve\`${where(loc)}`, `\`php artisan test\`${where(loc)}`);
    const comp = readJson(path.join(proj, loc, 'composer.json')) || {};
    for (const s of ['test', 'lint']) if (comp.scripts && comp.scripts[s] && !exists(loc, 'artisan')) commands.push(`\`composer ${s}\`${where(loc)}`);
  } else if (stack === 'python') {
    if (/pytest/.test(readTxt(path.join(proj, loc, 'pyproject.toml')) + readTxt(path.join(proj, loc, 'requirements.txt'))) || exists(loc, 'tests'))
      commands.push(`\`pytest\`${where(loc)}`);
  } else if (stack === 'rust') commands.push(`\`cargo build\`${where(loc)}`, `\`cargo test\`${where(loc)}`);
  else if (stack === 'go') commands.push(`\`go test ./...\`${where(loc)}`);
  else if (stack === 'dotnet') commands.push(`\`dotnet build\`${where(loc)}`, `\`dotnet test\`${where(loc)}`);
}

const pkg = readJson(path.join(proj, 'package.json')) || readJson(path.join(proj, 'composer.json')) || {};
const name = (pkg.name && !pkg.name.includes('/') ? pkg.name : '') || path.basename(proj);
const desc = pkg.description || 'TODO: 3-5 righe su cosa fa il progetto e per chi (leggi README e punto di ingresso).';

const draft = [
  `# ${name}`,
  '',
  desc,
  '',
  '## Stack',
  ...(found.length ? found.map(({ stack, loc }) => `- ${stack} (${loc ? loc + '/' : 'radice'})`) : ['- TODO: linguaggi e framework principali']),
  '',
  '## Comandi',
  ...(commands.length ? commands.map(c => `- ${c}`) : ['- TODO: avvio, test, build']),
  '',
  '## Regole critiche',
  '- TODO: una riga per ogni regola "mai/sempre" che si rompe facilmente (dati, deploy, migrazioni).',
  '',
  '## Moduli',
  "Il dettaglio di ogni modulo sta in `docs/moduli/<modulo>.md`: leggilo solo quando lavori su quel modulo.",
  'Nuove conoscenze di un modulo vanno nel suo file, non qui.',
  '',
].join('\n');

if (APPLY) {
  fs.writeFileSync(path.join(proj, 'CLAUDE.md'), draft);
  console.log(`Scritto ${path.join(proj, 'CLAUDE.md')} (${draft.split('\n').length} righe). Completa i TODO.`);
} else {
  console.log(`Nessun CLAUDE.md in ${proj}. Bozza proposta (nessun file scritto):\n\n${draft}\nPer scriverla: aggiungi --apply.`);
}
