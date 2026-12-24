import { readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const prettier = join(dirname(require.resolve('prettier/package.json')), 'bin/prettier.cjs');

// Enumerate paths explicitly: glob scans can skip OneDrive reparse-point files.
const sourceFiles = (directory) =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css|mjs)$/.test(name) ? [relative(root, path)] : [];
  });

const files = [
  ...sourceFiles(join(root, 'src')),
  ...sourceFiles(join(root, 'tools')),
  ...sourceFiles(join(root, 'tests')),
  ...readdirSync(root).filter((name) => /\.(ts|js|json|html)$/.test(name)),
];

const mode = process.argv.includes('--check') ? '--check' : '--write';
const result = spawnSync(process.execPath, [prettier, mode, ...new Set(files)], {
  cwd: root,
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
