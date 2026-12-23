import { copyFile, lstat, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, context } from 'esbuild';
import sharp from 'sharp';
import { renderPrivacyPage } from './privacy.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const output = join(root, 'dist');

// Only this repository's generated dist directory can be removed. Never follow a linked output directory.
if (dirname(output) !== root || (await lstat(output).catch(() => null))?.isSymbolicLink()) {
  throw new Error('Unsafe build output path');
}

const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));

const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));

const lock = JSON.parse(await readFile(join(root, 'package-lock.json'), 'utf8'));

if (
  [pkg.version, lock.version, lock.packages[''].version].some(
    (version) => version !== manifest.version,
  )
) {
  throw new Error('Manifest, package and lockfile versions must match');
}

await rm(output, { recursive: true, force: true });

for (const directory of ['icons', 'fonts', 'licenses']) {
  await mkdir(join(output, directory), { recursive: true });
}

const fontDir = join(root, 'node_modules/@fontsource-variable/open-sans');

const copies = [
  ['manifest.json', 'manifest.json'],
  ['assets/cleanx.svg', 'icons/cleanx.svg'],
  ['assets/licenses/Minimal-Twitter-MIT.txt', 'licenses/Minimal-Twitter-MIT.txt'],
  [join(fontDir, 'LICENSE'), 'licenses/Open-Sans-OFL.txt'],
  ...['base.css', 'settings.css', 'privacy.css'].map((file) => [`src/ui/${file}`, file]),
];

await Promise.all(
  copies.map(([source, destination]) => copyFile(resolve(root, source), join(output, destination))),
);

const template = await readFile(join(root, 'src/ui/settings.html'), 'utf8');

await writeFile(
  join(output, 'popup.html'),
  template.replace('data-surface="options"', 'data-surface="popup"'),
);

await writeFile(join(output, 'options.html'), template);

const privacyTemplate = await readFile(join(root, 'src/ui/privacy.html'), 'utf8');

const policy = await readFile(join(root, 'PRIVACY.md'), 'utf8');

await writeFile(join(output, 'privacy.html'), renderPrivacyPage(privacyTemplate, policy));

let fontCSS = await readFile(join(root, 'src/shared/fonts.css'), 'utf8');

for (const variant of ['wght.css', 'wght-italic.css']) {
  fontCSS += await readFile(join(fontDir, variant), 'utf8');
}

// Register Fontsource's variable faces under the family name used by the shared stack.
fontCSS = fontCSS.replaceAll('Open Sans Variable', 'Open Sans').replaceAll('./files/', './fonts/');

await writeFile(join(output, 'fonts.css'), fontCSS);

const fonts = (await readdir(join(fontDir, 'files'))).filter((file) =>
  /-wght-(normal|italic)\.woff2$/.test(file),
);

await Promise.all(
  fonts.map((file) => copyFile(join(fontDir, 'files', file), join(output, 'fonts', file))),
);

for (const size of [16, 32, 48, 128]) {
  const iconSize = size === 128 ? 96 : size;

  let image = sharp(join(root, 'assets/cleanx.svg')).resize(iconSize, iconSize);

  if (size === 128) {
    image = image.extend({
      top: 16,
      bottom: 16,
      left: 16,
      right: 16,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  }

  await image.png().toFile(join(output, 'icons', `icon${size}.png`));
}

const watch = process.argv.includes('--watch');

const shared = {
  bundle: true,
  target: 'chrome120',
  minify: !watch,
  legalComments: 'eof',
  logLevel: 'info',
};

const jobs = [
  {
    ...shared,
    entryPoints: [join(root, 'src/content/index.ts')],
    outfile: join(output, 'content.js'),
    format: 'iife',
    define: { __CLEANX_FONT_CSS__: JSON.stringify(fontCSS) },
  },
  {
    ...shared,
    entryPoints: [join(root, 'src/ui/settings.ts')],
    outfile: join(output, 'settings.js'),
    format: 'esm',
  },
];

if (watch) {
  for (const job of jobs) {
    const ctx = await context(job);

    await ctx.watch();
  }

  console.log(
    'Watching TypeScript. Rerun npm run dev after changing static HTML, CSS, or the manifest. Reload CleanX in chrome://extensions after a rebuild.',
  );
} else {
  await Promise.all(jobs.map((job) => build(job)));
  console.log('CleanX built in dist/');
}
