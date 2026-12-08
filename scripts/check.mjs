import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

function collectFiles(directory, extension) {
  const files = [];
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) files.push(...collectFiles(path, extension));
    else if (entry.endsWith(extension)) files.push(path);
  }
  return files;
}

const javascriptFiles = [
  ...collectFiles(join(root, 'src'), '.js'),
  ...collectFiles(join(root, 'scripts'), '.mjs'),
  ...collectFiles(join(root, 'test'), '.js')
];

let failed = false;
for (const file of javascriptFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write(result.stderr || `Syntax check failed: ${file}\n`);
  }
}

for (const file of [join(root, 'manifest.json'), join(root, 'package.json')]) {
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    failed = true;
    process.stderr.write(`${file}: ${error.message}\n`);
  }
}

if (failed) process.exit(1);
process.stdout.write(`Checked ${javascriptFiles.length} JavaScript files and JSON manifests.\n`);
