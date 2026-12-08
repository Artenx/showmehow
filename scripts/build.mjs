import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = join(root, 'dist');
const manifestPath = join(root, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

if (manifest.manifest_version !== 3) throw new Error('Manifest V3 is required.');
if (!manifest.background?.service_worker) throw new Error('A background service worker is required.');
if (!manifest.action?.default_popup) throw new Error('A popup entry is required.');
if (!manifest.content_scripts?.length) throw new Error('At least one content script is required.');

const referencedFiles = [
  manifest.background.service_worker,
  manifest.action.default_popup,
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action.default_icon || {}),
  ...manifest.content_scripts.flatMap((entry) => entry.js || []),
  ...(manifest.web_accessible_resources || []).flatMap((entry) => entry.resources || [])
];
for (const file of referencedFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Manifest references a missing file: ${file}`);
}

mkdirSync(dist, { recursive: true });
cpSync(manifestPath, join(dist, 'manifest.json'));
cpSync(join(root, 'src'), join(dist, 'src'), { recursive: true });
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true });

process.stdout.write(`Built Chrome extension in ${dist}\n`);
