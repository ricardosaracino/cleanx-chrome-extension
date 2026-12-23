import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { unzipSync, zipSync } from 'fflate';
import sharp from 'sharp';

const root = resolve('dist');

const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));

if (
  manifest.manifest_version !== 3 ||
  manifest.key ||
  manifest.permissions.join(',') !== 'storage' ||
  manifest.host_permissions?.length ||
  manifest.optional_permissions?.length ||
  manifest.optional_host_permissions?.length
) {
  throw new Error('Unexpected production manifest permissions or key');
}

const expectedHosts = ['https://x.com/*', 'https://twitter.com/*', 'https://mobile.twitter.com/*'];

const access = [...manifest.content_scripts, ...manifest.web_accessible_resources];

if (
  manifest.content_scripts.length !== 1 ||
  manifest.web_accessible_resources.length !== 1 ||
  manifest.web_accessible_resources[0].resources.join(',') !== 'fonts/*.woff2' ||
  access.some(({ matches }) => JSON.stringify(matches) !== JSON.stringify(expectedHosts))
) {
  throw new Error('Unexpected site access');
}

const changelog = await readFile('CHANGES_STORE.md', 'utf8');

const release = changelog
  .split(/^## /m)
  .find((section) => section.startsWith(`[${manifest.version}] - `));

const bullets = release?.slice(release.indexOf('\n') + 1).trim();

if (!bullets?.startsWith('- ')) {
  throw new Error(`Missing store notes for ${manifest.version} in CHANGES_STORE.md`);
}

const notes = `What's new in ${manifest.version}\n\n${bullets}\n`;

const files = {};

async function collect(directory) {

  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (entry.isSymbolicLink()) {
      throw new Error('Package must not contain symbolic links');
    }

    const full = join(directory, entry.name);

    if (entry.isDirectory()) {
      await collect(full);
    } else {
      const name = relative(root, full).split(sep).join('/');

      if (/\.(map|ts|zip)$/.test(name)) {
        throw new Error(`Unexpected build artifact: ${name}`);
      }

      // ZIP timestamps use local time. Keep builds reproducible across time zones.
      files[name] = [await readFile(full), { mtime: new Date(2026, 0, 1) }];
    }
  }
}

await collect(root);

const resources = new Set([
  'manifest.json',
  manifest.action.default_popup,
  manifest.options_ui.page,
  'settings.css',
  'settings.js',
  'privacy.html',
  'privacy.css',
  'base.css',
  'fonts.css',
  'icons/cleanx.svg',
  'licenses/Open-Sans-OFL.txt',
  'licenses/Minimal-Twitter-MIT.txt',
  ...Object.values(manifest.icons),
  ...Object.values(manifest.action.default_icon),
  ...manifest.content_scripts.flatMap((script) => [...(script.js ?? []), ...(script.css ?? [])]),
]);

for (const resource of resources) {
  if (!files[resource]?.[0].length) {
    throw new Error(`Missing or empty extension resource: ${resource}`);
  }
}

const fonts = [...files['fonts.css'][0].toString().matchAll(/url\(\.\/(fonts\/[^)]+\.woff2)\)/g)];

if (!fonts.length || fonts.some(([, font]) => !files[font]?.[0].length)) {
  throw new Error('Missing or empty bundled fonts');
}

for (const [size, file] of Object.entries(manifest.icons)) {
  const meta = await sharp(files[file][0]).metadata();

  if (meta.width !== Number(size) || meta.height !== Number(size) || meta.format !== 'png') {
    throw new Error(`Invalid icon: ${file}`);
  }
}

const archive = zipSync(files, { level: 9 });

const check = unzipSync(archive);

if (
  Object.keys(check).length !== Object.keys(files).length ||
  Object.entries(files).some(([name, [bytes]]) => !check[name] || !bytes.equals(check[name]))
) {
  throw new Error('ZIP contents do not match dist/');
}

await mkdir('release', { recursive: true });

const basename = `cleanx-${manifest.version}`;

const filename = `${basename}.zip`;

await writeFile(join('release', `${basename}-notes.txt`), notes);

await writeFile(join('release', filename), archive);

await writeFile(
  join('release', `${filename}.sha256`),
  `${createHash('sha256').update(archive).digest('hex')}  ${filename}\n`,
);

console.log(
  `Created release/${filename} (${Object.keys(files).length} files, ${(archive.length / 1024).toFixed(0)} KiB). Validated the archive and saved ${notes.length} characters of store notes.`,
);
